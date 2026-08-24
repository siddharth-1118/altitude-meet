export type NavTab = 'home' | 'join' | 'schedule' | 'ai-memory' | 'recordings' | 'settings';

export interface Participant {
  id: string;
  name: string;
  avatar: string;
  isHost?: boolean;
  isMuted: boolean;
  isVideoOff: boolean;
  isSpeaking: boolean;
  isHandRaised?: boolean;
  role: string;
}

export interface Meeting {
  id: string;
  title: string;
  time: string;
  duration: string;
  description: string;
  participants: { name: string; avatar?: string; role?: string }[];
  code: string;
  hasCyanBorder?: boolean;
  status: 'upcoming' | 'live' | 'completed';
}

export interface FeatureCard {
  id: string;
  title: string;
  icon: string;
  description: string;
  badge?: string;
}

export interface AIMemoryItem {
  id: string;
  meetingTitle: string;
  date: string;
  duration: string;
  summary: string;
  keyDecisions: string[];
  actionItems: { id: string; task: string; owner: string; deadline: string; completed: boolean }[];
  sentiment: string;
}

export interface Recording {
  id: string;
  title: string;
  date: string;
  duration: string;
  size: string;
  views: number;
  thumbnailUrl: string;
  highlights: { timestamp: string; label: string; speaker: string }[];
}

export interface MailMessage {
  id: string;
  from: string;
  to: string;
  subject: string;
  body: string;
  timestamp: string;
  read: boolean;
}
