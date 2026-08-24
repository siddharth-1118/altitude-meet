import React from 'react';
import { FeatureCard } from '../types';
import { Sparkles, Monitor, ClosedCaption, Mic, Users, Wifi, X, Check } from 'lucide-react';

interface FeatureDetailModalProps {
  feature: FeatureCard | null;
  onClose: () => void;
  onLaunchMeeting: () => void;
}

export const FeatureDetailModal: React.FC<FeatureDetailModalProps> = ({
  feature,
  onClose,
  onLaunchMeeting,
}) => {
  if (!feature) return null;

  const getIcon = (iconType: string) => {
    switch (iconType) {
      case 'brain':
        return <Sparkles className="w-8 h-8 text-[#00a8b5]" />;
      case 'screen':
        return <Monitor className="w-8 h-8 text-[#00a8b5]" />;
      case 'cc':
        return <ClosedCaption className="w-8 h-8 text-[#00a8b5]" />;
      case 'mic':
        return <Mic className="w-8 h-8 text-[#00a8b5]" />;
      case 'users':
        return <Users className="w-8 h-8 text-[#00a8b5]" />;
      case 'wifi':
        return <Wifi className="w-8 h-8 text-[#00a8b5]" />;
      default:
        return <Sparkles className="w-8 h-8 text-[#00a8b5]" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="neo-card p-6 max-w-lg w-full space-y-6 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Feature Header */}
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full neo-well flex items-center justify-center text-[#00a8b5]">
            {getIcon(feature.icon)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-2xl font-bold text-slate-800 tracking-tight">
                {feature.title}
              </h3>
              {feature.badge && (
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full neo-pressed-cyan text-[#00a8b5]">
                  {feature.badge}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 font-medium mt-1">
              altitude Premium Suite
            </p>
          </div>
        </div>

        {/* Feature Explanation & Demos */}
        <div className="neo-pressed p-4 rounded-xl space-y-3">
          <p className="text-sm text-slate-700 leading-relaxed font-medium">
            {feature.description}
          </p>

          <div className="pt-2 border-t border-slate-300/40 space-y-2 text-xs font-semibold text-slate-700">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-[#00a8b5]" />
              <span>Zero setup required — enabled directly during live calls.</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-[#00a8b5]" />
              <span>Full cross-platform support with low latency.</span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl neo-raised text-xs font-bold text-slate-600 hover:text-slate-800 cursor-pointer"
          >
            Close
          </button>
          <button
            onClick={() => {
              onClose();
              onLaunchMeeting();
            }}
            className="px-5 py-2.5 rounded-xl neo-raised-hover text-xs font-bold text-[#00a8b5] flex items-center gap-2 cursor-pointer"
          >
            <span>Try in Live Call</span>
          </button>
        </div>
      </div>
    </div>
  );
};
