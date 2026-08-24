import React, { useState, useEffect } from 'react';
import { NavTab, Meeting, FeatureCard, AIMemoryItem, Recording } from './types';
import { PREMIUM_FEATURES } from './data/mockData';
import {
  fetchMeetings,
  fetchAIMemory,
  fetchRecordings,
  upsertMeeting,
  upsertAIMemoryItems,
} from './lib/api';
import { useAuth } from './lib/auth';
import { notifyMeetingStarted, notifyMeetingEnded } from './lib/notifications';
import { AuthScreen } from './components/AuthScreen';
import { ConfirmationGate } from './components/ConfirmationGate';
import { ConfirmPage } from './components/ConfirmPage';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { PremiumFeaturesGrid } from './components/PremiumFeaturesGrid';
import { UpcomingSchedule } from './components/UpcomingSchedule';
import { MeetingRoom } from './components/MeetingRoom';
import { AIMemoryView } from './components/AIMemoryView';
import { RecordingsView } from './components/RecordingsView';
import { ScheduleModal } from './components/ScheduleModal';
import { SettingsModal } from './components/SettingsModal';
import { FeatureDetailModal } from './components/FeatureDetailModal';
import { JoinNameModal } from './components/JoinNameModal';
import { Video, Calendar, Keyboard } from 'lucide-react';

