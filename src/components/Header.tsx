import React, { useState } from 'react';
import { Video, Keyboard, ArrowRight, LogOut, Zap } from 'lucide-react';

interface HeaderProps {
  onStartInstantMeeting: () => void;
  onJoinWithCode: (code: string) => void;
  userName?: string;
  userEmail?: string;
  onSignOut?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onStartInstantMeeting,
  onJoinWithCode,
  userName = 'there',
  userEmail,
  onSignOut,
}) => {
  const [code, setCode] = useState('');

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim()) {
      onJoinWithCode(code.trim());
      setCode('');
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <header className="space-y-6 pt-2 pb-4">
      {/* Greeting Title */}
      <div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          {getGreeting()}, <span className="bg-gradient-to-r from-[#00a8b5] to-[#006b75] bg-clip-text text-transparent">{userName}</span>.
        </h1>
        <p className="text-sm text-slate-500 font-medium mt-1.5">
          Connect, collaborate, and query meeting memory with altitude AI.
        </p>
      </div>

      {/* Action Bar: Start Instant Meeting & Join with Code */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl">
        {/* Start Instant Meeting Button */}
        <button
          onClick={onStartInstantMeeting}
          className="flex items-center gap-3.5 p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#00a8b5] to-[#008ba0] text-white cursor-pointer border-0 shadow-md shadow-cyan-500/20 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-cyan-500/30 active:translate-y-0 active:shadow-md transition-all duration-200 w-full text-left"
        >
          <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center flex-shrink-0">
            <Video className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-bold text-sm block">
              Start Instant Meeting
            </span>
            <span className="text-[11px] opacity-80 font-medium">
              Launch a live video call in seconds
            </span>
          </div>
          <Zap className="w-5 h-5 ml-auto opacity-70" />
        </button>

        {/* Join with Code Form */}
        <form
          onSubmit={handleJoinSubmit}
          className="flex items-center gap-2.5 bg-white rounded-2xl p-1.5 pl-4 border border-slate-200/80 focus-within:border-[#00a8b5] focus-within:ring-2 focus-within:ring-[#00a8b5]/10 transition-all duration-200"
        >
          <Keyboard className="w-5 h-5 text-slate-400 flex-shrink-0" />
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Enter meeting code..."
            className="bg-transparent border-0 outline-hidden text-sm font-medium text-slate-800 w-full py-2 placeholder-slate-400"
          />
          <button
            type="submit"
            disabled={!code.trim()}
            className={`py-3 px-5 rounded-xl font-bold text-xs flex items-center gap-1.5 flex-shrink-0 transition-all duration-200 border-0 ${
              code.trim()
                ? 'bg-[#00a8b5] hover:bg-[#008ba0] text-white cursor-pointer'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
            }`}
          >
            <span>Join</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </header>
  );
};
