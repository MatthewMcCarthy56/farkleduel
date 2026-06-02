import type {
  GameState,
  RollPayload,
  SelectDiePayload,
  BankPayload,
  PowerUpPayload,
} from "@/types/game";

// Events the client emits to the server
export interface ClientToServerEvents {
  "game:join": (gameId: string, playerId: string) => void;
  "game:roll": (payload: RollPayload) => void;
  "game:select_die": (payload: SelectDiePayload) => void;
  "game:bank": (payload: BankPayload) => void;
  "game:use_powerup": (payload: PowerUpPayload) => void;
  "lobby:find_match": (playerId: string) => void;
  "lobby:create_private": (playerId: string) => void;
  "lobby:join_private": (roomCode: string, playerId: string) => void;
}

// Events the server emits to clients
export interface ServerToClientEvents {
  "game:state_update": (state: GameState) => void;
  "game:started": (state: GameState) => void;
  "game:ended": (state: GameState, winnerId: string) => void;
  "game:opponent_disconnected": (playerId: string) => void;
  "game:opponent_reconnected": (playerId: string) => void;
  "lobby:matched": (gameId: string, roomCode: string) => void;
  "lobby:waiting": () => void;
  error: (message: string) => void;
}

// Events for inter-server communication (Redis adapter)
export interface InterServerEvents {
  ping: () => void;
}

// Data attached to each socket connection
export interface SocketData {
  playerId: string;
  gameId: string | null;
}
