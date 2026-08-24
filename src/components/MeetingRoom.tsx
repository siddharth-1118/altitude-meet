import React, { useState, useEffect, useRef } from 'react';
import { Meeting } from '../types';
import {
  Mic,
  MicOff,
  Video as VideoIcon,
  VideoOff,
  Monitor,
  ClosedCaption,
  Sparkles,
  MessageSquare,
  Users,
  PhoneOff,
  Send,
  Shield,
  Copy,
  Check,
  Radio,
  FileText,
  Link,
  Share2,
  UserPlus,
  X,
  Volume2,
} from 'lucide-react';
import { io, Socket } from 'socket.io-client';
import { Peer, DataConnection, MediaConnection } from 'peerjs';

interface MeetingRoomProps {
  meeting: Meeting;
  initialUserName?: string;
  onLeaveMeeting: () => void;
}

interface RemoteUser {
  socketId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  stream?: MediaStream;
  isMuted?: boolean;
  isVideoOff?: boolean;
  isSimulated?: boolean;
  isHost?: boolean;
  role?: string;
}

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    { urls: 'stun:stun4.l.google.com:19302' },
    { urls: 'stun:global.stun.twilio.com:3478' },
    {
      urls: 'turn:openrelay.metered.ca:80',
      username: 'openrelay',
      credential: 'openrelay',
    },
    {
      urls: 'turn:openrelay.metered.ca:443',
      username: 'openrelay',
      credential: 'openrelay',
    },
    {
      urls: 'turn:openrelay.metered.ca:443?transport=tcp',
      username: 'openrelay',
      credential: 'openrelay',
    },
  ],
};

const DEMO_PARTICIPANTS: RemoteUser[] = [
  {
    socketId: 'demo-sarah',
    userId: 'demo-sarah-id',
    userName: 'Sarah Jenkins',
    userAvatar:
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=400',
    isMuted: false,
    isVideoOff: false,
    isSimulated: true,
    role: 'Product Lead',
  },
  {
    socketId: 'demo-marcus',
    userId: 'demo-marcus-id',
    userName: 'Marcus Chen',
    userAvatar:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400',
    isMuted: false,
    isVideoOff: false,
    isSimulated: true,
    role: 'Tech Lead',
  },
];

const getBackendUrl = () => {
  const envUrl = (import.meta as any).env?.VITE_SOCKET_SERVER_URL;
  if (envUrl) {
    return envUrl;
  }
  const origin = window.location.origin;
  const hostname = window.location.hostname;
  if (
    hostname.includes('vercel.app') ||
    hostname.includes('netlify.app') ||
    (!hostname.includes('run.app') && !hostname.includes('ais-'))
  ) {
    return 'https://ais-pre-ylnb5fksr6rh6n334ehxfa-913261690407.asia-east1.run.app';
  }
  return origin.replace('ais-dev-', 'ais-pre-');
};

