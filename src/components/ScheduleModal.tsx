import React, { useState } from 'react';
import { Meeting } from '../types';
import { Calendar, Clock, Users, FileText, X, Check } from 'lucide-react';

interface ScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSchedule: (meeting: Meeting) => void;
}

export const ScheduleModal: React.FC<ScheduleModalProps> = ({
  isOpen,
  onClose,
  onSchedule,
}) => {
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('2:00 PM - 3:00 PM');
  const [description, setDescription] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const newMeeting: Meeting = {
      id: `meet-${Date.now()}`,
      title: title.trim(),
      time,
      duration: '60 min',
      description: description.trim() || 'Scheduled altitude video meeting',
      code: `SYNC-${Math.floor(100 + Math.random() * 900)}`,
      hasCyanBorder: true,
      status: 'upcoming',
      participants: [
        {
          name: 'Alex (You)',
          avatar:
            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150',
          role: 'Organizer',
        },
      ],
    };

    onSchedule(newMeeting);
    setTitle('');
    setDescription('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="neo-card p-6 max-w-md w-full space-y-5 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl neo-well flex items-center justify-center text-[#00a8b5]">
            <Calendar className="w-5 h-5 text-[#00a8b5]" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-800 tracking-tight">
              Schedule Meeting
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              Create a new altitude video meeting
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Meeting Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Design Review Sync"
              className="w-full neo-pressed px-4 py-2.5 rounded-xl text-sm text-slate-800 outline-none font-medium"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Time Slot
            </label>
            <div className="neo-pressed px-4 py-2.5 rounded-xl flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-400 flex-shrink-0" />
              <input
                type="text"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="bg-transparent text-sm text-slate-800 outline-none w-full font-medium"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Description / Agenda
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief summary of meeting objectives..."
              className="w-full neo-pressed p-3 rounded-xl text-xs text-slate-800 outline-none resize-none font-medium"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl neo-raised text-xs font-bold text-slate-600 hover:text-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl neo-raised-hover text-xs font-bold text-[#00a8b5] flex items-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4 text-[#00a8b5]" />
              <span>Schedule</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
