import React, { useState, useEffect } from 'react';
import { Meeting } from '../types';
import { Video, User, X, ArrowRight, ShieldCheck } from 'lucide-react';

interface JoinNameModalProps {
  isOpen: boolean;
  meeting: Meeting | null;
  onClose: () => void;
  onConfirmJoin: (meeting: Meeting, displayName: string) => void;
}

export const JoinNameModal: React.FC<JoinNameModalProps> = ({
  isOpen,
  meeting,
  onClose,
  onConfirmJoin,
}) => {
  const [displayName, setDisplayName] = useState('');

  useEffect(() => {
    if (isOpen) {
      const saved = localStorage.getItem('voynx_user_name');
      if (saved && saved.trim()) {
        setDisplayName(saved.trim());
      } else {
        const randomNum = Math.floor(100 + Math.random() * 900);
        setDisplayName(`User_${randomNum}`);
      }
    }
  }, [isOpen]);

  if (!isOpen || !meeting) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = displayName.trim() || `User_${Math.floor(100 + Math.random() * 900)}`;
    localStorage.setItem('voynx_user_name', finalName);

    // Unlock browser WebAudio / WebRTC autoplay restrictions on user gesture
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        if (ctx.state === 'suspended') {
          ctx.resume();
        }
      }
    } catch {
      // ignore
    }

    onConfirmJoin(meeting, finalName);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="neo-card p-6 sm:p-8 max-w-md w-full space-y-6 relative border border-white/40 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 cursor-pointer p-1.5 rounded-full hover:bg-slate-200/50 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-100/80 text-[#00a8b5] text-xs font-bold">
            <Video className="w-3.5 h-3.5" />
            <span>Ready to Join Call</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Enter Display Name
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 font-medium">
            Set the display name that other participants will see in room{' '}
            <span className="font-bold text-slate-800 bg-slate-200/70 px-2 py-0.5 rounded-md">
              {meeting.code}
            </span>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-2">
              <User className="w-4 h-4 text-[#00a8b5]" />
              <span>Your Display Name</span>
            </label>
            <div className="neo-pressed p-3.5 rounded-2xl flex items-center gap-3">
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. 123, Alex, Sarah"
                autoFocus
                className="bg-transparent text-slate-900 text-sm sm:text-base font-semibold outline-none w-full placeholder-slate-400"
              />
            </div>
            <p className="text-[11px] text-slate-400 pl-1">
              This name will be broadcasted to all desktop and mobile participants in real time.
            </p>
          </div>

          <div className="p-3 rounded-2xl bg-slate-100/80 border border-slate-200 flex items-center gap-2.5 text-xs text-slate-600">
            <ShieldCheck className="w-4 h-4 text-[#00a8b5] shrink-0" />
            <span>Encrypted P2P connection via WebRTC & Socket.io.</span>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 rounded-2xl neo-raised font-bold text-xs sm:text-sm text-slate-600 hover:text-slate-900 cursor-pointer transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!displayName.trim()}
              className="flex-1 py-3 rounded-2xl neo-raised-hover font-bold text-xs sm:text-sm text-white bg-[#00a8b5] hover:bg-[#008f9a] cursor-pointer disabled:opacity-50 transition-all flex items-center justify-center gap-2 shadow-md"
            >
              <span>Join Call Now</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
