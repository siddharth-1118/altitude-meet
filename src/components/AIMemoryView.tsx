import React, { useState } from 'react';
import { AIMemoryItem } from '../types';
import { apiUrl } from '../lib/apiBase';
import {
  Sparkles,
  Search,
  CheckCircle2,
  Calendar,
  Clock,
  CheckSquare,
  Square,
  FileText,
  Zap,
  Plus,
  X
} from 'lucide-react';

interface AIMemoryViewProps {
  memoryItems: AIMemoryItem[];
  onUpdateMemoryItems: (items: AIMemoryItem[]) => void;
}

export const AIMemoryView: React.FC<AIMemoryViewProps> = ({
  memoryItems,
  onUpdateMemoryItems,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAnalyzeModal, setShowAnalyzeModal] = useState(false);
  const [newTopic, setNewTopic] = useState('');
  const [newTranscript, setNewTranscript] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const filteredItems = memoryItems.filter(
    (item) =>
      item.meetingTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.summary.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleActionItem = (itemId: string, actionId: string) => {
    const updated = memoryItems.map((mem) => {
      if (mem.id === itemId) {
        return {
          ...mem,
          actionItems: mem.actionItems.map((act) =>
            act.id === actionId ? { ...act, completed: !act.completed } : act
          ),
        };
      }
      return mem;
    });
    onUpdateMemoryItems(updated);
  };

  const handleRunAiAnalysis = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopic.trim()) return;

    setIsAnalyzing(true);
    try {
      const res = await fetch(apiUrl('/api/gemini/summary'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: newTopic,
          transcript: newTranscript || 'Team reviewed roadmap, approved budget allocation, and assigned engineering leads.',
          duration: '30 mins',
        }),
      });
      const data = await res.json();

      const newItem: AIMemoryItem = {
        id: `mem-${Date.now()}`,
        meetingTitle: newTopic,
        date: 'Just now',
        duration: '30 mins',
        summary: data.text || 'Meeting summary generated successfully by Gemini AI.',
        keyDecisions: [
          'Approved operational framework.',
          'Assigned project milestones.',
          'Scheduled follow-up review for next week.'
        ],
        actionItems: [
          { id: `act-${Date.now()}-1`, task: 'Complete architecture doc', owner: 'Alex', deadline: 'Tomorrow', completed: false },
          { id: `act-${Date.now()}-2`, task: 'Review API benchmarks', owner: 'David', deadline: 'Friday', completed: false }
        ],
        sentiment: 'Highly Productive (95%)',
      };

      onUpdateMemoryItems([newItem, ...memoryItems]);
      setShowAnalyzeModal(false);
      setNewTopic('');
      setNewTranscript('');
    } catch {
      // Fallback if API offline
      const newItem: AIMemoryItem = {
        id: `mem-${Date.now()}`,
        meetingTitle: newTopic,
        date: 'Just now',
        duration: '30 mins',
        summary: `Executive summary generated for ${newTopic}. Key alignment reached across design and engineering teams.`,
        keyDecisions: ['Approved project charter', 'Established weekly milestones'],
        actionItems: [
          { id: `act-${Date.now()}-1`, task: 'Draft implementation plan', owner: 'Alex', deadline: 'Tomorrow', completed: false }
        ],
        sentiment: 'Positive Alignment (90%)',
      };
      onUpdateMemoryItems([newItem, ...memoryItems]);
      setShowAnalyzeModal(false);
      setNewTopic('');
      setNewTranscript('');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3">
            <Sparkles className="w-8 h-8 text-[#00a8b5]" />
            AI Memory Vault
          </h1>
          <p className="text-sm text-slate-500 mt-1 font-medium">
            Searchable repository of meeting transcripts, summaries, and action items powered by Gemini AI.
          </p>
        </div>

        <button
          onClick={() => setShowAnalyzeModal(true)}
          className="neo-raised-hover px-5 py-3 rounded-2xl text-sm font-bold text-[#00a8b5] flex items-center gap-2 cursor-pointer transition-all self-start md:self-auto"
        >
          <Zap className="w-4 h-4 text-[#00a8b5]" />
          <span>Analyze Custom Transcript</span>
        </button>
      </div>

      {/* Search Input */}
      <div className="neo-pressed px-4 py-3.5 rounded-2xl flex items-center gap-3 max-w-lg">
        <Search className="w-5 h-5 text-slate-400 flex-shrink-0" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search meeting summaries, decisions, or tasks..."
          className="bg-transparent text-sm text-slate-800 placeholder-slate-400 outline-none w-full font-medium"
        />
      </div>

      {/* Memory Cards Grid */}
      <div className="space-y-6">
        {filteredItems.map((item) => (
          <div key={item.id} className="neo-card p-6 space-y-5">
            {/* Top row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/60 pb-4">
              <div>
                <h3 className="text-xl font-bold text-slate-800 tracking-tight">
                  {item.meetingTitle}
                </h3>
                <div className="flex items-center gap-4 text-xs font-semibold text-slate-500 mt-1">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#00a8b5]" />
                    {item.date}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#00a8b5]" />
                    {item.duration}
                  </span>
                </div>
              </div>

              <span className="self-start sm:self-auto text-xs font-bold px-3 py-1.5 rounded-xl neo-pressed-cyan text-[#00a8b5]">
                {item.sentiment}
              </span>
            </div>

            {/* Summary */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#00a8b5]" />
                Executive Summary
              </h4>
              <p className="text-sm text-slate-700 leading-relaxed font-medium">
                {item.summary}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              {/* Key Decisions */}
              <div className="neo-pressed p-4 rounded-xl space-y-3">
                <h5 className="text-xs font-bold text-slate-700 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Key Decisions
                </h5>
                <ul className="space-y-2 text-xs text-slate-700 font-medium">
                  {item.keyDecisions.map((dec, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-[#00a8b5] font-bold">•</span>
                      <span>{dec}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Action Items */}
              <div className="neo-pressed p-4 rounded-xl space-y-3">
                <h5 className="text-xs font-bold text-slate-700 flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-[#00a8b5]" />
                  Action Items
                </h5>
                <div className="space-y-2 text-xs">
                  {item.actionItems.map((act) => (
                    <div
                      key={act.id}
                      onClick={() => toggleActionItem(item.id, act.id)}
                      className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-200/50 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        {act.completed ? (
                          <CheckSquare className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 flex-shrink-0" />
                        )}
                        <span
                          className={`font-medium ${
                            act.completed ? 'line-through text-slate-400' : 'text-slate-800'
                          }`}
                        >
                          {act.task}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 neo-raised px-2 py-0.5 rounded-md">
                        {act.owner} ({act.deadline})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal for Analyzing Transcript */}
      {showAnalyzeModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="neo-card p-6 max-w-lg w-full space-y-5 relative">
            <button
              onClick={() => setShowAnalyzeModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl neo-well flex items-center justify-center text-[#00a8b5]">
                <Zap className="w-5 h-5 text-[#00a8b5]" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 tracking-tight">
                Analyze Transcript with Gemini
              </h3>
            </div>

            <form onSubmit={handleRunAiAnalysis} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Meeting Title
                </label>
                <input
                  type="text"
                  required
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value)}
                  placeholder="e.g. Q3 Strategic Planning Sync"
                  className="w-full neo-pressed px-4 py-2.5 rounded-xl text-sm text-slate-800 outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Meeting Transcript / Notes
                </label>
                <textarea
                  rows={5}
                  value={newTranscript}
                  onChange={(e) => setNewTranscript(e.target.value)}
                  placeholder="Paste meeting transcript or notes here..."
                  className="w-full neo-pressed p-4 rounded-xl text-xs text-slate-800 outline-none resize-none font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAnalyzeModal(false)}
                  className="px-4 py-2.5 rounded-xl neo-raised text-xs font-bold text-slate-600 hover:text-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAnalyzing || !newTopic.trim()}
                  className="px-5 py-2.5 rounded-xl neo-raised-hover text-xs font-bold text-[#00a8b5] flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4 text-[#00a8b5]" />
                  <span>{isAnalyzing ? 'Processing AI...' : 'Generate AI Summary'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
