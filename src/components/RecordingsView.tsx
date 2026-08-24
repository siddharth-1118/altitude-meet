import React, { useState } from 'react';
import { Recording } from '../types';
import { Film, Play, Clock, Eye, Download, Share2, Sparkles, Check } from 'lucide-react';

interface RecordingsViewProps {
  recordings: Recording[];
}

export const RecordingsView: React.FC<RecordingsViewProps> = ({ recordings }) => {
  const [activeRecording, setActiveRecording] = useState<Recording | null>(
    recordings[0] || null
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3">
          <Film className="w-8 h-8 text-[#00a8b5]" />
          Meeting Recordings
        </h1>
        <p className="text-sm text-slate-500 mt-1 font-medium">
          Cloud video recordings with AI highlight chapters and indexed speech search.
        </p>
      </div>

      {activeRecording && (
        <div className="neo-card p-6 space-y-5">
          {/* Video Player Display */}
          <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-video flex items-center justify-center group shadow-xl">
            <img
              src={activeRecording.thumbnailUrl}
              alt={activeRecording.title}
              className={`w-full h-full object-cover transition-opacity duration-300 ${
                isPlaying ? 'opacity-30' : 'opacity-80'
              }`}
            />

            {!isPlaying ? (
              <button
                onClick={() => setIsPlaying(true)}
                className="w-16 h-16 rounded-full neo-raised flex items-center justify-center text-[#00a8b5] hover:scale-110 cursor-pointer transition-transform shadow-2xl z-10"
              >
                <Play className="w-8 h-8 text-[#00a8b5] ml-1" />
              </button>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-white p-6 space-y-4 bg-slate-900/80 backdrop-blur-xs">
                <div className="w-12 h-12 rounded-full border-4 border-[#00a8b5] border-t-transparent animate-spin"></div>
                <p className="font-bold text-base tracking-tight">
                  Streaming {activeRecording.title}...
                </p>
                <button
                  onClick={() => setIsPlaying(false)}
                  className="px-4 py-2 rounded-xl neo-pressed text-xs font-bold text-white hover:text-cyan-300 cursor-pointer"
                >
                  Pause Playback
                </button>
              </div>
            )}

            {/* Video Overlay Top Badge */}
            <div className="absolute top-4 left-4 bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-xl text-xs font-bold text-white flex items-center gap-2 border border-white/10">
              <span className="w-2 h-2 rounded-full bg-[#00a8b5]"></span>
              <span>HD 1080p Cloud Recording</span>
            </div>
          </div>

          {/* Details Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/60 pb-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-800 tracking-tight">
                {activeRecording.title}
              </h2>
              <div className="flex items-center gap-4 text-xs font-semibold text-slate-500 mt-1">
                <span>{activeRecording.date}</span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#00a8b5]" />
                  {activeRecording.duration}
                </span>
                <span>•</span>
                <span>{activeRecording.size}</span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5 text-[#00a8b5]" />
                  {activeRecording.views} views
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleCopyLink}
                className="neo-raised-hover px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:text-[#00a8b5] flex items-center gap-2 cursor-pointer"
              >
                {copiedLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
                <span>{copiedLink ? 'Link Copied' : 'Share'}</span>
              </button>

              <button
                onClick={() => alert(`Downloading ${activeRecording.title}...`)}
                className="neo-raised-hover px-4 py-2.5 rounded-xl text-xs font-bold text-[#00a8b5] flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#00a8b5]" />
                <span>Download MP4</span>
              </button>
            </div>
          </div>

          {/* AI Chapters Highlight Timeline */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#00a8b5]" />
              AI Chapter Highlights
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {activeRecording.highlights.map((h, idx) => (
                <div
                  key={idx}
                  onClick={() => setIsPlaying(true)}
                  className="p-3.5 rounded-xl neo-pressed hover:neo-pressed-cyan cursor-pointer transition-all space-y-1"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-[#00a8b5]">
                    <span>{h.timestamp}</span>
                    <span className="text-[10px] text-slate-400">{h.speaker}</span>
                  </div>
                  <p className="text-xs font-medium text-slate-800 line-clamp-1">
                    {h.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Recording List */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-800 tracking-tight">
          All Saved Meetings
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recordings.map((rec) => (
            <div
              key={rec.id}
              onClick={() => {
                setActiveRecording(rec);
                setIsPlaying(false);
              }}
              className={`p-4 rounded-2xl neo-raised-hover cursor-pointer flex items-center gap-4 transition-all ${
                activeRecording?.id === rec.id ? 'neo-pressed-cyan' : ''
              }`}
            >
              <div className="w-24 h-16 rounded-xl overflow-hidden relative flex-shrink-0 bg-slate-900">
                <img
                  src={rec.thumbnailUrl}
                  alt={rec.title}
                  className="w-full h-full object-cover opacity-80"
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Play className="w-5 h-5 text-white" />
                </div>
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <h4 className="font-bold text-sm text-slate-800 truncate">
                  {rec.title}
                </h4>
                <p className="text-xs text-slate-500 font-medium">
                  {rec.date} • {rec.duration}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
