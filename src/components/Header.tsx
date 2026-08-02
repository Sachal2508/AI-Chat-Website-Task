import React from 'react';
import type { SessionStatus } from '../types/chat';
import { PanelLeftOpen, Trash2, LogOut, Wifi, WifiOff } from 'lucide-react';

interface HeaderProps {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  sessionStatus: SessionStatus;
  currentTitle?: string;
  userEmail?: string;
  onClearChat: () => void;
  onSignOut: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  sidebarOpen,
  onToggleSidebar,
  sessionStatus,
  currentTitle,
  userEmail,
  onClearChat,
  onSignOut,
}) => {
  return (
    <header className="nav-header" style={{
      height: '60px',
      padding: '0 20px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      position: 'relative',
      zIndex: 10,
    }}>
      {/* Left: Sidebar Toggle & Conversation Title */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {!sidebarOpen && (
          <button
            onClick={onToggleSidebar}
            className="btn-secondary"
            style={{ padding: '8px', borderRadius: '10px' }}
            title="Open Chat History Sidebar"
          >
            <PanelLeftOpen size={18} color="var(--text-primary)" />
          </button>
        )}

        <h2 style={{
          fontSize: '1rem',
          fontWeight: 700,
          color: 'var(--text-primary)',
          letterSpacing: '-0.02em',
          maxWidth: '300px',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}>
          {currentTitle || 'Neural Noodle AI 🍜'}
        </h2>
      </div>

      {/* Right: Connection Status & Quick Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        {/* Status Indicator */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          padding: '4px 12px',
          borderRadius: 'var(--radius-pill)',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-color)',
          fontSize: '0.775rem',
          fontWeight: 500,
          color: sessionStatus === 'connected' ? 'var(--text-primary)' : 'var(--accent-amber)',
        }}>
          <span style={{
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            backgroundColor: sessionStatus === 'connected' ? 'var(--success-color)' : 'var(--accent-amber)',
            boxShadow: sessionStatus === 'connected'
              ? '0 0 8px var(--success-color)'
              : '0 0 8px var(--accent-amber)',
          }} />
          {sessionStatus === 'connected' ? (
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Wifi size={12} color="var(--success-color)" /> Connected
            </span>
          ) : (
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <WifiOff size={12} color="var(--accent-amber)" /> Reconnecting...
            </span>
          )}
        </div>

        {/* Clear Chat Button */}
        <button
          onClick={onClearChat}
          className="btn-secondary"
          title="Clear current conversation"
          style={{ padding: '6px 12px', fontSize: '0.8rem' }}
        >
          <Trash2 size={14} /> Clear
        </button>

        {/* Sign Out Button */}
        <button
          onClick={onSignOut}
          className="btn-secondary"
          title={userEmail ? `Signed in as ${userEmail}` : 'Sign Out'}
          style={{ padding: '6px 12px', fontSize: '0.8rem' }}
        >
          <LogOut size={14} /> Sign Out
        </button>
      </div>
    </header>
  );
};
