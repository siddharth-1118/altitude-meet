import React, { useState } from 'react';
import { NavTab } from '../types';
import {
  Home,
  Video,
  Calendar,
  Sparkles,
  Film,
  Mail,
  HardDrive,
  FileText,
  Settings,
  Menu,
  X,
  Zap,
  LogOut,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../lib/auth';

interface SidebarProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const { user, signOut } = useAuth();

  const navItems: { id: NavTab; label: string; icon: React.ReactNode; color: string }[] = [
    { id: 'home', label: 'Home', icon: <Home className="w-[18px] h-[18px]" />, color: '#00a8b5' },
    { id: 'join', label: 'Join', icon: <Video className="w-[18px] h-[18px]" />, color: '#3b82f6' },
    { id: 'schedule', label: 'Schedule', icon: <Calendar className="w-[18px] h-[18px]" />, color: '#8b5cf6' },
    { id: 'recordings', label: 'Recordings', icon: <Film className="w-[18px] h-[18px]" />, color: '#10b981' },
  ];

  // Cross-app links (open in new tab)
  const workspaceLinks = [
    { label: 'Mail', icon: <Mail className="w-[16px] h-[16px]" />, color: '#00a8b5', url: 'http://localhost:3001' },
    { label: 'Drive', icon: <HardDrive className="w-[16px] h-[16px]" />, color: '#4285f4', url: 'http://localhost:3002' },
    { label: 'Forms', icon: <FileText className="w-[16px] h-[16px]" />, color: '#8b5cf6', url: 'http://localhost:3003' },
  ];

  const handleTabClick = (tab: NavTab) => {
    setActiveTab(tab);
    setIsMobileOpen(false);
  };

  // ---- Desktop Sidebar ----
  const DesktopSidebar = () => (
    <aside
      style={{
        width: '240px',
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        position: 'sticky',
        top: 0,
        background: 'linear-gradient(180deg, #0c1a2a 0%, #0f2638 40%, #0d2030 100%)',
        padding: '24px 14px',
        userSelect: 'none',
        overflow: 'hidden',
      }}
    >
      {/* Decorative gradient orb */}
      <div
        style={{
          position: 'absolute',
          top: '-40px',
          left: '-40px',
          width: '160px',
          height: '160px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(0,168,181,0.15) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: '60px',
          right: '-30px',
          width: '120px',
          height: '120px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(0,168,181,0.08) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />

      {/* Logo */}
      <div
        style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '4px 10px', marginBottom: '36px', cursor: 'pointer', position: 'relative', zIndex: 1 }}
        onClick={() => handleTabClick('home')}
      >
        <div
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #00a8b5, #008894)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 12px rgba(0,168,181,0.3)',
          }}
        >
          <Zap className="w-5 h-5 text-white" />
        </div>
        <div>
          <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'white', letterSpacing: '-0.02em', lineHeight: 1 }}>
            altitude
          </div>
          <div style={{ fontSize: '0.6rem', fontWeight: 600, color: 'rgba(255,255,255,0.4)', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '5px' }}>
            Premium Meet
            <span
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: '#00a8b5',
                boxShadow: '0 0 6px #00a8b5',
                animation: 'pulse 2s ease-in-out infinite',
              }}
            />
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px', position: 'relative', zIndex: 1, flex: 1 }}>
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleTabClick(item.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '11px 14px',
                borderRadius: '12px',
                fontSize: '0.82rem',
                fontWeight: 600,
                cursor: 'pointer',
                border: 'none',
                transition: 'all 0.2s ease',
                width: '100%',
                textAlign: 'left',
                position: 'relative',
                ...(isActive
                  ? {
                      background: 'linear-gradient(135deg, rgba(0, 168, 181, 0.15) 0%, rgba(0, 136, 148, 0.08) 100%)',
                      color: '#00e5f2',
                      border: '1px solid rgba(0, 168, 181, 0.2)',
                    }
                  : {
                      background: 'transparent',
                      color: 'rgba(255,255,255,0.5)',
                    }),
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
                  e.currentTarget.style.color = 'rgba(255,255,255,0.9)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = 'rgba(255,255,255,0.5)';
                }
              }}
            >
              {/* Active indicator bar */}
              {isActive && (
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '3px',
                    height: '20px',
                    borderRadius: '0 3px 3px 0',
                    background: '#00e5f2',
                    boxShadow: `0 0 10px #00e5f2`,
                  }}
                />
              )}
              <span
                style={{
                  color: isActive ? '#00e5f2' : undefined,
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                {item.icon}
              </span>
              <span>{item.label}</span>

            </button>
          );
        })}
      </nav>

      {/* Workspace Apps (cross-app links) */}
      <div style={{ position: 'relative', zIndex: 1, marginTop: '12px', padding: '12px 0', borderTop: '1px solid rgba(255,255,255,0.06)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ fontSize: '0.6rem', fontWeight: 700, color: 'rgba(255,255,255,0.25)', textTransform: 'uppercase', letterSpacing: '0.08em', padding: '0 14px', marginBottom: '8px' }}>
          Workspace
        </div>
        {workspaceLinks.map((link) => (
          <a
            key={link.label}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '9px 14px',
              borderRadius: '10px',
              fontSize: '0.78rem',
              fontWeight: 500,
              color: 'rgba(255,255,255,0.45)',
              textDecoration: 'none',
              transition: 'all 0.2s',
              cursor: 'pointer',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
              e.currentTarget.style.color = '#00e5f2';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.color = 'rgba(255,255,255,0.45)';
            }}
          >
            {link.icon}
            <span>{link.label}</span>
            <ExternalLink className="w-3 h-3" style={{ marginLeft: 'auto', opacity: 0.4 }} />
          </a>
        ))}
      </div>

      {/* Bottom section */}
      <div style={{ position: 'relative', zIndex: 1, paddingTop: '12px' }}>
        {/* Settings */}
        <button
          onClick={() => handleTabClick('settings')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '11px 14px',
            borderRadius: '12px',
            fontSize: '0.82rem',
            fontWeight: 600,
            cursor: 'pointer',
            border: 'none',
            width: '100%',
            textAlign: 'left',
            transition: 'all 0.2s',
            ...(activeTab === 'settings'
              ? {
                  background: 'linear-gradient(135deg, rgba(0, 168, 181, 0.15) 0%, rgba(0, 136, 148, 0.08) 100%)',
                  color: '#00e5f2',
                  border: '1px solid rgba(0, 168, 181, 0.2)',
                }
              : { background: 'transparent', color: 'rgba(255,255,255,0.5)' }),
          }}
          onMouseEnter={(e) => {
            if (activeTab !== 'settings') {
              e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
              e.currentTarget.style.color = 'rgba(255,255,255,0.9)';
            }
          }}
          onMouseLeave={(e) => {
            if (activeTab !== 'settings') {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.color = 'rgba(255,255,255,0.5)';
            }
          }}
        >
          <Settings className="w-[18px] h-[18px]" />
          <span>Settings</span>
        </button>

        {/* User card */}
        {user && (
          <div
            style={{
              marginTop: '12px',
              padding: '10px 12px',
              borderRadius: '12px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.06)',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #00a8b5, #006b75)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.7rem',
                fontWeight: 800,
                color: 'white',
                flexShrink: 0,
              }}
            >
              {user.email?.charAt(0).toUpperCase()}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  color: 'rgba(255,255,255,0.8)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {user.email?.split('@')[0]}
              </div>
              <div
                style={{
                  fontSize: '0.6rem',
                  color: 'rgba(255,255,255,0.35)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {user.email}
              </div>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                signOut?.();
              }}
              title="Sign out"
              style={{
                background: 'rgba(255,255,255,0.06)',
                border: 'none',
                borderRadius: '8px',
                padding: '6px',
                cursor: 'pointer',
                color: 'rgba(255,255,255,0.3)',
                transition: 'all 0.2s',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#ef4444';
                e.currentTarget.style.background = 'rgba(239,68,68,0.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = 'rgba(255,255,255,0.3)';
                e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
              }}
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </aside>
  );

  // ---- Mobile Top Bar ----
  const MobileTopBar = () => (
    <>
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          height: '56px',
          background: 'linear-gradient(135deg, #0c1a2a, #0f2638)',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          zIndex: 50,
          padding: '0 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div
          style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}
          onClick={() => handleTabClick('home')}
        >
          <div
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #00a8b5, #008894)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 8px rgba(0,168,181,0.3)',
            }}
          >
            <Zap className="w-4 h-4 text-white" />
          </div>
          <span style={{ fontSize: '0.95rem', fontWeight: 800, color: 'white', letterSpacing: '-0.02em' }}>
            altitude
          </span>
        </div>

        <button
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          style={{
            background: 'rgba(255,255,255,0.08)',
            border: 'none',
            borderRadius: '10px',
            padding: '8px',
            cursor: 'pointer',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {isMobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {isMobileOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            background: 'rgba(0,0,0,0.5)',
            backdropFilter: 'blur(4px)',
          }}
          onClick={() => setIsMobileOpen(false)}
        >
          <div
            style={{
              width: '280px',
              height: '100%',
              background: 'linear-gradient(180deg, #0c1a2a, #0f2638)',
              padding: '24px 14px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              position: 'relative',
              zIndex: 1,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px', paddingTop: '40px' }}>
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleTabClick(item.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '12px 14px',
                      borderRadius: '12px',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      border: 'none',
                      width: '100%',
                      textAlign: 'left',
                      ...(isActive
                        ? { background: 'rgba(0,168,181,0.12)', color: '#00a8b5' }
                        : { background: 'transparent', color: 'rgba(255,255,255,0.5)' }),
                    }}
                  >
                    <span style={{ color: isActive ? item.color : undefined, display: 'flex', alignItems: 'center' }}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>

                  </button>
                );
              })}
            </nav>

            {/* Workspace links */}
            <div style={{ padding: '12px 0', borderTop: '1px solid rgba(255,255,255,0.06)', borderBottom: '1px solid rgba(255,255,255,0.06)', marginBottom: '8px' }}>
              <div style={{ fontSize: '0.6rem', fontWeight: 700, color: 'rgba(255,255,255,0.25)', textTransform: 'uppercase', letterSpacing: '0.08em', padding: '0 14px', marginBottom: '8px' }}>
                Workspace
              </div>
              {workspaceLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', borderRadius: '10px', fontSize: '0.82rem', fontWeight: 500, color: 'rgba(255,255,255,0.45)', textDecoration: 'none', transition: 'all 0.2s' }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.color = link.color; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,0.45)'; }}
                >
                  {link.icon}
                  <span>{link.label}</span>
                  <ExternalLink className="w-3 h-3" style={{ marginLeft: 'auto', opacity: 0.4 }} />
                </a>
              ))}
            </div>

            <div style={{ paddingTop: '8px' }}>
              <button
                onClick={() => handleTabClick('settings')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: 'none',
                  width: '100%',
                  textAlign: 'left',
                  color: 'rgba(255,255,255,0.5)',
                  background: 'transparent',
                }}
              >
                <Settings className="w-[18px] h-[18px]" />
                <span>Settings</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  return (
    <>
      {/* CSS animation keyframe */}
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>

      {/* Mobile */}
      <div className="lg:hidden">
        <MobileTopBar />
      </div>

      {/* Desktop */}
      <div className="hidden lg:block">
        <DesktopSidebar />
      </div>
    </>
  );
};