export default function App() {
  const { user, loading, signOut, confirmed, refreshConfirmation, resendConfirmation } = useAuth();
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  // If the URL carries a confirmation token (?confirm=...), show the confirm page.
  const [confirmToken, setConfirmToken] = useState<string | null>(
    () => new URLSearchParams(window.location.search).get('confirm')
  );
  // All data comes from Supabase only. Empty until the DB responds.
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [aiMemoryItems, setAiMemoryItems] = useState<AIMemoryItem[]>([]);
  const [recordings, setRecordings] = useState<Recording[]>([]);

  // Active video call state & pre-join prompt state
  const [activeMeeting, setActiveMeeting] = useState<Meeting | null>(null);
  const [pendingMeetingToJoin, setPendingMeetingToJoin] = useState<Meeting | null>(null);
  const [userDisplayName, setUserDisplayName] = useState<string>(() => {
    return localStorage.getItem('voynx_user_name') || '';
  });

  // Modals
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [selectedFeature, setSelectedFeature] = useState<FeatureCard | null>(null);

  // Quick Join Code state
  const [joinCodeInput, setJoinCodeInput] = useState('');

  // Handlers
  const handleStartInstantMeeting = () => {
    const roomCode = `ALT-${Math.floor(100 + Math.random() * 900)}`;
    
    // Save hosted room code in localStorage so host status persists on reload
    try {
      const hosted = JSON.parse(localStorage.getItem('voynx_hosted_rooms') || '[]');
      if (!hosted.includes(roomCode)) {
        hosted.push(roomCode);
        localStorage.setItem('voynx_hosted_rooms', JSON.stringify(hosted));
      }
    } catch {
      // fallback
    }

    const instantMeeting: Meeting = {
      id: `instant-${Date.now()}`,
      title: 'Instant Meeting',
      time: 'Now',
      duration: 'Ongoing',
      description: 'altitude Instant Video Call',
      code: roomCode,
      status: 'live',
      participants: [
        {
          name: userDisplayName || 'Alex (You)',
          avatar:
            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150',
          role: 'Host',
        },
      ],
    };
    
    // Update URL query string with host=true for room creator
    window.history.pushState({}, '', `?room=${roomCode}&host=true`);
    setPendingMeetingToJoin(instantMeeting);
    // Send notification to altitude Mail
    notifyMeetingStarted('Instant Meeting', roomCode).catch(() => {});
  };

  const handleJoinWithCode = (code: string) => {
    const cleanCode = code.trim().toUpperCase();
    const found = meetings.find(
      (m) => m.code.toLowerCase() === cleanCode.toLowerCase()
    );

    // Determine host status for this user
    let isCreator = false;
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const hostParam = urlParams.get('host') === 'true';
      const hosted = JSON.parse(localStorage.getItem('voynx_hosted_rooms') || '[]');
      isCreator = hostParam || hosted.includes(cleanCode);
    } catch {
      // fallback
    }

    if (found) {
      setPendingMeetingToJoin({
        ...found,
        participants: [
          {
            name: userDisplayName || 'User',
            avatar:
              'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150',
            role: isCreator ? 'Host' : 'Participant',
          },
        ],
      });
    } else {
      const genericMeeting: Meeting = {
        id: `code-${Date.now()}`,
        title: `Room ${cleanCode}`,
        time: 'Now',
        duration: 'Ongoing',
        description: `Live video call session in room ${cleanCode}`,
        code: cleanCode,
        status: 'live',
        participants: [
          {
            name: userDisplayName || 'User',
            avatar:
              'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150',
            role: isCreator ? 'Host' : 'Participant',
          },
        ],
      };
      setPendingMeetingToJoin(genericMeeting);
    }
  };

  const handleScheduleMeeting = (newMeeting: Meeting) => {
    setMeetings((prev) => [newMeeting, ...prev]);
    upsertMeeting(newMeeting).catch((err) =>
      console.warn('Failed to save meeting to Supabase.', err)
    );
  };

  // Persist AI memory changes (action-item toggles, new AI summaries) to Supabase
  const handleUpdateMemoryItems = (items: AIMemoryItem[]) => {
    const changed = items.filter((item) => {
      const before = aiMemoryItems.find((p) => p.id === item.id);
      return JSON.stringify(before) !== JSON.stringify(item);
    });
    if (changed.length > 0) {
      upsertAIMemoryItems(changed).catch((err) =>
        console.warn('Failed to save AI memory to Supabase.', err)
      );
    }
    setAiMemoryItems(items);
  };

  // Load persisted data from Supabase when signed in. No fallback: if the DB
  // has nothing, the app shows nothing.
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      try {
        const [loadedMeetings, loadedMemory, loadedRecordings] = await Promise.all([
          fetchMeetings(),
          fetchAIMemory(),
          fetchRecordings(),
        ]);
        if (cancelled) return;
        setMeetings(loadedMeetings);
        setAiMemoryItems(loadedMemory);
        setRecordings(loadedRecordings);
      } catch (err) {
        console.error('Failed to load data from Supabase.', err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleLeaveMeeting = () => {
    const meetingTitle = activeMeeting?.title || 'Meeting';
    const roomCode = activeMeeting?.code || '';
    setActiveMeeting(null);
    setPendingMeetingToJoin(null);
    // Reset URL
    window.history.pushState({}, '', window.location.pathname);
    // Send notification to altitude Mail
    notifyMeetingEnded(meetingTitle, 'Ongoing').catch(() => {});
  };

  // Check URL query parameters, hash, or pathname e.g. ?room=DS-902 or #room=DS-902 or /room/DS-902
  useEffect(() => {
    if (!user) return;
    const urlParams = new URLSearchParams(window.location.search);
    const roomParam = urlParams.get('room') || urlParams.get('join') || urlParams.get('code');

    const hash = window.location.hash;
    let hashRoom = '';
    if (hash.includes('room=')) {
      hashRoom = hash.split('room=')[1]?.split('&')[0] || '';
    } else if (hash.startsWith('#/')) {
      hashRoom = hash.replace('#/', '').split('/')[0];
    }

    let pathRoom = '';
    const pathSegments = window.location.pathname.split('/').filter(Boolean);
    if (pathSegments.length > 0) {
      if (pathSegments[0] === 'room' && pathSegments[1]) {
        pathRoom = pathSegments[1];
      } else if (pathSegments[0] !== 'api' && pathSegments[0].length >= 3) {
        pathRoom = pathSegments[0];
      }
    }

    const roomToJoin = roomParam || hashRoom || pathRoom;
    if (roomToJoin) {
      handleJoinWithCode(decodeURIComponent(roomToJoin));
    }
  }, [user]);

  // While auth is still resolving, show a minimal loading state.
  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f7fb] flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border-4 border-[#00a8b5] border-t-transparent animate-spin"></div>
      </div>
    );
  }

  // Signed out: show the auth screen.
  if (!user) {
    return <AuthScreen />;
  }

  // A confirmation link was clicked: verify it against the server.
  if (confirmToken) {
    return (
      <ConfirmPage
        token={confirmToken}
        onDone={() => {
          window.location.href = window.location.origin;
        }}
      />
    );
  }

  // New accounts must confirm via their altitude mailbox before using the
  // workspace. Mail stays reachable so they can click the confirmation link.
  if (confirmed === false) {
    return (
      <ConfirmationGate
        email={user.email || ''}
        onOpenMailbox={() => setActiveTab('mail')}
        onSignOut={signOut}
        onResend={resendConfirmation}
        onRefresh={refreshConfirmation}
      />
    );
  }

  // If currently in a live meeting, render full screen MeetingRoom
  if (activeMeeting) {
    return (
      <MeetingRoom
        meeting={activeMeeting}
        initialUserName={userDisplayName}
        onLeaveMeeting={handleLeaveMeeting}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f3f7fb] flex text-slate-800 antialiased font-sans">
      {/* Sidebar Navigation */}
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Main Content Dashboard - Top padding adjusted for mobile top bar */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 pt-20 lg:pt-8 overflow-y-auto min-h-screen">
        {activeTab === 'home' && (
          <div className="flex flex-col lg:flex-row gap-6 items-start max-w-[1400px] mx-auto">
            {/* Center Main Area */}
            <div className="flex-1 space-y-8 w-full">
              {/* Header greeting & quick actions */}
              <Header
                userName={user.email?.split('@')[0] || 'there'}
                userEmail={user.email}
                onSignOut={signOut}
                onStartInstantMeeting={handleStartInstantMeeting}
                onJoinWithCode={handleJoinWithCode}
              />

              {/* Premium Features Grid */}
              <PremiumFeaturesGrid
                features={PREMIUM_FEATURES}
                onSelectFeature={(feature) => setSelectedFeature(feature)}
              />
            </div>

            {/* Right Column: Upcoming Schedule */}
            <UpcomingSchedule
              meetings={meetings}
              onJoinMeeting={(meeting) => {
                window.history.pushState({}, '', `?room=${meeting.code}`);
                setPendingMeetingToJoin(meeting);
              }}
              onOpenScheduleModal={() => setIsScheduleOpen(true)}
            />
          </div>
        )}

        {/* Join Tab */}
        {activeTab === 'join' && (
          <div className="max-w-2xl mx-auto space-y-6 pt-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3">
              <Video className="w-7 h-7 sm:w-8 sm:h-8 text-[#00a8b5]" />
              Join an altitude Meeting
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              Enter a meeting code or invitation link to connect instantly.
            </p>

            <div className="neo-card p-5 sm:p-8 space-y-6">
              <div className="neo-pressed p-3.5 sm:p-4 rounded-2xl flex items-center gap-3">
                <Keyboard className="w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value)}
                  placeholder="Enter Meeting Code (e.g. DS-902)"
                  className="bg-transparent text-slate-800 text-sm sm:text-base font-medium outline-none w-full placeholder-slate-400"
                />
              </div>

              <button
                onClick={() => {
                  if (joinCodeInput.trim()) {
                    handleJoinWithCode(joinCodeInput.trim());
                  }
                }}
                disabled={!joinCodeInput.trim()}
                className="w-full py-3.5 sm:py-4 rounded-2xl neo-raised-hover font-bold text-sm sm:text-base text-[#00a8b5] cursor-pointer disabled:opacity-50 transition-all"
              >
                Join Meeting Now
              </button>
            </div>
          </div>
        )}

        {/* Schedule Tab */}
        {activeTab === 'schedule' && (
          <div className="max-w-4xl mx-auto space-y-6 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3">
                  <Calendar className="w-7 h-7 sm:w-8 sm:h-8 text-[#00a8b5]" />
                  Schedule & Calendar
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
                  Manage upcoming altitude syncs and team presentations.
                </p>
              </div>

              <button
                onClick={() => setIsScheduleOpen(true)}
                className="neo-raised-hover px-5 py-3 rounded-2xl font-bold text-xs sm:text-sm text-[#00a8b5] flex items-center gap-2 cursor-pointer self-start sm:self-auto"
              >
                <span>+ Schedule New</span>
              </button>
            </div>

            <UpcomingSchedule
              meetings={meetings}
              onJoinMeeting={(meeting) => {
                window.history.pushState({}, '', `?room=${meeting.code}`);
                setPendingMeetingToJoin(meeting);
              }}
              onOpenScheduleModal={() => setIsScheduleOpen(true)}
            />
          </div>
        )}

        {/* AI Memory Vault Tab */}
        {activeTab === 'ai-memory' && (
          <AIMemoryView
            memoryItems={aiMemoryItems}
            onUpdateMemoryItems={handleUpdateMemoryItems}
          />
        )}

        {/* Recordings Tab */}
        {activeTab === 'recordings' && (
          <RecordingsView recordings={recordings} />
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && <SettingsModal />}
      </main>

      {/* Schedule Meeting Modal */}
      <ScheduleModal
        isOpen={isScheduleOpen}
        onClose={() => setIsScheduleOpen(false)}
        onSchedule={handleScheduleMeeting}
      />

      {/* Feature Detail Modal */}
      <FeatureDetailModal
        feature={selectedFeature}
        onClose={() => setSelectedFeature(null)}
        onLaunchMeeting={handleStartInstantMeeting}
      />

      {/* Pre-Join Display Name Prompt Modal */}
      <JoinNameModal
        isOpen={pendingMeetingToJoin !== null}
        meeting={pendingMeetingToJoin}
        onClose={() => setPendingMeetingToJoin(null)}
        onConfirmJoin={(meeting, name) => {
          setUserDisplayName(name);
          setActiveMeeting(meeting);
          setPendingMeetingToJoin(null);
        }}
      />
    </div>
  );
}
