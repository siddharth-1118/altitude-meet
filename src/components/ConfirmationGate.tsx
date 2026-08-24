import React, { useState } from 'react';
import { MailCheck, RefreshCw, LogOut, Inbox } from 'lucide-react';

interface ConfirmationGateProps {
  email: string;
  onOpenMailbox: () => void;
  onSignOut: () => void;
  onResend: () => Promise<string | null>;
  onRefresh: () => Promise<void>;
}

export const ConfirmationGate: React.FC<ConfirmationGateProps> = ({
  email,
  onOpenMailbox,
  onSignOut,
  onResend,
  onRefresh,
}) => {
  const [resending, setResending] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const handleResend = async () => {
    setResending(true);
    setNote(null);
    const url = await onResend();
    setResending(false);
    if (url) {
      setNote('Confirmation link re-sent to your altitude Mail inbox.');
    } else {
      setNote('Could not re-send right now — try again in a moment.');
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f7fb] flex items-center justify-center p-4 font-sans antialiased">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl neo-well mx-auto flex items-center justify-center">
            <MailCheck className="w-7 h-7 text-[#00a8b5]" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Confirm your altitude account
          </h1>
          <p className="text-sm text-slate-500 font-medium">
            One more step before you can use the workspace.
          </p>
        </div>

        <div className="neo-card p-6 sm:p-8 space-y-5">
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl neo-pressed flex items-center justify-center shrink-0">
                <Inbox className="w-4 h-4 text-[#00a8b5]" />
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                We delivered a <span className="font-bold text-slate-800">"Confirm your altitude account"</span>{' '}
                message to <span className="font-semibold text-slate-800">{email}</span>'s altitude Mail inbox
                (sender: <span className="font-semibold">altitude Security</span>).
              </p>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl neo-pressed flex items-center justify-center shrink-0">
                <MailCheck className="w-4 h-4 text-[#00a8b5]" />
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Open the message and click <span className="font-bold text-slate-800">Confirm my altitude account</span>.
                Then come back here and you're in.
              </p>
            </div>
          </div>

          {note && (
            <div className="text-xs font-semibold text-[#00a8b5] bg-[#00a8b5]/5 border border-[#00a8b5]/20 rounded-xl px-3 py-2.5">
              {note}
            </div>
          )}

          <div className="space-y-2.5">
            <button
              onClick={onOpenMailbox}
              className="w-full py-3.5 rounded-2xl neo-raised-hover font-bold text-sm text-[#00a8b5] cursor-pointer transition-all flex items-center justify-center gap-2"
            >
              <Inbox className="w-4 h-4" />
              Open My Mailbox
            </button>
            <button
              onClick={handleResend}
              disabled={resending}
              className="w-full py-3 rounded-2xl text-sm font-bold text-slate-600 hover:text-slate-800 cursor-pointer disabled:opacity-50 transition-all flex items-center justify-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${resending ? 'animate-spin' : ''}`} />
              {resending ? 'Sending…' : 'Resend confirmation link'}
            </button>
            <button
              onClick={() => {
                onRefresh().then(() => undefined);
              }}
              className="w-full py-2 text-xs font-semibold text-slate-400 hover:text-slate-600 cursor-pointer transition-colors"
            >
              I've confirmed — refresh
            </button>
          </div>

          <div className="border-t border-slate-200 pt-4">
            <button
              onClick={onSignOut}
              className="w-full py-2 text-xs font-semibold text-slate-400 hover:text-slate-600 cursor-pointer transition-colors flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
