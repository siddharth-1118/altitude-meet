import React from 'react';
import { Meeting } from '../types';
import { Plus, Calendar, ArrowRight } from 'lucide-react';

interface UpcomingScheduleProps {
  meetings: Meeting[];
  onJoinMeeting: (meeting: Meeting) => void;
  onOpenScheduleModal: () => void;
}

export const UpcomingSchedule: React.FC<UpcomingScheduleProps> = ({
  meetings,
  onJoinMeeting,
  onOpenScheduleModal,
}) => {
  return (
    <div className="w-full lg:w-80 flex-shrink-0 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-800 tracking-tight">
          Upcoming
        </h2>
        <button
          onClick={onOpenScheduleModal}
          title="Schedule new meeting"
          className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center cursor-pointer text-slate-500 hover:border-[#00a8b5] hover:text-[#00a8b5] transition-all duration-200 shadow-xs"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Meeting Cards */}
      <div className="flex flex-col gap-3">
        {meetings.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-slate-200/80 shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-teal-50 flex items-center justify-center mx-auto mb-3">
              <Calendar className="w-5 h-5 text-[#00a8b5]" />
            </div>
            <p className="text-xs font-bold text-slate-700 mb-1">
              No upcoming meetings
            </p>
            <p className="text-[11px] text-slate-400 font-medium">
              Schedule one to get started
            </p>
          </div>
        ) : (
          meetings.map((m) => (
            <div
              key={m.id}
              onClick={() => onJoinMeeting(m)}
              className={`bg-white rounded-2xl p-4 border border-slate-200/80 transition-all duration-200 cursor-pointer hover:shadow-md hover:border-slate-300 relative ${
                m.hasCyanBorder ? 'border-l-[3px] border-l-[#00a8b5]' : 'border-l-[3px] border-l-transparent'
              }`}
            >
              {/* Time + Status */}
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-[#00a8b5] tracking-wide">
                  {m.time}
                </span>
                {m.status === 'live' && (
                  <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-ping" />
                    LIVE
                  </span>
                )}
                {m.status === 'upcoming' && (
                  <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-100">
                    UPCOMING
                  </span>
                )}
              </div>

              {/* Title */}
              <h3 className="text-xs font-bold text-slate-800 mb-1">
                {m.title}
              </h3>
              <p className="text-[11px] text-slate-500 font-medium leading-normal line-clamp-1">
                {m.description}
              </p>

              {/* Bottom: Avatars + Join */}
              <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100">
                <div className="flex items-center">
                  {m.participants.slice(0, 3).map((p, idx) => (
                    <div
                      key={idx}
                      className="w-[26px] h-[26px] rounded-full border-2 border-white -ml-2 first:ml-0 overflow-hidden bg-slate-100 flex items-center justify-center relative"
                      style={{ zIndex: 10 - idx }}
                    >
                      {p.avatar ? (
                        <img src={p.avatar} alt={p.name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-[9px] font-bold text-slate-600">
                          {p.name?.charAt(0)}
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onJoinMeeting(m);
                  }}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-bold text-[#00a8b5] bg-teal-50 border border-teal-100 cursor-pointer transition-all duration-200 hover:bg-[#00a8b5] hover:text-white hover:border-[#00a8b5]"
                >
                  Join
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
