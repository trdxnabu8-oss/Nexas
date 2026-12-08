import type { GameRulesConfig, LudoGameState, PlayerColor, PlayerControl } from './ludoEngine.ts';

export interface OnlineSeatInfo {
  color: PlayerColor;
  name: string;
  control: PlayerControl;
  clientId: string | null;
  connected: boolean;
  isHost: boolean;
}

export interface OnlineRoomSnapshot {
  code: string;
  status: 'LOBBY' | 'PLAYING';
  playerCount: 2 | 3 | 4;
  hostClientId: string;
  seats: OnlineSeatInfo[];
  rules: GameRulesConfig;
  gameState: LudoGameState | null;
}

export type ClientToServerMessage =
  | {
      type: 'room:create';
      clientId: string;
      playerName: string;
      playerCount: 2 | 3 | 4;
      rules: GameRulesConfig;
    }
  | {
      type: 'room:join';
      clientId: string;
      code: string;
      playerName: string;
    }
  | {
      type: 'room:sync';
      clientId: string;
      code: string;
    }
  | {
      type: 'room:set_player_count';
      clientId: string;
      code: string;
      playerCount: 2 | 3 | 4;
    }
  | {
      type: 'room:toggle_bot';
      clientId: string;
      code: string;
      color: PlayerColor;
    }
  | {
      type: 'room:update_rules';
      clientId: string;
      code: string;
      rules: GameRulesConfig;
    }
  | {
      type: 'game:start';
      clientId: string;
      code: string;
    }
  | {
      type: 'game:roll';
      clientId: string;
      code: string;
    }
  | {
      type: 'game:move';
      clientId: string;
      code: string;
      tokenId: string;
    }
  | {
      type: 'game:rematch';
      clientId: string;
      code: string;
    }
  | {
      type: 'room:leave';
      clientId: string;
      code: string;
    };

export type GameSyncEvent =
  | {
      kind: 'roll';
      color: PlayerColor;
      rolled: number;
      autoPassed: boolean;
      forfeitedThreeSixes: boolean;
    }
  | {
      kind: 'move';
      color: PlayerColor;
      tokenId: string;
      fromProgress: number;
      toProgress: number;
      capturedTokenIds: string[];
      reachedGoal: boolean;
      bonusRoll: boolean;
      matchFinished: boolean;
    };

export type ServerToClientMessage =
  | {
      type: 'room:state';
      room: OnlineRoomSnapshot;
      event?: GameSyncEvent;
    }
  | {
      type: 'room:error';
      message: string;
    }
  | {
      type: 'room:left';
    };
