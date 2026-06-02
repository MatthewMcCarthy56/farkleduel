import { createServer } from "http";
import { Server } from "socket.io";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData,
} from "../src/lib/socket/events";

const PORT = parseInt(process.env.SOCKET_PORT ?? "3001", 10);

const httpServer = createServer();

const io = new Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>(httpServer, {
  cors: {
    origin: process.env.AUTH_URL ?? "http://localhost:3000",
    methods: ["GET", "POST"],
  },
});

// Simple in-memory matchmaking queue (replace with Redis in production)
const matchmakingQueue: string[] = [];
const gameRooms = new Map<string, { player1: string; player2: string }>();

function generateRoomCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

io.on("connection", (socket) => {
  const playerId = socket.handshake.auth.playerId as string;
  if (!playerId) {
    socket.disconnect();
    return;
  }

  socket.data.playerId = playerId;
  socket.data.gameId = null;

  console.log(`Player connected: ${playerId} (socket: ${socket.id})`);

  // Matchmaking
  socket.on("lobby:find_match", (pid) => {
    if (matchmakingQueue.includes(pid)) return;

    if (matchmakingQueue.length > 0) {
      const opponentId = matchmakingQueue.shift()!;
      const roomCode = generateRoomCode();
      const gameId = `game_${roomCode}`;

      gameRooms.set(gameId, { player1: opponentId, player2: pid });

      socket.join(gameId);
      socket.data.gameId = gameId;

      // Find opponent socket and add to room
      const opponentSocket = [...io.sockets.sockets.values()].find(
        (s) => s.data.playerId === opponentId
      );
      if (opponentSocket) {
        opponentSocket.join(gameId);
        opponentSocket.data.gameId = gameId;
        opponentSocket.emit("lobby:matched", gameId, roomCode);
      }

      socket.emit("lobby:matched", gameId, roomCode);
    } else {
      matchmakingQueue.push(pid);
      socket.emit("lobby:waiting");
    }
  });

  socket.on("lobby:create_private", (pid) => {
    const roomCode = generateRoomCode();
    const gameId = `game_${roomCode}`;
    socket.join(gameId);
    socket.data.gameId = gameId;
    socket.emit("lobby:matched", gameId, roomCode);
  });

  socket.on("lobby:join_private", (roomCode, pid) => {
    const gameId = `game_${roomCode}`;
    socket.join(gameId);
    socket.data.gameId = gameId;
    io.to(gameId).emit("lobby:matched", gameId, roomCode);
  });

  socket.on("game:join", (gameId, pid) => {
    socket.join(gameId);
    socket.data.gameId = gameId;
  });

  // Game events — forwarded to the room (game logic handled by Next.js API)
  socket.on("game:roll", (payload) => {
    socket.to(payload.gameId).emit("game:state_update", {} as any);
    // TODO Phase 2: integrate game engine here
  });

  socket.on("game:select_die", (payload) => {
    socket.to(payload.gameId).emit("game:state_update", {} as any);
  });

  socket.on("game:bank", (payload) => {
    socket.to(payload.gameId).emit("game:state_update", {} as any);
  });

  socket.on("game:use_powerup", (payload) => {
    socket.to(payload.gameId).emit("game:state_update", {} as any);
  });

  socket.on("disconnect", () => {
    const queueIdx = matchmakingQueue.indexOf(playerId);
    if (queueIdx !== -1) matchmakingQueue.splice(queueIdx, 1);

    if (socket.data.gameId) {
      socket.to(socket.data.gameId).emit("game:opponent_disconnected", playerId);
    }

    console.log(`Player disconnected: ${playerId}`);
  });
});

httpServer.listen(PORT, () => {
  console.log(`Socket.io server running on port ${PORT}`);
});
