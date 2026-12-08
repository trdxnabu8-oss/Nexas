import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameRulesConfig, PlayerColor } from '../shared/ludoEngine';
import type {
  ClientToServerMessage,
  GameSyncEvent,
  OnlineRoomSnapshot,
  ServerToClientMessage,
} from '../shared/protocol';

function getOrCreateClientId(): string {
  if (typeof window === 'undefined') return 'ssr';
  const existing = window.sessionStorage.getItem('ludo_client_id');
  if (existing) return existing;
  const fresh = `c_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
  window.sessionStorage.setItem('ludo_client_id', fresh);
  return fresh;
}

export function useOnlineRoom(onSyncEvent?: (event: GameSyncEvent, room: OnlineRoomSnapshot) => void) {
  const [clientId] = useState<string>(() => getOrCreateClientId());
  const [room, setRoom] = useState<OnlineRoomSnapshot | null>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const pendingQueueRef = useRef<ClientToServerMessage[]>([]);
  const roomCodeRef = useRef<string | null>(null);
  const eventCbRef = useRef(onSyncEvent);
  eventCbRef.current = onSyncEvent;

  roomCodeRef.current = room?.code ?? null;

  const connectSocket = useCallback(() => {
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    setIsConnecting(true);
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      setIsConnecting(false);
      setError(null);

      // Re-sync room on reconnect if we were already in one
      if (roomCodeRef.current) {
        ws.send(
          JSON.stringify({
            type: 'room:sync',
            clientId,
            code: roomCodeRef.current,
          } satisfies ClientToServerMessage)
        );
      }

      while (pendingQueueRef.current.length > 0) {
        const nextMsg = pendingQueueRef.current.shift()!;
        ws.send(JSON.stringify(nextMsg));
      }
    };

    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data as string) as ServerToClientMessage;
        if (msg.type === 'room:state') {
          setRoom(msg.room);
          setError(null);
          if (msg.event && eventCbRef.current) {
            eventCbRef.current(msg.event, msg.room);
          }
        } else if (msg.type === 'room:error') {
          setError(msg.message);
        } else if (msg.type === 'room:left') {
          setRoom(null);
        }
      } catch {
        // Ignore malformed packets
      }
    };

    ws.onclose = () => {
      setConnected(false);
      setIsConnecting(false);
      wsRef.current = null;
    };

    ws.onerror = () => {
      setIsConnecting(false);
    };
  }, [clientId]);

  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, []);

  const sendMessage = useCallback(
    (msg: ClientToServerMessage) => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify(msg));
      } else {
        pendingQueueRef.current.push(msg);
        connectSocket();
      }
    },
    [connectSocket]
  );

  const createRoom = useCallback(
    (playerName: string, playerCount: 2 | 3 | 4, rules: GameRulesConfig) => {
      setError(null);
      sendMessage({
        type: 'room:create',
        clientId,
        playerName,
        playerCount,
        rules,
      });
    },
    [clientId, sendMessage]
  );

  const joinRoom = useCallback(
    (code: string, playerName: string) => {
      setError(null);
      sendMessage({
        type: 'room:join',
        clientId,
        code,
        playerName,
      });
    },
    [clientId, sendMessage]
  );

  const setPlayerCount = useCallback(
    (playerCount: 2 | 3 | 4) => {
      if (!room) return;
      sendMessage({
        type: 'room:set_player_count',
        clientId,
        code: room.code,
        playerCount,
      });
    },
    [clientId, room, sendMessage]
  );

  const toggleBotSeat = useCallback(
    (color: PlayerColor) => {
      if (!room) return;
      sendMessage({
        type: 'room:toggle_bot',
        clientId,
        code: room.code,
        color,
      });
    },
    [clientId, room, sendMessage]
  );

  const startGame = useCallback(() => {
    if (!room) return;
    sendMessage({
      type: 'game:start',
      clientId,
      code: room.code,
    });
  }, [clientId, room, sendMessage]);

  const rollDice = useCallback(() => {
    if (!room) return;
    sendMessage({
      type: 'game:roll',
      clientId,
      code: room.code,
    });
  }, [clientId, room, sendMessage]);

  const moveToken = useCallback(
    (tokenId: string) => {
      if (!room) return;
      sendMessage({
        type: 'game:move',
        clientId,
        code: room.code,
        tokenId,
      });
    },
    [clientId, room, sendMessage]
  );

  const rematch = useCallback(() => {
    if (!room) return;
    sendMessage({
      type: 'game:rematch',
      clientId,
      code: room.code,
    });
  }, [clientId, room, sendMessage]);

  const leaveRoom = useCallback(() => {
    if (room) {
      sendMessage({
        type: 'room:leave',
        clientId,
        code: room.code,
      });
    }
    setRoom(null);
    setError(null);
  }, [clientId, room, sendMessage]);

  const mySeat = room?.seats.find((s) => s.clientId === clientId) ?? null;
  const isHost = room?.hostClientId === clientId;

  return {
    clientId,
    room,
    mySeat,
    isHost,
    connected,
    isConnecting,
    error,
    setError,
    createRoom,
    joinRoom,
    setPlayerCount,
    toggleBotSeat,
    startGame,
    rollDice,
    moveToken,
    rematch,
    leaveRoom,
  };
}
