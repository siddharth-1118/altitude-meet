import React from 'react';
import { FeatureCard } from '../types';
import { Sparkles, Monitor, ClosedCaption, Mic, Users, Wifi, ArrowUpRight } from 'lucide-react';

interface PremiumFeaturesGridProps {
  features: FeatureCard[];
  onSelectFeature: (feature: FeatureCard) => void;
}

const iconMap: Record<string, React.ReactNode> = {
  brain: <Sparkles className="w-6 h-6" />,
  screen: <Monitor className="w-6 h-6" />,
  cc: <ClosedCaption className="w-6 h-6" />,
  mic: <Mic className="w-6 h-6" />,
  users: <Users className="w-6 h-6" />,
  wifi: <Wifi className="w-6 h-6" />,
};

const gradientMap: Record<string, string> = {
  brain: 'from-cyan-50 to-teal-50',
  screen: 'from-blue-50 to-indigo-50',
  cc: 'from-emerald-50 to-green-50',
  mic: 'from-violet-50 to-purple-50',
  users: 'from-orange-50 to-amber-50',
  wifi: 'from-rose-50 to-pink-50',
};

const badgeColorMap: Record<string, string> = {
  Pro: 'bg-cyan-100 text-cyan-700',
  '4K': 'bg-blue-100 text-blue-700',
  Realtime: 'bg-emerald-100 text-emerald-700',
  Unlimited: 'bg-violet-100 text-violet-700',
  Interactive: 'bg-orange-100 text-orange-700',
  Smart: 'bg-rose-100 text-rose-700',
};

export const PremiumFeaturesGrid: React.FC<PremiumFeaturesGridProps> = ({
  features,
  onSelectFeature,
}) => {
  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-800 tracking-tight">
          Premium Features
        </h2>
        <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-[#00a8b5]/10 text-[#00a8b5] tracking-wide uppercase">
          AI Powered
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {features.map((feature) => {
          const gradient = gradientMap[feature.icon] || 'from-slate-50 to-gray-50';
          const badgeColor = badgeColorMap[feature.badge || ''] || 'bg-slate-100 text-slate-600';

          return (
            <div
              key={feature.id}
              onClick={() => onSelectFeature(feature)}
              className="group bg-white rounded-2xl p-5 cursor-pointer flex flex-col justify-between min-h-[160px] border border-slate-200/80 hover:-translate-y-1 hover:shadow-lg hover:border-[#00a8b5]/50 active:translate-y-0 active:shadow-md transition-all duration-300 relative overflow-hidden"
            >
              {/* Top gradient accent */}
              <div
                className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${gradient}`}
              />

              {/* Top row: Icon + Badge */}
              <div className="flex items-start justify-between">
                <div
                  className={`w-12 h-12 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center text-[#00a8b5] shadow-xs`}
                >
                  {iconMap[feature.icon] || <Sparkles className="w-6 h-6" />}
                </div>
                {feature.badge && (
                  <span
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${badgeColor} tracking-wide`}
                  >
                    {feature.badge}
                  </span>
                )}
              </div>

              {/* Content */}
              <div className="mt-4 space-y-1.5">
                <h3 className="font-bold text-sm text-slate-800 tracking-tight flex items-center gap-1.5">
                  {feature.title}
                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 opacity-0 group-hover:opacity-100 group-hover:text-[#00a8b5] transition-all duration-300" />
                </h3>
                <p className="text-[11px] text-slate-500 font-medium leading-relaxed line-clamp-2">
                  {feature.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