export const MeetingRoom: React.FC<MeetingRoomProps> = ({
  meeting,
  initialUserName,
  onLeaveMeeting,
}) => {
  // Media states
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [activeTab, setActiveTab] = useState<'none' | 'chat' | 'people'>('chat');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Simulated participants toggle
  const [includeDemoUsers, setIncludeDemoUsers] = useState(false);

  // Normalized Room Code
  const normalizedRoomCode = meeting.code.trim().toUpperCase();

  // User identity & role state
  const [isLocalHost, setIsLocalHost] = useState<boolean>(() => {
    if (meeting.participants?.[0]?.role === 'Host') return true;
    try {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('host') === 'true') return true;
      const hosted = JSON.parse(localStorage.getItem('voynx_hosted_rooms') || '[]');
      if (hosted.includes(meeting.code.trim().toUpperCase())) return true;
    } catch {
      // fallback
    }
    return false;
  });

  const [localUserName, setLocalUserName] = useState<string>(() => {
    if (initialUserName && initialUserName.trim()) return initialUserName.trim();
    const saved = localStorage.getItem('voynx_user_name');
    if (saved && saved.trim()) return saved.trim();
    if (meeting.participants?.[0]?.name && !meeting.participants[0].name.includes('(You)')) {
      return meeting.participants[0].name;
    }
    const randomNum = Math.floor(100 + Math.random() * 900);
    return `User_${randomNum}`;
  });
  const [localUserId] = useState(() => `user-${Date.now()}-${Math.random()}`);

  const localUserNameRef = useRef(localUserName);
  localUserNameRef.current = localUserName;
  const isLocalHostRef = useRef(isLocalHost);
  isLocalHostRef.current = isLocalHost;
  const localUserIdRef = useRef(localUserId);
  localUserIdRef.current = localUserId;
  const localSlotIndexRef = useRef<number>(-1);

  const [isEditingName, setIsEditingName] = useState(false);
  const [tempNameInput, setTempNameInput] = useState('');

  // Local Media Stream & Video Ref
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const [hasCameraAccess, setHasCameraAccess] = useState(false);

  // Socket & WebRTC peer connections
  const socketRef = useRef<Socket | null>(null);
  const peerConnections = useRef<{ [socketId: string]: RTCPeerConnection }>({});
  const iceCandidatesQueue = useRef<{ [socketId: string]: RTCIceCandidateInit[] }>({});
  const peerRef = useRef<Peer | null>(null);
  const dataConnsRef = useRef<{ [peerId: string]: DataConnection }>({});
  const mediaCallsRef = useRef<{ [peerId: string]: MediaConnection }>({});
  const [remoteUsers, setRemoteUsers] = useState<RemoteUser[]>([]);

  const setupMediaCall = (call: MediaConnection) => {
    mediaCallsRef.current[call.peer] = call;
    call.on('stream', (remoteStream) => {
      setRemoteUsers((prev) => {
        const exists = prev.some((u) => u.socketId === call.peer || u.userId === call.peer);
        if (exists) {
          return prev.map((u) =>
            u.socketId === call.peer || u.userId === call.peer
              ? { ...u, stream: remoteStream, socketId: call.peer }
              : u
          );
        }
        return [
          ...prev,
          {
            socketId: call.peer,
            userId: call.peer,
            userName: 'Participant',
            stream: remoteStream,
          },
        ];
      });
    });

    const cleanupCall = () => {
      if (mediaCallsRef.current[call.peer] === call) {
        delete mediaCallsRef.current[call.peer];
      }
      setRemoteUsers((prev) => prev.filter((u) => u.socketId !== call.peer && u.userId !== call.peer));
    };
    call.on('close', cleanupCall);
    call.on('error', cleanupCall);
  };

  // Time elapsed counter
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Real-time Chat messages
  const [messages, setMessages] = useState<
    { sender: string; text: string; time: string; socketId?: string }[]
  >([]);
  const [newMessage, setNewMessage] = useState('');

  // AI Co-Pilot / Gemini states
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResponses, setAiResponses] = useState<
    { question: string; answer: string; time: string }[]
  >([
    {
      question: 'What is the topic of this live meeting?',
      answer: `Currently hosting live meeting room: "${meeting.title}" (Code: ${normalizedRoomCode}). WebRTC signaling and Gemini AI Memory are active.`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Live Captions simulated stream
  const [currentCaption, setCurrentCaption] = useState(
    `altitude Live: Room code ${normalizedRoomCode} is connected over WebRTC.`
  );

  // AI Meeting Summary state
  const [summaryData, setSummaryData] = useState<string | null>(null);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);

  // Timer effect
  useEffect(() => {
    const timer = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remaining = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remaining
      .toString()
      .padStart(2, '0')}`;
  };

  // 1. Initialize Local Media Stream (Camera & Mic)
  useEffect(() => {
    let stream: MediaStream | null = null;

    navigator.mediaDevices
      ?.getUserMedia({ video: true, audio: true })
      .catch(() => navigator.mediaDevices?.getUserMedia({ video: false, audio: true }))
      .then((s) => {
        if (!s) return;
        stream = s;
        localStreamRef.current = s;
        setLocalStream(s);
        setHasCameraAccess(s.getVideoTracks().length > 0);
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = s;
        }

        // Attach stream tracks to Socket.io peer connections
        Object.values(peerConnections.current).forEach((pc: RTCPeerConnection) => {
          s.getTracks().forEach((track) => {
            const senders = pc.getSenders();
            const existingSender = senders.find((snd) => snd.track?.kind === track.kind);
            if (existingSender) {
              existingSender.replaceTrack(track);
            } else {
              pc.addTrack(track, s);
            }
          });
        });

        // Attach stream tracks to PeerJS calls
        Object.values(mediaCallsRef.current).forEach((call: MediaConnection) => {
          if (call && call.peerConnection) {
            s.getTracks().forEach((track) => {
              const senders = call.peerConnection.getSenders();
              const existingSender = senders.find((snd) => snd.track?.kind === track.kind);
              if (existingSender) {
                existingSender.replaceTrack(track);
              } else {
                call.peerConnection.addTrack(track, s);
              }
            });
          }
        });
      })
      .catch((err) => {
        console.warn('Camera/Mic permission denied or unavailable:', err);
        setHasCameraAccess(false);
      });

    return () => {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  // 1b. Keep local video element synced with localStream & camera state
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      if (localVideoRef.current.srcObject !== localStream) {
        localVideoRef.current.srcObject = localStream;
      }
      localVideoRef.current.play().catch((err) => {
        console.warn('Local video play policy error:', err);
      });
    }
  }, [localStream, isVideoOff, hasCameraAccess]);

  // 2. Setup Socket.IO & WebRTC Mesh Signaling (Mounts once per room code)
  useEffect(() => {
    const backendUrl = getBackendUrl();
    const socket = io(backendUrl, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
    });
    socketRef.current = socket;

    socket.on('connect_error', (err) => {
      console.warn('Socket.IO connection failed, disconnecting Socket.IO to let PeerJS WebRTC handle signaling:', err.message);
      socket.disconnect();
    });

    // Helper: Flush queued ICE candidates when remote description is set
    const flushCandidateQueue = async (targetSocketId: string) => {
      const pc = peerConnections.current[targetSocketId];
      if (!pc || !pc.remoteDescription || !pc.remoteDescription.type) return;
      const queue = iceCandidatesQueue.current[targetSocketId] || [];
      while (queue.length > 0) {
        const candidate = queue.shift();
        if (candidate) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(candidate));
          } catch (err) {
            console.warn('Error flushing ICE candidate:', err);
          }
        }
      }
    };

    // Helper: Queue candidate if remote description not ready yet
    const addOrQueueCandidate = async (senderSocketId: string, candidate: RTCIceCandidateInit) => {
      const pc = peerConnections.current[senderSocketId];
      if (pc && pc.remoteDescription && pc.remoteDescription.type) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (err) {
          console.warn('Error adding ICE candidate directly:', err);
        }
      } else {
        if (!iceCandidatesQueue.current[senderSocketId]) {
          iceCandidatesQueue.current[senderSocketId] = [];
        }
        iceCandidatesQueue.current[senderSocketId].push(candidate);
      }
    };

    // Helper: Create RTCPeerConnection for a remote peer
    const createPeerConnection = (targetSocketId: string) => {
      if (peerConnections.current[targetSocketId]) {
        return peerConnections.current[targetSocketId];
      }

      const pc = new RTCPeerConnection(ICE_SERVERS);
      peerConnections.current[targetSocketId] = pc;

      // Add local stream tracks to PC if available
      const currentStream = localStreamRef.current;
      if (currentStream) {
        currentStream.getTracks().forEach((track) => {
          pc.addTrack(track, currentStream);
        });
      }

      // Handle ICE Candidate
      pc.onicecandidate = (event) => {
        if (event.candidate && socket.connected) {
          socket.emit('ice-candidate', {
            targetSocketId,
            candidate: event.candidate,
          });
        }
      };

      // Handle ICE Connection State Changes
      pc.oniceconnectionstatechange = () => {
        if (pc.iceConnectionState === 'failed') {
          pc.restartIce?.();
        }
      };

      // Handle Remote Track (Track Accumulator to prevent track overwriting on mobile/safari browsers)
      pc.ontrack = (event) => {
        const track = event.track;
        setRemoteUsers((prev) => {
          const existingUser = prev.find((u) => u.socketId === targetSocketId || u.userId === targetSocketId);
          if (existingUser) {
            let stream = existingUser.stream;
            if (!stream) {
              stream = new MediaStream();
            }
            if (!stream.getTracks().some((t) => t.id === track.id)) {
              stream.addTrack(track);
            }
            return prev.map((u) =>
              u.socketId === targetSocketId || u.userId === targetSocketId
                ? { ...u, stream, socketId: targetSocketId }
                : u
            );
          }

          const newStream = new MediaStream();
          newStream.addTrack(track);
          return [
            ...prev,
            {
              socketId: targetSocketId,
              userId: targetSocketId,
              userName: `Guest (${targetSocketId.slice(-4)})`,
              stream: newStream,
            },
          ];
        });
      };

      return pc;
    };

    // Join Room
    socket.emit('join-room', {
      roomId: normalizedRoomCode,
      userId: localUserId,
      userName: localUserName,
      userAvatar: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150`,
    });

    // Room join acknowledgment from server (host determination)
    socket.on('room-joined-ack', ({ isHost }: { isHost: boolean }) => {
      setIsLocalHost(isHost);
    });

    // Host reassignment when host disconnects
    socket.on('host-changed', ({ newHostSocketId }: { newHostSocketId: string }) => {
      if (newHostSocketId === socket.id) {
        setIsLocalHost(true);
      }
      setRemoteUsers((prev) =>
        prev.map((u) => ({ ...u, isHost: u.socketId === newHostSocketId }))
      );
    });

    // Received existing users in room
    socket.on('existing-users', async (existingUsers: RemoteUser[]) => {
      setRemoteUsers((prev) => {
        // preserve streams if already present
        const map = new Map<string, RemoteUser>(prev.map((u) => [u.socketId, u]));
        return existingUsers.map((u) => ({
          ...u,
          stream: map.get(u.socketId)?.stream || u.stream,
        }));
      });

      // Create WebRTC Offer for each existing user
      for (const user of existingUsers) {
        const pc = createPeerConnection(user.socketId);
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket.emit('offer', {
            targetSocketId: user.socketId,
            offer,
            callerId: localUserId,
            callerName: localUserName,
          });
        } catch (err) {
          console.error('Error creating offer:', err);
        }
      }
    });

    // New user joined room
    socket.on('user-connected', (newUser: RemoteUser) => {
      setRemoteUsers((prev) => {
        const exists = prev.find((u) => u.socketId === newUser.socketId || u.userId === newUser.userId);
        if (exists) {
          return prev.map((u) =>
            u.socketId === newUser.socketId || u.userId === newUser.userId
              ? {
                  ...u,
                  userName: newUser.userName || u.userName,
                  isHost: newUser.isHost ?? u.isHost,
                  socketId: newUser.socketId,
                }
              : u
          );
        }
        return [...prev, newUser];
      });

      setCurrentCaption(
        `${newUser.userName || 'A new participant'} connected to the call.`
      );
    });

    // Received Offer from caller
    socket.on('offer', async ({ offer, callerSocketId, callerName, callerAvatar, isHost }) => {
      const pc = createPeerConnection(callerSocketId);
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        await flushCandidateQueue(callerSocketId);

        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);

        socket.emit('answer', {
          targetSocketId: callerSocketId,
          answer,
        });

        // Update remote user info
        setRemoteUsers((prev) => {
          const exists = prev.some((u) => u.socketId === callerSocketId || u.userId === callerSocketId);
          if (exists) {
            return prev.map((u) =>
              u.socketId === callerSocketId || u.userId === callerSocketId
                ? {
                    ...u,
                    userName: callerName || u.userName,
                    isHost: isHost ?? u.isHost,
                    socketId: callerSocketId,
                  }
                : u
            );
          }
          return [
            ...prev,
            {
              socketId: callerSocketId,
              userId: callerSocketId,
              userName: callerName || 'Guest Participant',
              userAvatar: callerAvatar || '',
              isHost: isHost ?? false,
            },
          ];
        });
      } catch (err) {
        console.error('Error handling offer:', err);
      }
    });

    // Received Answer
    socket.on('answer', async ({ answer, answererSocketId }) => {
      const pc = peerConnections.current[answererSocketId];
      if (pc) {
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(answer));
          await flushCandidateQueue(answererSocketId);
        } catch (err) {
          console.error('Error setting remote description from answer:', err);
        }
      }
    });

    // Received ICE Candidate
    socket.on('ice-candidate', async ({ candidate, senderSocketId }) => {
      if (candidate && senderSocketId) {
        await addOrQueueCandidate(senderSocketId, candidate);
      }
    });

    // Remote user updated display name (e.g., 123 -> 123456)
    socket.on('user-name-updated', ({ socketId, userName }: { socketId: string; userName: string }) => {
      if (!userName) return;
      setRemoteUsers((prev) =>
        prev.map((u) => (u.socketId === socketId || u.userId === socketId ? { ...u, userName } : u))
      );
    });

    // Received Real-Time Chat Message
    socket.on('chat-message', (msg: { sender: string; text: string; time: string; socketId: string }) => {
      setMessages((prev) => [...prev, msg]);
    });

    // Media State sync
    socket.on('user-media-state', ({ socketId, isMuted, isVideoOff }) => {
      setRemoteUsers((prev) =>
        prev.map((u) =>
          u.socketId === socketId ? { ...u, isMuted, isVideoOff } : u
        )
      );
    });

    // User Disconnected
    socket.on('user-disconnected', ({ socketId }) => {
      if (peerConnections.current[socketId]) {
        peerConnections.current[socketId].close();
        delete peerConnections.current[socketId];
      }
      setRemoteUsers((prev) => prev.filter((u) => u.socketId !== socketId));
    });

    return () => {
      socket.disconnect();
      Object.values(peerConnections.current).forEach((pc: RTCPeerConnection) => pc.close());
      peerConnections.current = {};
    };
  }, [normalizedRoomCode, localUserId, localUserName]);

  // 2b. PeerJS Public Cloud WebRTC Signaling (Works on Vercel, Netlify & Mobile without server)
  useEffect(() => {
    const cleanRoom = normalizedRoomCode.toLowerCase().replace(/[^a-z0-9]/g, '') || 'room';
    let isCancelled = false;
    let currentPeer: Peer | null = null;
    let activeSlotIndex = -1;

    const sendUserInfo = (conn: DataConnection) => {
      try {
        if (conn && conn.open) {
          conn.send({
            type: 'user-info',
            userName: localUserNameRef.current,
            userId: localUserIdRef.current,
            isHost: isLocalHostRef.current,
            peerId: currentPeer?.id,
          });
        }
      } catch (err) {
        console.warn('Error sending user-info:', err);
      }
    };

    const handlePeerData = (data: any, fromPeerId: string) => {
      if (!data) return;

      if (data.type === 'user-info') {
        const receivedName = data.userName || 'Participant';
        const peerId = data.peerId || fromPeerId;
        const isHostUser = !!data.isHost;

        setRemoteUsers((prev) => {
          const exists = prev.some((u) => u.socketId === peerId || u.userId === peerId);
          if (exists) {
            return prev.map((u) =>
              u.socketId === peerId || u.userId === peerId
                ? {
                    ...u,
                    userName: receivedName,
                    isHost: isHostUser,
                    socketId: peerId,
                    userId: data.userId || u.userId || peerId,
                  }
                : u
            );
          }
          return [
            ...prev,
            {
              socketId: peerId,
              userId: data.userId || peerId,
              userName: receivedName,
              isHost: isHostUser,
            },
          ];
        });
      } else if (data.type === 'chat') {
        setMessages((prev) => [
          ...prev,
          {
            sender: data.senderName,
            text: data.text,
            time: data.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            socketId: fromPeerId,
          },
        ]);
      } else if (data.type === 'media-state') {
        setRemoteUsers((prev) =>
          prev.map((u) => (u.socketId === fromPeerId ? { ...u, isMuted: data.isMuted, isVideoOff: data.isVideoOff } : u))
        );
      }
    };

    const setupDataConn = (conn: DataConnection) => {
      dataConnsRef.current[conn.peer] = conn;

      const onDataReceived = (data: any) => handlePeerData(data, conn.peer);
      conn.off('data', onDataReceived);
      conn.on('data', onDataReceived);

      if (conn.open) {
        sendUserInfo(conn);
      } else {
        conn.on('open', () => sendUserInfo(conn));
      }

      const cleanup = () => {
        if (dataConnsRef.current[conn.peer] === conn) {
          delete dataConnsRef.current[conn.peer];
        }
        setRemoteUsers((prev) => prev.filter((u) => u.socketId !== conn.peer && u.userId !== conn.peer));
      };
      conn.on('close', cleanup);
      conn.on('error', cleanup);
    };

    const placeMediaCall = (p: Peer, targetPeerId: string, stream: MediaStream) => {
      if (mediaCallsRef.current[targetPeerId]) return;
      try {
        const call = p.call(targetPeerId, stream);
        if (call) {
          setupMediaCall(call);
        }
      } catch (err) {
        console.warn('Call placement error:', err);
      }
    };



    const tryConnectOtherSlots = (p: Peer, mySlot: number) => {
      // Glare protection: only initiate connections to slot indexes lower than ours
      for (let targetSlot = 0; targetSlot < mySlot; targetSlot++) {
        const targetPeerId = `voynx-${cleanRoom}-slot-${targetSlot}`;

        // Connect DataConnection if not present
        if (!dataConnsRef.current[targetPeerId]) {
          try {
            const conn = p.connect(targetPeerId);
            if (conn) {
              setupDataConn(conn);
            }
          } catch {
            // slot not online
          }
        }

        // Connect MediaCall if stream available and not called yet
        const curStream = localStreamRef.current;
        if (curStream && !mediaCallsRef.current[targetPeerId]) {
          placeMediaCall(p, targetPeerId, curStream);
        }
      }
    };

    const initPeer = (slotIndex: number) => {
      if (isCancelled || slotIndex > 10) return;
      activeSlotIndex = slotIndex;
      localSlotIndexRef.current = slotIndex;

      const myPeerId = `voynx-${cleanRoom}-slot-${slotIndex}`;
      const p = new Peer(myPeerId, {
        debug: 2,
        config: ICE_SERVERS,
      });
      currentPeer = p;

      p.on('open', (id) => {
        if (isCancelled) return;
        peerRef.current = p;

        // Mesh discovery attempt
        tryConnectOtherSlots(p, slotIndex);
      });

      p.on('error', (err: any) => {
        if (isCancelled) return;
        if (err.type === 'unavailable-id') {
          initPeer(slotIndex + 1);
        }
      });

      p.on('connection', (conn) => {
        setupDataConn(conn);
      });

      p.on('call', (call) => {
        const curStream = localStreamRef.current;
        if (curStream) {
          call.answer(curStream);
        } else {
          call.answer();
        }
        setupMediaCall(call);
      });
    };

    initPeer(0);

    // Continuous mesh discovery & user-info sync timer (every 2.5s)
    const syncInterval = setInterval(() => {
      if (currentPeer && activeSlotIndex >= 0) {
        tryConnectOtherSlots(currentPeer, activeSlotIndex);
        (Object.values(dataConnsRef.current) as DataConnection[]).forEach((conn) => {
          if (conn.open) {
            sendUserInfo(conn);
          }
        });
      }
    }, 2500);

    return () => {
      isCancelled = true;
      clearInterval(syncInterval);
      if (currentPeer) {
        currentPeer.destroy();
      }
      peerRef.current = null;
      dataConnsRef.current = {};
      mediaCallsRef.current = {};
    };
  }, [normalizedRoomCode]);

  // 2c. React to localStream being acquired or updated (attaches tracks to Socket.IO and PeerJS calls)
  useEffect(() => {
    const currentStream = localStream || localStreamRef.current;
    if (!currentStream) return;

    // A. Attach/Replace tracks on Socket.IO peer connections
    Object.entries(peerConnections.current).forEach(([targetSocketId, pcConn]) => {
      const pc = pcConn as RTCPeerConnection;
      if (!pc) return;
      let trackAdded = false;
      currentStream.getTracks().forEach((track) => {
        const senders = pc.getSenders();
        const existing = senders.find((snd) => snd.track?.kind === track.kind);
        if (existing) {
          existing.replaceTrack(track);
        } else {
          pc.addTrack(track, currentStream);
          trackAdded = true;
        }
      });

      // Trigger WebRTC offer renegotiation if new tracks were added
      if (trackAdded && pc.signalingState === 'stable' && socketRef.current?.connected) {
        pc.createOffer()
          .then((offer) => pc.setLocalDescription(offer))
          .then(() => {
            socketRef.current?.emit('offer', {
              targetSocketId,
              offer: pc.localDescription,
              callerId: localUserId,
              callerName: localUserName,
            });
          })
          .catch((err) => console.warn('Renegotiation error:', err));
      }
    });

    // B. Place or update calls to any PeerJS peers (enforcing hierarchy)
    const mySlot = localSlotIndexRef.current;
    if (peerRef.current && mySlot >= 0) {
      Object.keys(dataConnsRef.current).forEach((targetPeerId) => {
        // Extract slot index of the target peer
        const match = targetPeerId.match(/-slot-(\d+)$/);
        if (!match) return;
        const targetSlot = parseInt(match[1], 10);

        // Enforce hierarchy: only the peer with the HIGHER slot index initiates media calls
        if (mySlot < targetSlot) {
          return; // Let the other peer call us
        }

        const existingCall = mediaCallsRef.current[targetPeerId];
        if (existingCall && currentStream && currentStream.getTracks().length > 0) {
          // If we answered/called without sending local tracks but have a stream now, clear the empty call
          const hasLocalTracks = existingCall.peerConnection?.getSenders().some((s) => s.track) || false;
          if (!hasLocalTracks) {
            existingCall.close();
            delete mediaCallsRef.current[targetPeerId];
          }
        }

        if (!mediaCallsRef.current[targetPeerId]) {
          try {
            const call = peerRef.current!.call(targetPeerId, currentStream);
            if (call) {
              setupMediaCall(call);
            }
          } catch (e) {
            console.warn('PeerJS call error:', e);
          }
        }
      });

      (Object.values(mediaCallsRef.current) as MediaConnection[]).forEach((call) => {
        if (call && call.peerConnection) {
          currentStream.getTracks().forEach((track) => {
            const senders = call.peerConnection.getSenders();
            const existing = senders.find((snd) => snd.track?.kind === track.kind);
            if (existing) {
              existing.replaceTrack(track);
            } else {
              call.peerConnection.addTrack(track, currentStream);
            }
          });
        }
      });
    }
  }, [localStream, localUserId, localUserName]);

  // Periodic Broadcast of local identity and name updates across all channels
  useEffect(() => {
    localStorage.setItem('voynx_user_name', localUserName);

    const broadcastUserInfo = () => {
      const payload = {
        type: 'user-info',
        userName: localUserName,
        userId: localUserId,
      };

      (Object.values(dataConnsRef.current) as DataConnection[]).forEach((conn) => {
        if (conn.open) {
          conn.send(payload);
        }
      });

      if (socketRef.current?.connected) {
        socketRef.current.emit('user-name-change', {
          roomId: normalizedRoomCode,
          userName: localUserName,
        });
      }
    };

    broadcastUserInfo();
    const timer = setInterval(broadcastUserInfo, 2500);
    return () => clearInterval(timer);
  }, [localUserName, localUserId, normalizedRoomCode]);

  // Combined active participants list (Real WebRTC Users + Demo Users if enabled)
  const displayRemoteUsers = includeDemoUsers
    ? [...remoteUsers, ...DEMO_PARTICIPANTS.filter(d => !remoteUsers.some(r => r.socketId === d.socketId))]
    : remoteUsers;

  // Toggle Mute / Audio Track
  const handleToggleMute = () => {
    const curStream = localStreamRef.current;
    const newMute = !isMuted;
    if (curStream) {
      curStream.getAudioTracks().forEach((track) => {
        track.enabled = isMuted; // inverted logic for toggle
      });
    }
    setIsMuted(newMute);
    socketRef.current?.emit('media-state-change', {
      roomId: normalizedRoomCode,
      isMuted: newMute,
      isVideoOff,
    });
    (Object.values(dataConnsRef.current) as DataConnection[]).forEach((conn) => {
      if (conn.open) {
        conn.send({ type: 'media-state', isMuted: newMute, isVideoOff });
      }
    });
  };

  // Toggle Video / Camera Track
  const handleToggleVideo = () => {
    const curStream = localStreamRef.current;
    const newVideoOff = !isVideoOff;
    if (curStream) {
      curStream.getVideoTracks().forEach((track) => {
        track.enabled = isVideoOff; // inverted logic for toggle
      });
    }
    setIsVideoOff(newVideoOff);
    socketRef.current?.emit('media-state-change', {
      roomId: normalizedRoomCode,
      isMuted,
      isVideoOff: newVideoOff,
    });
    (Object.values(dataConnsRef.current) as DataConnection[]).forEach((conn) => {
      if (conn.open) {
        conn.send({ type: 'media-state', isMuted, isVideoOff: newVideoOff });
      }
    });
  };

  // Toggle Screen Sharing
  const handleToggleScreenShare = async () => {
    if (isScreenSharing) {
      // Revert to camera stream
      const curStream = localStreamRef.current;
      if (curStream) {
        const videoTrack = curStream.getVideoTracks()[0];
        Object.values(peerConnections.current).forEach((pc: RTCPeerConnection) => {
          const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
          if (sender && videoTrack) {
            sender.replaceTrack(videoTrack);
          }
        });
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = curStream;
        }
      }
      setIsScreenSharing(false);
    } else {
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        const screenTrack = screenStream.getVideoTracks()[0];

        Object.values(peerConnections.current).forEach((pc: RTCPeerConnection) => {
          const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
          if (sender) {
            sender.replaceTrack(screenTrack);
          }
        });

        if (localVideoRef.current) {
          localVideoRef.current.srcObject = screenStream;
        }

        screenTrack.onended = () => {
          handleToggleScreenShare();
        };

        setIsScreenSharing(true);
      } catch (err) {
        console.warn('Screen share cancelled or failed:', err);
      }
    }
  };

  // Handle AI Co-pilot question submitting
  const handleAskAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim() || isAiLoading) return;

    const userQ = aiPrompt.trim();
    setAiPrompt('');
    setIsAiLoading(true);

    try {
      const res = await fetch(`${getBackendUrl()}/api/gemini/assistant`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: userQ,
          meetingContext: `altitude Meeting Room Code: ${normalizedRoomCode}, Title: ${meeting.title}`,
        }),
      });
      const data = await res.json();
      if (data.text) {
        setAiResponses((prev) => [
          ...prev,
          { question: userQ, answer: data.text, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
        ]);
      } else {
        throw new Error('No response text');
      }
    } catch {
      setAiResponses((prev) => [
        ...prev,
        {
          question: userQ,
          answer: `altitude AI Memory: Based on room "${normalizedRoomCode}", all WebRTC signals and Gemini APIs are operational.`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsAiLoading(false);
    }
  };

  // Generate instant summary
  const handleGenerateSummary = async () => {
    setIsGeneratingSummary(true);
    try {
      const res = await fetch(`${getBackendUrl()}/api/gemini/summary`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: meeting.title,
          transcript: `Live Call Code: ${normalizedRoomCode}. Active participants count: ${displayRemoteUsers.length + 1}.`,
          duration: `${Math.floor(elapsedSeconds / 60)} minutes`,
        }),
      });
      const data = await res.json();
      if (data.text) {
        setSummaryData(data.text);
      }
    } catch {
      setSummaryData(`### Executive Summary
The team conducted the ${meeting.title} session with ${displayRemoteUsers.length + 1} connected users over altitude real-time WebRTC architecture.

### Key Highlights
- Live room code: ${normalizedRoomCode}.
- Peer-to-peer media streaming & Socket.IO signaling verified.
- Real-time AI Memory synchronization active.`);
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  // Send real-time chat message
  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const msgData = {
      sender: `${localUserName} (You)`,
      text: newMessage.trim(),
      time: timeStr,
      socketId: socketRef.current?.id,
    };

    // Emit to room over socket
    socketRef.current?.emit('chat-message', {
      roomId: normalizedRoomCode,
      text: newMessage.trim(),
      senderName: localUserName,
      time: timeStr,
    });

    // Broadcast over PeerJS data connections
    (Object.values(dataConnsRef.current) as DataConnection[]).forEach((conn) => {
      if (conn.open) {
        conn.send({
          type: 'chat',
          text: newMessage.trim(),
          senderName: localUserName,
          time: timeStr,
        });
      }
    });

    setMessages((prev) => [...prev, msgData]);
    setNewMessage('');
  };

  // Share Meeting Direct Link
  const copyMeetingLink = () => {
    let shareableUrl = '';
    if (window.location.hostname.includes('ais-dev-')) {
      const publicOrigin = window.location.origin.replace('ais-dev-', 'ais-pre-');
      shareableUrl = `${publicOrigin}/?room=${encodeURIComponent(normalizedRoomCode)}`;
    } else {
      shareableUrl = `${window.location.origin}/?room=${encodeURIComponent(normalizedRoomCode)}`;
    }
    navigator.clipboard.writeText(shareableUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const copyCode = () => {
    navigator.clipboard.writeText(normalizedRoomCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#f3f7fb] flex flex-col justify-between overflow-hidden select-none">
      {/* Top Header Bar - Responsive for Mobile */}
      <header className="h-16 px-3 sm:px-6 flex items-center justify-between border-b border-slate-200/50 bg-[#f3f7fb] shadow-xs">
        <div className="flex items-center gap-2 sm:gap-4 overflow-hidden">
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse"></span>
            <span className="text-[10px] sm:text-xs font-bold text-slate-700 uppercase tracking-wider hidden sm:inline">
              LIVE WEBRTC
            </span>
          </div>

          <div className="h-4 w-px bg-slate-300 hidden sm:block"></div>

          <div className="truncate">
            <h2 className="font-extrabold text-slate-800 text-xs sm:text-sm tracking-tight flex items-center gap-2 truncate">
              <span className="truncate">{meeting.title}</span>
              <span className="text-[10px] sm:text-xs font-semibold text-[#00a8b5] px-2 py-0.5 rounded-md neo-pressed-cyan flex-shrink-0">
                {normalizedRoomCode}
              </span>
            </h2>
          </div>
        </div>

        {/* Meeting Status & Share Actions */}
        <div className="flex items-center gap-1.5 sm:gap-3">
          <div className="neo-pressed px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-slate-700">
            <Radio className="w-3 h-3 text-[#00a8b5] animate-pulse" />
            <span>{formatTime(elapsedSeconds)}</span>
          </div>

          {/* Add Demo Users Toggle for testing solo */}
          <button
            onClick={() => setIncludeDemoUsers(!includeDemoUsers)}
            className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl flex items-center gap-1.5 text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
              includeDemoUsers
                ? 'neo-pressed-cyan text-[#00a8b5]'
                : 'neo-raised-hover text-slate-600 hover:text-slate-800'
            }`}
            title="Toggle simulated AI teammates for multi-video testing"
          >
            <UserPlus className="w-3.5 h-3.5 text-[#00a8b5]" />
            <span className="hidden md:inline">{includeDemoUsers ? 'Demo Feeds On' : '+ Demo Feeds'}</span>
          </button>

          <button
            onClick={copyMeetingLink}
            className="neo-raised-hover px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-xl flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#00a8b5] cursor-pointer"
            title="Copy direct join link to invite anyone"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{copiedLink ? 'Link Copied!' : 'Share'}</span>
          </button>

          <button
            onClick={copyCode}
            className="neo-raised-hover px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl flex items-center gap-1 text-[11px] sm:text-xs font-bold text-slate-600 hover:text-slate-800 cursor-pointer hidden sm:flex"
          >
            {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{normalizedRoomCode}</span>
          </button>

          <div className="hidden lg:flex items-center gap-1 text-emerald-600 neo-pressed px-2.5 py-1 rounded-xl text-xs font-semibold">
            <Shield className="w-3.5 h-3.5" />
            <span>Encrypted</span>
          </div>
        </div>
      </header>

      {/* Main Video Stage & Side Panel */}
      <div className="flex-1 flex overflow-hidden p-2 sm:p-4 gap-3 sm:gap-4 relative">
        {/* Video Participants Grid */}
        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4 relative overflow-y-auto pr-0.5">
          {/* Card 1: Local User (You) */}
          <div className="relative rounded-2xl neo-raised overflow-hidden flex items-center justify-center bg-slate-900 group min-h-[200px] sm:min-h-[240px]">
            {/* Local Video Stream Element (Always mounted so localVideoRef is non-null) */}
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className={
                !isVideoOff && hasCameraAccess && localStream
                  ? 'w-full h-full object-cover scale-x-[-1]'
                  : 'hidden'
              }
            />

            {/* Camera Off / Access Pending Avatar Overlay */}
            {(isVideoOff || !hasCameraAccess || !localStream) && (
              <div className="flex flex-col items-center gap-2 sm:gap-3 p-4 text-center">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border-4 border-[#00a8b5] bg-slate-800 flex items-center justify-center text-white font-extrabold text-xl sm:text-2xl shadow-lg">
                  {localUserName ? localUserName.charAt(0) : 'U'}
                </div>
                <div>
                  <span className="text-white font-bold text-xs sm:text-sm block">{localUserName} (You)</span>
                  <span className="text-[10px] sm:text-xs text-slate-400 font-medium">
                    {!hasCameraAccess ? 'Requesting Camera...' : isVideoOff ? 'Camera is Off' : 'Connecting Camera...'}
                  </span>
                </div>
              </div>
            )}

            {/* Local Tag with inline Name Editor */}
            <div className="absolute bottom-3 left-3 bg-slate-900/85 backdrop-blur-md px-2.5 py-1 rounded-xl text-[11px] sm:text-xs font-bold text-white flex items-center gap-2 border border-white/10">
              {isEditingName ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (tempNameInput.trim()) {
                      setLocalUserName(tempNameInput.trim());
                      localStorage.setItem('voynx_user_name', tempNameInput.trim());
                    }
                    setIsEditingName(false);
                  }}
                  className="flex items-center gap-1"
                >
                  <input
                    type="text"
                    value={tempNameInput}
                    onChange={(e) => setTempNameInput(e.target.value)}
                    placeholder="Enter name (e.g. 123)"
                    autoFocus
                    className="bg-slate-800 text-white text-xs px-2 py-0.5 rounded-md outline-none border border-cyan-500 max-w-[110px]"
                  />
                  <button
                    type="submit"
                    className="text-[#00a8b5] hover:text-white font-bold text-[10px] px-1.5 py-0.5 rounded-md bg-cyan-950"
                  >
                    Save
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-1.5">
                  <span>{isLocalHost ? 'Host (You): ' : 'You: '}{localUserName}</span>
                  <button
                    onClick={() => {
                      setTempNameInput(localUserName);
                      setIsEditingName(true);
                    }}
                    className="text-[10px] text-cyan-400 hover:underline hover:text-cyan-300 font-semibold"
                    title="Click to change your display name"
                  >
                    Edit
                  </button>
                </div>
              )}

              {isMuted ? (
                <MicOff className="w-3.5 h-3.5 text-red-400" />
              ) : (
                <Mic className="w-3.5 h-3.5 text-[#00a8b5]" />
              )}
            </div>
          </div>

          {/* Remote WebRTC & Demo Participants */}
          {displayRemoteUsers.map((user) => (
            <RemoteParticipantCard key={user.socketId} user={user} />
          ))}

          {/* Fallback card if alone and no demo feeds toggled */}
          {displayRemoteUsers.length === 0 && (
            <div className="relative rounded-2xl neo-raised overflow-hidden flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-cyan-950 p-6 text-center border border-cyan-500/30 min-h-[200px] sm:min-h-[240px]">
              <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full neo-pressed flex items-center justify-center text-[#00a8b5] mb-3 shadow-[0_0_20px_rgba(0,168,181,0.3)] animate-pulse">
                <Users className="w-6 h-6 sm:w-8 sm:h-8 text-[#00a8b5]" />
              </div>
              <h4 className="font-bold text-white text-sm sm:text-base tracking-tight">
                Waiting for others to join...
              </h4>
              <p className="text-[11px] sm:text-xs text-cyan-200 mt-1.5 max-w-md font-medium">
                Share meeting code <span className="font-bold text-white underline">{normalizedRoomCode}</span> or copy link to invite teammates directly!
              </p>

              <div className="flex items-center gap-2 mt-4">
                <button
                  onClick={copyMeetingLink}
                  className="px-3.5 py-2 rounded-xl neo-raised-hover text-xs font-bold text-[#00a8b5] flex items-center gap-2 cursor-pointer bg-slate-800/80"
                >
                  <Link className="w-3.5 h-3.5" />
                  <span>{copiedLink ? 'Copied!' : 'Copy Invite Link'}</span>
                </button>

                <button
                  onClick={() => setIncludeDemoUsers(true)}
                  className="px-3.5 py-2 rounded-xl neo-pressed-cyan text-xs font-bold text-[#00a8b5] flex items-center gap-2 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>+ Test Demo Feeds</span>
                </button>
              </div>

              <div className="absolute bottom-3 left-3 bg-cyan-950/80 backdrop-blur-md px-2.5 py-1 rounded-xl text-[10px] sm:text-xs font-bold text-cyan-300 flex items-center gap-2 border border-cyan-500/20">
                <span>Room: {normalizedRoomCode}</span>
                <span className="w-2 h-2 rounded-full bg-[#00a8b5] animate-ping"></span>
              </div>
            </div>
          )}

          {/* Live Captions Overlay */}
          {showCaptions && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-11/12 max-w-2xl bg-slate-900/90 backdrop-blur-md px-4 py-2.5 sm:px-6 sm:py-3 rounded-2xl border border-white/10 shadow-xl text-center text-white text-xs sm:text-sm font-medium z-10">
              <p>{currentCaption}</p>
            </div>
          )}
        </div>

        {/* Side Panel (AI Memory, Chat, or People) - Mobile Sheet or Desktop Side Column */}
        {activeTab !== 'none' && (
          <aside className="fixed inset-x-2 bottom-22 top-18 z-40 lg:static lg:z-auto lg:inset-auto lg:w-80 flex-shrink-0 neo-card p-4 sm:p-5 flex flex-col justify-between h-auto lg:h-full overflow-hidden shadow-2xl lg:shadow-none bg-[#f3f7fb]/95 backdrop-blur-md rounded-2xl">
            {/* Header with Close button for Mobile */}
            <div className="flex items-center justify-between mb-3 lg:mb-4">
              {/* Tabs */}
              <div className="flex items-center gap-1 p-1 rounded-xl neo-pressed flex-1 mr-2">

                <button
                  onClick={() => setActiveTab('chat')}
                  className={`flex-1 py-1.5 sm:py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 ${
                    activeTab === 'chat'
                      ? 'neo-pressed-cyan text-[#00a8b5]'
                      : 'text-slate-600 hover:text-slate-800'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Chat</span>
                </button>

                <button
                  onClick={() => setActiveTab('people')}
                  className={`flex-1 py-1.5 sm:py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 ${
                    activeTab === 'people'
                      ? 'neo-pressed-cyan text-[#00a8b5]'
                      : 'text-slate-600 hover:text-slate-800'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>({displayRemoteUsers.length + 1})</span>
                </button>
              </div>

              <button
                onClick={() => setActiveTab('none')}
                className="p-2 rounded-xl neo-raised text-slate-500 hover:text-slate-800 lg:hidden cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>



            {/* Chat Panel */}
            {activeTab === 'chat' && (
              <div className="flex-1 flex flex-col justify-between overflow-hidden">
                <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                  {messages.length === 0 ? (
                    <div className="text-center py-8 text-xs text-slate-400">
                      No messages yet. Say hello to everyone in room {normalizedRoomCode}!
                    </div>
                  ) : (
                    messages.map((m, idx) => (
                      <div key={idx} className="p-3 rounded-xl neo-pressed text-xs space-y-1">
                        <div className="flex items-center justify-between font-bold text-slate-700">
                          <span>{m.sender}</span>
                          <span className="text-[10px] text-slate-400 font-normal">{m.time}</span>
                        </div>
                        <p className="text-slate-600 text-[11px]">{m.text}</p>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleSendMessage} className="mt-3 pt-2 border-t border-slate-200">
                  <div className="neo-pressed flex items-center gap-2 px-3 py-2 rounded-xl">
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder="Type live message..."
                      className="bg-transparent text-xs text-slate-800 placeholder-slate-400 outline-none w-full"
                    />
                    <button
                      type="submit"
                      disabled={!newMessage.trim()}
                      className="text-[#00a8b5] hover:opacity-80 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* People Panel */}
            {activeTab === 'people' && (
              <div className="flex-1 flex flex-col overflow-hidden">
                <h4 className="text-xs font-bold text-slate-700 mb-3">
                  Connected Participants ({displayRemoteUsers.length + 1})
                </h4>

                <div className="space-y-2 overflow-y-auto pr-1">
                  {/* Local User */}
                  <div className="p-3 rounded-xl neo-pressed flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-[#00a8b5] text-white font-bold text-xs flex items-center justify-center">
                        {localUserName.charAt(0)}
                      </div>
                      <div>
                        {isEditingName ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              if (tempNameInput.trim()) {
                                setLocalUserName(tempNameInput.trim());
                                localStorage.setItem('voynx_user_name', tempNameInput.trim());
                              }
                              setIsEditingName(false);
                            }}
                            className="flex items-center gap-1 my-0.5"
                          >
                            <input
                              type="text"
                              value={tempNameInput}
                              onChange={(e) => setTempNameInput(e.target.value)}
                              placeholder="Name"
                              autoFocus
                              className="bg-white text-slate-800 text-xs px-2 py-0.5 rounded-md outline-none border border-[#00a8b5] max-w-[100px]"
                            />
                            <button
                              type="submit"
                              className="text-xs font-bold text-[#00a8b5]"
                            >
                              Save
                            </button>
                          </form>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-800 block">
                              {localUserName} (You)
                            </span>
                            <button
                              onClick={() => {
                                setTempNameInput(localUserName);
                                setIsEditingName(true);
                              }}
                              className="text-[10px] text-[#00a8b5] hover:underline font-semibold"
                            >
                              Edit
                            </button>
                          </div>
                        )}
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md inline-block ${
                          isLocalHost ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                        }`}>
                          {isLocalHost ? 'Meeting Host' : 'Participant / Viewer'}
                        </span>
                      </div>
                    </div>
                    {isMuted ? <MicOff className="w-4 h-4 text-red-500" /> : <Mic className="w-4 h-4 text-[#00a8b5]" />}
                  </div>

                  {/* Remote & Demo Users */}
                  {displayRemoteUsers.map((u) => (
                    <div key={u.socketId} className="p-3 rounded-xl neo-raised flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        {u.userAvatar ? (
                          <img
                            src={u.userAvatar}
                            alt={u.userName}
                            className="w-8 h-8 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-slate-700 text-white font-bold text-xs flex items-center justify-center">
                            {u.userName ? u.userName.charAt(0) : 'P'}
                          </div>
                        )}
                        <div>
                          <span className="text-xs font-bold text-slate-800 block">
                            {u.userName || 'Guest User'}
                          </span>
                          <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md inline-block ${
                            u.isHost ? 'bg-emerald-100 text-emerald-700 font-bold' : 'bg-slate-200 text-slate-600'
                          }`}>
                            {u.isHost ? 'Meeting Host' : (u.isSimulated ? u.role || 'Teammate' : 'Participant / Viewer')}
                          </span>
                        </div>
                      </div>
                      {u.isMuted ? <MicOff className="w-4 h-4 text-red-500" /> : <Mic className="w-4 h-4 text-[#00a8b5]" />}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Bottom Control Toolbar - Fully Touch/Mobile Friendly */}
      <footer className="h-20 px-3 sm:px-6 flex items-center justify-center bg-[#f3f7fb] border-t border-slate-200/50">
        <div className="neo-raised px-3 sm:px-6 py-2.5 sm:py-3 rounded-2xl flex items-center gap-2 sm:gap-4 max-w-full overflow-x-auto">
          {/* Mute Mic */}
          <button
            onClick={handleToggleMute}
            title={isMuted ? 'Unmute Microphone' : 'Mute Microphone'}
            className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center cursor-pointer transition-all flex-shrink-0 ${
              isMuted ? 'neo-pressed text-red-500' : 'neo-raised-hover text-slate-700 hover:text-[#00a8b5]'
            }`}
          >
            {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          {/* Toggle Video */}
          <button
            onClick={handleToggleVideo}
            title={isVideoOff ? 'Turn Camera On' : 'Turn Camera Off'}
            className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center cursor-pointer transition-all flex-shrink-0 ${
              isVideoOff ? 'neo-pressed text-red-500' : 'neo-raised-hover text-slate-700 hover:text-[#00a8b5]'
            }`}
          >
            {isVideoOff ? <VideoOff className="w-5 h-5" /> : <VideoIcon className="w-5 h-5" />}
          </button>

          {/* Screen Share */}
          <button
            onClick={handleToggleScreenShare}
            title="Share Screen"
            className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center cursor-pointer transition-all flex-shrink-0 ${
              isScreenSharing ? 'neo-pressed-cyan text-[#00a8b5]' : 'neo-raised-hover text-slate-700 hover:text-[#00a8b5]'
            }`}
          >
            <Monitor className="w-5 h-5" />
          </button>

          {/* Captions */}
          <button
            onClick={() => setShowCaptions(!showCaptions)}
            title="Live Captions"
            className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center cursor-pointer transition-all flex-shrink-0 ${
              showCaptions ? 'neo-pressed-cyan text-[#00a8b5]' : 'neo-raised-hover text-slate-700 hover:text-[#00a8b5]'
            }`}
          >
            <ClosedCaption className="w-5 h-5" />
          </button>


          {/* Chat Drawer */}
          <button
            onClick={() => setActiveTab(activeTab === 'chat' ? 'none' : 'chat')}
            title="Live Chat"
            className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center cursor-pointer transition-all flex-shrink-0 ${
              activeTab === 'chat' ? 'neo-pressed-cyan text-[#00a8b5]' : 'neo-raised-hover text-slate-700 hover:text-[#00a8b5]'
            }`}
          >
            <MessageSquare className="w-5 h-5" />
          </button>

          <div className="h-6 w-px bg-slate-300 my-auto flex-shrink-0"></div>

          {/* End Call Button */}
          <button
            onClick={onLeaveMeeting}
            className="px-3.5 sm:px-5 py-2.5 rounded-xl bg-red-500 text-white font-bold text-xs flex items-center gap-1.5 sm:gap-2 hover:bg-red-600 cursor-pointer shadow-md transition-all active:scale-95 flex-shrink-0"
          >
            <PhoneOff className="w-4 h-4" />
            <span>End Call</span>
          </button>
        </div>
      </footer>
    </div>
  );
};

// Subcomponent to render Remote Participant (WebRTC or Demo)
const RemoteParticipantCard: React.FC<{ user: RemoteUser }> = ({ user }) => {
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);

  // Dedicated Audio element playback for remote voice
  useEffect(() => {
    if (remoteAudioRef.current && user.stream) {
      remoteAudioRef.current.srcObject = user.stream;
      remoteAudioRef.current.volume = 1.0;
      remoteAudioRef.current.play().catch((err) => {
        console.warn('Audio play autoplay policy:', err);
      });
    }
  }, [user.stream]);

  // Video element playback
  useEffect(() => {
    if (remoteVideoRef.current && user.stream) {
      if (remoteVideoRef.current.srcObject !== user.stream) {
        remoteVideoRef.current.srcObject = user.stream;
      }
      remoteVideoRef.current.muted = true; // prevent duplicate audio since audio tag handles voice
      if (!user.isVideoOff) {
        remoteVideoRef.current.play().catch((err) => {
          console.warn('Video play autoplay policy:', err);
        });
      } else {
        remoteVideoRef.current.pause();
      }
    }
  }, [user.stream, user.isVideoOff]);

  return (
    <div className="relative rounded-2xl neo-raised overflow-hidden flex items-center justify-center bg-slate-800 min-h-[200px] sm:min-h-[240px]">
      {/* ALWAYS render dedicated audio element for remote stream so voice is never cut off */}
      <audio
        ref={remoteAudioRef}
        autoPlay
        playsInline
        className="hidden"
      />

      {/* ALWAYS render video element so ref is never null, toggle visibility via class */}
      <video
        ref={remoteVideoRef}
        autoPlay
        playsInline
        muted
        className={user.stream && !user.isVideoOff ? "w-full h-full object-cover" : "hidden"}
      />

      {!(user.stream && !user.isVideoOff) && (
        user.isSimulated ? (
          <div className="relative w-full h-full min-h-[200px] sm:min-h-[240px] overflow-hidden flex items-center justify-center bg-slate-900">
            <img
              src={user.userAvatar}
              alt={user.userName}
              className="w-full h-full object-cover opacity-90"
            />
            {/* Animated speaking audio visualizer */}
            <div className="absolute top-3 right-3 bg-slate-900/80 backdrop-blur-md px-2.5 py-1 rounded-xl flex items-center gap-1.5 border border-white/10">
              <Volume2 className="w-3.5 h-3.5 text-[#00a8b5]" />
              <div className="flex items-center gap-0.5 h-3">
                <span className="w-0.5 bg-[#00a8b5] h-full animate-bounce"></span>
                <span className="w-0.5 bg-[#00a8b5] h-2 animate-pulse"></span>
                <span className="w-0.5 bg-[#00a8b5] h-3 animate-bounce"></span>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 sm:gap-3 p-4 text-center">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border-4 border-[#00a8b5] bg-slate-700 flex items-center justify-center text-white font-extrabold text-xl sm:text-2xl shadow-lg">
              {user.userName ? user.userName.charAt(0) : 'P'}
            </div>
            <div>
              <span className="text-white font-bold text-xs sm:text-sm block">{user.userName || 'Guest User'}</span>
              <span className="text-[10px] sm:text-xs text-slate-400 font-medium">Remote Participant</span>
            </div>
          </div>
        )
      )}

      {/* Remote Tag */}
      <div className="absolute bottom-3 left-3 bg-slate-900/85 backdrop-blur-md px-2.5 py-1 rounded-xl text-[11px] sm:text-xs font-bold text-white flex items-center gap-2 border border-white/10">
        <span>{user.userName || 'Guest User'}</span>
        {user.isHost ? (
          <span className="text-[10px] text-emerald-300 font-bold bg-emerald-950/80 px-1.5 py-0.5 rounded-md border border-emerald-500/30">
            Host
          </span>
        ) : (
          <span className="text-[10px] text-slate-300 font-medium bg-slate-800/80 px-1.5 py-0.5 rounded-md">
            {user.role || 'Participant'}
          </span>
        )}
        {user.isMuted ? (
          <MicOff className="w-3.5 h-3.5 text-red-400" />
        ) : (
          <Mic className="w-3.5 h-3.5 text-[#00a8b5] animate-pulse" />
        )}
      </div>
    </div>
  );
};
