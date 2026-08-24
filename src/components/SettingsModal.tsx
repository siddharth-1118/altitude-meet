import React, { useState } from 'react';
import { Camera, Mic, Wifi, Shield, Cpu, Sparkles, Check, Moon, Sun } from 'lucide-react';

export const SettingsModal: React.FC = () => {
  const [camera, setCamera] = useState('FaceTime HD Camera (Built-in)');
  const [microphone, setMicrophone] = useState('Default Studio Microphone');
  const [lowBandwidth, setLowBandwidth] = useState(false);
  const [aiModel, setAiModel] = useState('gemini-3.6-flash');
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          altitude Settings
        </h1>
        <p className="text-sm text-slate-500 mt-1 font-medium">
          Configure video/audio hardware, AI Memory behavior, and performance preferences.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Hardware Devices */}
        <div className="neo-card p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Camera className="w-5 h-5 text-[#00a8b5]" />
            Audio & Video Hardware
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Camera Input
              </label>
              <div className="neo-pressed px-4 py-3 rounded-xl flex items-center justify-between">
                <select
                  value={camera}
                  onChange={(e) => setCamera(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-slate-800 outline-none w-full cursor-pointer"
                >
                  <option value="FaceTime HD Camera (Built-in)">FaceTime HD Camera (Built-in)</option>
                  <option value="altitude 4K Cam">altitude 4K Cam</option>
                  <option value="Virtual Camera">Virtual Camera</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Microphone Input
              </label>
              <div className="neo-pressed px-4 py-3 rounded-xl flex items-center justify-between">
                <select
                  value={microphone}
                  onChange={(e) => setMicrophone(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-slate-800 outline-none w-full cursor-pointer"
                >
                  <option value="Default Studio Microphone">Default Studio Microphone</option>
                  <option value="AirPods Pro Mic">AirPods Pro Mic</option>
                  <option value="USB Condenser Mic">USB Condenser Mic</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Performance & Low Bandwidth */}
        <div className="neo-card p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Wifi className="w-5 h-5 text-[#00a8b5]" />
            Network & Performance
          </h2>

          <div className="flex items-center justify-between p-4 rounded-xl neo-pressed">
            <div>
              <h3 className="font-bold text-sm text-slate-800">
                Low-Bandwidth Mode
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 font-medium">
                Uses AI neural compression to save up to 75% data on weak mobile signals.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setLowBandwidth(!lowBandwidth)}
              className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
                lowBandwidth ? 'bg-[#00a8b5]' : 'bg-slate-300'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full bg-white shadow-md absolute top-0.5 transition-transform ${
                  lowBandwidth ? 'translate-x-6' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        </div>

        {/* AI Memory Engine */}
        <div className="neo-card p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#00a8b5]" />
            Gemini AI Intelligence Engine
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                AI Intelligence Model
              </label>
              <div className="neo-pressed px-4 py-3 rounded-xl">
                <select
                  value={aiModel}
                  onChange={(e) => setAiModel(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-slate-800 outline-none w-full cursor-pointer"
                >
                  <option value="gemini-3.6-flash">Gemini 3.6 Flash (Fastest & Ultra-Responsive)</option>
                  <option value="gemini-3.1-pro-preview">Gemini 3.1 Pro (Deep Logical Reasoning)</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col justify-end">
              <div className="p-3 rounded-xl neo-pressed-cyan text-xs text-[#00a8b5] font-semibold flex items-center gap-2">
                <Shield className="w-4 h-4 flex-shrink-0" />
                <span>All Gemini API calls are securely proxied via server side.</span>
              </div>
            </div>
          </div>
        </div>

        {/* Save Bar */}
        <div className="flex items-center justify-between pt-2">
          {savedSuccess && (
            <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
              <Check className="w-4 h-4" /> Preferences saved!
            </span>
          )}

          <button
            type="submit"
            className="ml-auto px-6 py-3 rounded-2xl neo-raised-hover text-sm font-bold text-[#00a8b5] flex items-center gap-2 cursor-pointer"
          >
            <Check className="w-4 h-4 text-[#00a8b5]" />
            <span>Save Settings</span>
          </button>
        </div>
      </form>
    </div>
  );
};
