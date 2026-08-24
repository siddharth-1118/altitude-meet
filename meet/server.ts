import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config();
dotenv.config({ path: path.join(process.cwd(), '.env.local'), override: false });

export const app = express();
app.use(express.json());

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

const getGenAI = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY is not configured');
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
};

// --- Gemini Meet endpoints ---

app.post('/api/gemini/summary', async (req, res) => {
  try {
    const { topic, transcript, duration } = req.body;
    const ai = getGenAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: `You are altitude AI Memory, an executive AI assistant for video meetings.
Summarize the following meeting transcript into clean JSON output or formatted markdown.

Meeting Topic: ${topic || 'Design Sync'}
Duration: ${duration || '45 mins'}
Transcript:
${transcript || 'Alex: Reviewing VOYNX live call system.'}

Return:
- Executive Summary (2-3 concise sentences)
- Key Decisions Made (3 bullet points)
- Action Items (3 assigned tasks with owners and estimated effort)
- Sentiment & Engagement level`,
    });
    res.json({ success: true, text: response.text });
  } catch (error: any) {
    console.error('API Error:', error);
    res.status(500).json({ error: error.message || 'Failed to generate AI summary' });
  }
});

app.post('/api/gemini/assistant', async (req, res) => {
  try {
    const { prompt, meetingContext } = req.body;
    const ai = getGenAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: `You are altitude AI Assistant, embedded live inside a video call.
Current Meeting: ${meetingContext || 'Design Sync'}
User Query: ${prompt}

Provide a helpful, crisp, and executive response. Be direct and insightful.`,
    });
    res.json({ success: true, text: response.text });
  } catch (error: any) {
    console.error('API Error:', error);
    res.status(500).json({ error: error.message || 'Failed to process AI assistant request' });
  }
});

app.post('/api/gemini/translate', async (req, res) => {
  try {
    const { text, targetLanguage } = req.body;
    const ai = getGenAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: `Translate the following video call caption text accurately into ${targetLanguage || 'Spanish'}:
"${text}"`,
    });
    res.json({ success: true, translation: response.text });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Translation failed' });
  }
});

// --- Socket.IO WebRTC Signaling ---

interface RoomUser {
  socketId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  isMuted?: boolean;
  isVideoOff?: boolean;
  isHost?: boolean;
}

const rooms = new Map<string, RoomUser[]>();

interface RoomMetadata {
  hostUserId: string;
  hostIp: string;
}
const roomMetadataMap = new Map<string, RoomMetadata>();

export function initSocketIO(httpServer: http.Server) {
  const io = new SocketIOServer(httpServer, {
    cors: { origin: '*', methods: ['GET', 'POST'] },
  });

  io.on('connection', (socket) => {
    let currentRoomId: string | null = null;
    let currentUser: RoomUser | null = null;

    socket.on('join-room', ({ roomId, userId, userName, userAvatar }) => {
      const normalizedRoomId = (roomId || '').toString().trim().toUpperCase();
      currentRoomId = normalizedRoomId;
      socket.join(normalizedRoomId);

      if (!rooms.has(normalizedRoomId)) rooms.set(normalizedRoomId, []);
      const roomUsers = rooms.get(normalizedRoomId)!;

      const rawIp = socket.handshake.headers['x-forwarded-for'] || socket.handshake.address || '';
      const clientIp = rawIp.toString().split(',')[0].trim();

      if (!roomMetadataMap.has(normalizedRoomId)) {
        roomMetadataMap.set(normalizedRoomId, { hostUserId: userId || socket.id, hostIp: clientIp });
      }

      const meta = roomMetadataMap.get(normalizedRoomId)!;
      const isHost = (userId === meta.hostUserId) || (clientIp === meta.hostIp);

      currentUser = {
        socketId: socket.id,
        userId: userId || socket.id,
        userName: userName || 'Guest',
        userAvatar: userAvatar || '',
        isMuted: false,
        isVideoOff: false,
        isHost,
      };

      const existingUsers = roomUsers.filter((u) => u.socketId !== socket.id);
      roomUsers.push(currentUser);

      socket.emit('room-joined-ack', { isHost, existingUsers });
      socket.emit('existing-users', existingUsers);
      socket.to(normalizedRoomId).emit('user-connected', currentUser);
    });

    socket.on('offer', ({ targetSocketId, offer, callerId, callerName, callerAvatar }) => {
      io.to(targetSocketId).emit('offer', {
        offer, callerSocketId: socket.id, callerId, callerName, callerAvatar,
        isHost: currentUser?.isHost ?? false,
      });
    });

    socket.on('answer', ({ targetSocketId, answer }) => {
      io.to(targetSocketId).emit('answer', { answer, answererSocketId: socket.id });
    });

    socket.on('ice-candidate', ({ targetSocketId, candidate }) => {
      io.to(targetSocketId).emit('ice-candidate', { candidate, senderSocketId: socket.id });
    });

    socket.on('chat-message', ({ roomId, text, senderName, time }) => {
      io.to(roomId).emit('chat-message', { sender: senderName, text, time, socketId: socket.id });
    });

    socket.on('media-state-change', ({ roomId, isMuted, isVideoOff }) => {
      if (currentUser) { currentUser.isMuted = isMuted; currentUser.isVideoOff = isVideoOff; }
      socket.to(roomId).emit('user-media-state', { socketId: socket.id, isMuted, isVideoOff });
    });

    socket.on('user-name-change', ({ roomId, userName }) => {
      if (currentUser) currentUser.userName = userName;
      if (currentRoomId && rooms.has(currentRoomId)) {
        const roomUsers = rooms.get(currentRoomId)!;
        const target = roomUsers.find((u) => u.socketId === socket.id);
        if (target) target.userName = userName;
      }
      io.to(roomId).emit('user-name-updated', { socketId: socket.id, userName });
    });

    socket.on('disconnect', () => {
      if (currentRoomId && rooms.has(currentRoomId)) {
        const roomUsers = rooms.get(currentRoomId)!;
        const index = roomUsers.findIndex((u) => u.socketId === socket.id);
        if (index !== -1) {
          const leavingUser = roomUsers.splice(index, 1)[0];
          if (leavingUser?.isHost && roomUsers.length > 0) {
            const meta = roomMetadataMap.get(currentRoomId);
            const nextHost = roomUsers.find(u => u.userId === meta?.hostUserId) || roomUsers[0];
            nextHost.isHost = true;
            io.to(currentRoomId).emit('host-changed', { newHostSocketId: nextHost.socketId });
          }
        }
        if (roomUsers.length === 0) {
          rooms.delete(currentRoomId);
          roomMetadataMap.delete(currentRoomId);
        }
        io.to(currentRoomId).emit('user-disconnected', { socketId: socket.id });
      }
    });
  });

  return io;
}

// Serve built static files
const distPath = path.join(process.cwd(), 'dist');
app.use(express.static(distPath, { index: false }));

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/') || req.path.startsWith('/socket.io/')) return next();
  const indexPath = path.join(distPath, 'meet.html');
  res.sendFile(indexPath, (err) => { if (err) next(); });
});

// Listen
if (process.env.RUN_SERVER === 'true') {
  const PORT = Number(process.env.PORT) || 3000;
  const server = http.createServer(app);
  initSocketIO(server);
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`🎥 altitude Meet Server running on port ${PORT}`);
  });
}
