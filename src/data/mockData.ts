import { FeatureCard } from '../types';

// NOTE: All user-facing data (meetings, AI memory, recordings) now comes from
// Supabase. This file only holds static UI copy that never changes.
export const PREMIUM_FEATURES: FeatureCard[] = [
  {
    id: 'ai-memory',
    title: 'AI Memory',
    icon: 'brain',
    description: 'Automated executive summaries, key decisions, and instant action items powered by Gemini AI.',
    badge: 'Pro'
  },
  {
    id: 'screen-share',
    title: 'Screen Share',
    icon: 'screen',
    description: '4K Ultra-HD low-latency application and display sharing with annotation tools.',
    badge: '4K'
  },
  {
    id: 'live-captions',
    title: 'Live Captions',
    icon: 'cc',
    description: 'Real-time multi-language AI subtitle generation with speaker identification.',
    badge: 'Realtime'
  },
  {
    id: 'record-transcribe',
    title: 'Record & Transcribe',
    icon: 'mic',
    description: 'Cloud recording with instant searchable speech-to-text indexing and chaptering.',
    badge: 'Unlimited'
  },
  {
    id: 'breakout-rooms',
    title: 'Breakout Rooms',
    icon: 'users',
    description: 'Create sub-group brainstorming sessions with timer controls and broadcast messaging.',
    badge: 'Interactive'
  },
  {
    id: 'low-bandwidth',
    title: 'Low-Bandwidth Mode',
    icon: 'wifi',
    description: 'Smart AI neural compression reducing data usage by up to 75% on mobile networks.',
    badge: 'Smart'
  }
];
