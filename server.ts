import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  COLOR_LABELS,
  DEFAULT_RULES,
  applyDiceRoll,
  applyTokenMove,
  chooseBestAIMove,
  createInitialGameState,
  getColorsForPlayerCount,
  type GameRulesConfig,
  type LudoGameState,
  type PlayerColor,
} from './src/shared/ludoEngine.ts';
import type {
  ClientToServerMessage,
  GameSyncEvent,
  OnlineRoomSnapshot,
  OnlineSeatInfo,
  ServerToClientMessage,
} from './src/shared/protocol.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

interface RoomRecord {
  code: string;
  status: 'LOBBY' | 'PLAYING';
  playerCount: 2 | 3 | 4;
  hostClientId: string;
  seats: OnlineSeatInfo[];
  rules: GameRulesConfig;
  gameState: LudoGameState | null;
  sockets: Map<string, WebSocket>;
  aiTimer: ReturnType<typeof setTimeout> | null;
  updatedAt: number;
}

const rooms = new Map<string, RoomRecord>();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  do {
    code = Array.from({ length: 5 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  } while (rooms.has(code));
  return code;
}

function buildLobbySeats(
  count: 2 | 3 | 4,
  existingSeats: OnlineSeatInfo[],
  hostClientId: string
): OnlineSeatInfo[] {
  const colors = getColorsForPlayerCount(count);
  return colors.map((color) => {
    const prev = existingSeats.find((s) => s.color === color);
    if (prev) {
      return {
        ...prev,
        isHost: prev.clientId === hostClientId,
      };
    }
    return {
      color,
      name: `${COLOR_LABELS[color]} Seat`,
      control: 'human',
      clientId: null,
      connected: false,
      isHost: false,
    };
  });
}

function toSnapshot(room: RoomRecord): OnlineRoomSnapshot {
  return {
    code: room.code,
    status: room.status,
    playerCount: room.playerCount,
    hostClientId: room.hostClientId,
    seats: room.seats,
    rules: room.rules,
    gameState: room.gameState,
  };
}

function sendMsg(ws: WebSocket, msg: ServerToClientMessage) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcastRoom(room: RoomRecord, event?: GameSyncEvent) {
  room.updatedAt = Date.now();
  const payload: ServerToClientMessage = {
    type: 'room:state',
    room: toSnapshot(room),
    event,
  };
  const serialized = JSON.stringify(payload);
  for (const ws of room.sockets.values()) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(serialized);
    }
  }
}

function clearAiTimer(room: RoomRecord) {
  if (room.aiTimer) {
    clearTimeout(room.aiTimer);
    room.aiTimer = null;
  }
}

function scheduleAiTurnIfNeeded(room: RoomRecord) {
  clearAiTimer(room);
  if (room.status !== 'PLAYING' || !room.gameState) return;
  if (room.gameState.phase === 'FINISHED') return;

  const activePlayer = room.gameState.players[room.gameState.activePlayerIndex];
  if (!activePlayer || activePlayer.control !== 'ai') return;

  if (room.gameState.phase === 'ROLL') {
    room.aiTimer = setTimeout(() => {
      if (room.status !== 'PLAYING' || !room.gameState) return;
      const current = room.gameState.players[room.gameState.activePlayerIndex];
      if (!current || current.control !== 'ai' || room.gameState.phase !== 'ROLL') return;

      const outcome = applyDiceRoll(room.gameState);
      room.gameState = outcome.state;
      broadcastRoom(room, {
        kind: 'roll',
        color: current.color,
        rolled: outcome.rolled,
        autoPassed: outcome.autoPassed,
        forfeitedThreeSixes: outcome.forfeitedThreeSixes,
      });
      scheduleAiTurnIfNeeded(room);
    }, 700);
  } else if (room.gameState.phase === 'MOVE') {
    room.aiTimer = setTimeout(() => {
      if (room.status !== 'PLAYING' || !room.gameState) return;
      const current = room.gameState.players[room.gameState.activePlayerIndex];
      if (!current || current.control !== 'ai' || room.gameState.phase !== 'MOVE') return;

      const tokenId = chooseBestAIMove(room.gameState);
      if (!tokenId) return;
      const moveOutcome = applyTokenMove(room.gameState, tokenId);
      if (!moveOutcome) return;

      room.gameState = moveOutcome.state;
      broadcastRoom(room, {
        kind: 'move',
        color: current.color,
        tokenId: moveOutcome.movedTokenId,
        fromProgress: moveOutcome.fromProgress,
        toProgress: moveOutcome.toProgress,
        capturedTokenIds: moveOutcome.capturedTokenIds,
        reachedGoal: moveOutcome.reachedGoal,
        bonusRoll: moveOutcome.bonusRoll,
        matchFinished: moveOutcome.matchFinished,
      });
      scheduleAiTurnIfNeeded(room);
    }, 680);
  }
}

