import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from '@/src/lib/auth';
import { AuthScreen } from '@/src/components/AuthScreen';
import App from '@/src/App';
import '@/src/index.css';

// Standalone altitude Meet app — served by the meet server (e.g. :3000).
function MeetShell() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f7fb] flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-[#00a8b5] animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <AuthScreen
        title="altitude Meet"
        subtitle="Sign in to access video meetings, AI memory, and recordings."
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f3f7fb] text-slate-800 antialiased font-sans">
      <App />
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <MeetShell />
    </AuthProvider>
  </StrictMode>
);