// Periodic stale room cleanup
setInterval(() => {
  const cutoff = Date.now() - 30 * 60 * 1000;
  for (const [code, room] of rooms.entries()) {
    if (room.sockets.size === 0 && room.updatedAt < cutoff) {
      clearAiTimer(room);
      rooms.delete(code);
    }
  }
}, 5 * 60 * 1000);

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    let boundClientId: string | null = null;
    let boundRoomCode: string | null = null;

    ws.on('message', (raw) => {
      let msg: ClientToServerMessage;
      try {
        msg = JSON.parse(raw.toString()) as ClientToServerMessage;
      } catch {
        sendMsg(ws, { type: 'room:error', message: 'Invalid message format.' });
        return;
      }

      boundClientId = msg.clientId;

      switch (msg.type) {
        case 'room:create': {
          const code = generateRoomCode();
          const colors = getColorsForPlayerCount(msg.playerCount);
          const cleanName = msg.playerName.trim().slice(0, 18) || 'Host';
          const seats: OnlineSeatInfo[] = colors.map((color, idx) => ({
            color,
            name: idx === 0 ? cleanName : `${COLOR_LABELS[color]} Seat`,
            control: 'human',
            clientId: idx === 0 ? msg.clientId : null,
            connected: idx === 0,
            isHost: idx === 0,
          }));

          const room: RoomRecord = {
            code,
            status: 'LOBBY',
            playerCount: msg.playerCount,
            hostClientId: msg.clientId,
            seats,
            rules: msg.rules ?? DEFAULT_RULES,
            gameState: null,
            sockets: new Map([[msg.clientId, ws]]),
            aiTimer: null,
            updatedAt: Date.now(),
          };
          rooms.set(code, room);
          boundRoomCode = code;
          broadcastRoom(room);
          break;
        }

        case 'room:join': {
          const code = msg.code.trim().toUpperCase();
          const room = rooms.get(code);
          if (!room) {
            sendMsg(ws, { type: 'room:error', message: `Room "${code}" was not found.` });
            return;
          }

          const cleanName = msg.playerName.trim().slice(0, 18) || 'Player';
          const existingSeat = room.seats.find((s) => s.clientId === msg.clientId);
          if (existingSeat) {
            existingSeat.connected = true;
            if (room.status === 'LOBBY') {
              existingSeat.name = cleanName;
            }
            if (room.gameState) {
              const gp = room.gameState.players.find((p) => p.color === existingSeat.color);
              if (gp) gp.connected = true;
            }
            room.sockets.set(msg.clientId, ws);
            boundRoomCode = code;
            broadcastRoom(room);
            return;
          }

          if (room.status !== 'LOBBY') {
            sendMsg(ws, { type: 'room:error', message: 'This match has already started.' });
            return;
          }

          const openSeat = room.seats.find((s) => s.clientId === null && s.control === 'human');
          if (!openSeat) {
            sendMsg(ws, { type: 'room:error', message: 'This room is already full.' });
            return;
          }

          openSeat.clientId = msg.clientId;
          openSeat.name = cleanName;
          openSeat.connected = true;
          room.sockets.set(msg.clientId, ws);
          boundRoomCode = code;
          broadcastRoom(room);
          break;
        }

        case 'room:sync': {
          const code = msg.code.trim().toUpperCase();
          const room = rooms.get(code);
          if (!room) {
            sendMsg(ws, { type: 'room:error', message: 'Room expired or no longer exists.' });
            return;
          }
          const seat = room.seats.find((s) => s.clientId === msg.clientId);
          if (seat) {
            seat.connected = true;
            if (room.gameState) {
              const gp = room.gameState.players.find((p) => p.color === seat.color);
              if (gp) gp.connected = true;
            }
          }
          room.sockets.set(msg.clientId, ws);
          boundRoomCode = code;
          sendMsg(ws, { type: 'room:state', room: toSnapshot(room) });
          break;
        }

        case 'room:set_player_count': {
          const room = rooms.get(msg.code);
          if (!room || room.hostClientId !== msg.clientId || room.status !== 'LOBBY') return;
          room.playerCount = msg.playerCount;
          room.seats = buildLobbySeats(msg.playerCount, room.seats, room.hostClientId);
          broadcastRoom(room);
          break;
        }

        case 'room:toggle_bot': {
          const room = rooms.get(msg.code);
          if (!room || room.hostClientId !== msg.clientId || room.status !== 'LOBBY') return;
          const seat = room.seats.find((s) => s.color === msg.color);
          if (!seat || seat.isHost) return;
          if (seat.control === 'human' && seat.clientId === null) {
            seat.control = 'ai';
            seat.name = `${COLOR_LABELS[seat.color]} Bot`;
            seat.connected = true;
          } else if (seat.control === 'ai') {
            seat.control = 'human';
            seat.name = `${COLOR_LABELS[seat.color]} Seat`;
            seat.connected = false;
          }
          broadcastRoom(room);
          break;
        }

        case 'room:update_rules': {
          const room = rooms.get(msg.code);
          if (!room || room.hostClientId !== msg.clientId || room.status !== 'LOBBY') return;
          room.rules = msg.rules;
          broadcastRoom(room);
          break;
        }

        case 'game:start': {
          const room = rooms.get(msg.code);
          if (!room || room.hostClientId !== msg.clientId || room.status !== 'LOBBY') return;

          // Fill any unclaimed human seats with AI bots automatically so host can start anytime
          room.seats = room.seats.map((seat) => {
            if (seat.control === 'human' && seat.clientId === null) {
              return {
                ...seat,
                control: 'ai',
                name: `${COLOR_LABELS[seat.color]} Bot`,
                connected: true,
              };
            }
            return seat;
          });

          room.status = 'PLAYING';
          room.gameState = createInitialGameState(
            room.seats.map((s) => ({
              color: s.color,
              name: s.name,
              control: s.control,
              connected: s.connected,
            })),
            room.rules
          );
          broadcastRoom(room);
          scheduleAiTurnIfNeeded(room);
          break;
        }

        case 'game:roll': {
          const room = rooms.get(msg.code);
          if (!room || room.status !== 'PLAYING' || !room.gameState) return;
          if (room.gameState.phase !== 'ROLL') return;

          const activePlayer = room.gameState.players[room.gameState.activePlayerIndex];
          const activeSeat = room.seats.find((s) => s.color === activePlayer.color);
          if (!activeSeat || activeSeat.clientId !== msg.clientId) return;

          const outcome = applyDiceRoll(room.gameState);
          room.gameState = outcome.state;
          broadcastRoom(room, {
            kind: 'roll',
            color: activePlayer.color,
            rolled: outcome.rolled,
            autoPassed: outcome.autoPassed,
            forfeitedThreeSixes: outcome.forfeitedThreeSixes,
          });
          scheduleAiTurnIfNeeded(room);
          break;
        }

        case 'game:move': {
          const room = rooms.get(msg.code);
          if (!room || room.status !== 'PLAYING' || !room.gameState) return;
          if (room.gameState.phase !== 'MOVE') return;

          const activePlayer = room.gameState.players[room.gameState.activePlayerIndex];
          const activeSeat = room.seats.find((s) => s.color === activePlayer.color);
          if (!activeSeat || activeSeat.clientId !== msg.clientId) return;

          const moveOutcome = applyTokenMove(room.gameState, msg.tokenId);
          if (!moveOutcome) return;

          room.gameState = moveOutcome.state;
          broadcastRoom(room, {
            kind: 'move',
            color: activePlayer.color,
            tokenId: moveOutcome.movedTokenId,
            fromProgress: moveOutcome.fromProgress,
            toProgress: moveOutcome.toProgress,
            capturedTokenIds: moveOutcome.capturedTokenIds,
            reachedGoal: moveOutcome.reachedGoal,
            bonusRoll: moveOutcome.bonusRoll,
            matchFinished: moveOutcome.matchFinished,
          });
          scheduleAiTurnIfNeeded(room);
          break;
        }

        case 'game:rematch': {
          const room = rooms.get(msg.code);
          if (!room || room.hostClientId !== msg.clientId) return;
          clearAiTimer(room);
          room.status = 'PLAYING';
          room.gameState = createInitialGameState(
            room.seats.map((s) => ({
              color: s.color,
              name: s.name,
              control: s.control,
              connected: s.connected,
            })),
            room.rules
          );
          broadcastRoom(room);
          scheduleAiTurnIfNeeded(room);
          break;
        }

        case 'room:leave': {
          const room = rooms.get(msg.code);
          if (!room) {
            sendMsg(ws, { type: 'room:left' });
            return;
          }
          room.sockets.delete(msg.clientId);
          const seat = room.seats.find((s) => s.clientId === msg.clientId);
          if (seat) {
            if (room.status === 'LOBBY') {
              seat.clientId = null;
              seat.connected = false;
              seat.name = `${COLOR_LABELS[seat.color]} Seat`;
              if (seat.isHost) {
                seat.isHost = false;
                const nextHuman = room.seats.find((s) => s.clientId !== null && s.control === 'human');
                if (nextHuman && nextHuman.clientId) {
                  nextHuman.isHost = true;
                  room.hostClientId = nextHuman.clientId;
                } else {
                  clearAiTimer(room);
                  rooms.delete(room.code);
                  sendMsg(ws, { type: 'room:left' });
                  return;
                }
              }
            } else {
              seat.connected = false;
              if (room.gameState) {
                const gp = room.gameState.players.find((p) => p.color === seat.color);
                if (gp) gp.connected = false;
              }
            }
          }
          boundRoomCode = null;
          sendMsg(ws, { type: 'room:left' });
          broadcastRoom(room);
          break;
        }
      }
    });

    ws.on('close', () => {
      if (boundRoomCode && boundClientId) {
        const room = rooms.get(boundRoomCode);
        if (room) {
          if (room.sockets.get(boundClientId) === ws) {
            room.sockets.delete(boundClientId);
          }
          const seat = room.seats.find((s) => s.clientId === boundClientId);
          if (seat) {
            seat.connected = false;
            if (room.gameState) {
              const gp = room.gameState.players.find((p) => p.color === seat.color);
              if (gp) gp.connected = false;
            }
            broadcastRoom(room);
          }
        }
      }
    });
  });

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Royal Ludo Parlour server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
