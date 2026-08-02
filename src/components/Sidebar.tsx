import React from 'react';
import type { ChatSession } from '../types/chat';
import { Plus, MessageSquare, Trash2, LogOut, PanelLeftClose, Bot, User, Sparkles } from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onToggleSidebar: () => void;
  sessions: ChatSession[];
  activeSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewChat: () => void;
  onDeleteSession: (id: string, e: React.MouseEvent) => void;
  userEmail?: string;
  onSignOut: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onToggleSidebar,
  sessions,
  activeSessionId,
  onSelectSession,
  onNewChat,
  onDeleteSession,
  userEmail,
  onSignOut,
}) => {
  if (!isOpen) return null;

  return (
    <aside style={{
      width: '260px',
      height: '100vh',
      backgroundColor: 'var(--bg-surface)',
      borderRight: '1px solid var(--border-color)',
      display: 'flex',
      flexDirection: 'column',
      flexShrink: 0,
      zIndex: 20,
      transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
    }}>
      {/* Sidebar Header */}
      <div style={{
        padding: '16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '10px',
            backgroundColor: 'rgba(255, 107, 74, 0.15)',
            color: 'var(--accent-coral)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1px solid rgba(255, 107, 74, 0.25)'
          }}>
            <Bot size={18} />
          </div>
          <span style={{ fontWeight: 800, fontSize: '0.975rem', color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            Neural Noodle 🍜
          </span>
        </div>

        <button
          onClick={onToggleSidebar}
          className="btn-secondary"
          style={{ padding: '6px', border: 'none', background: 'transparent' }}
          title="Close sidebar"
        >
          <PanelLeftClose size={18} color="var(--text-secondary)" />
        </button>
      </div>

      {/* New Chat Button */}
      <div style={{ padding: '16px 16px 12px 16px' }}>
        <button
          onClick={onNewChat}
          className="btn-primary"
          style={{
            width: '100%',
            justifyContent: 'flex-start',
            borderRadius: '12px',
            padding: '10px 14px',
            fontSize: '0.9rem',
          }}
        >
          <Plus size={18} /> New Chat
        </button>
      </div>

      {/* Chat Session History List */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '0 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
      }}>
        <div style={{
          fontSize: '0.725rem',
          fontWeight: 700,
          color: 'var(--text-muted)',
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          padding: '8px 8px 4px 8px',
        }}>
          Recents
        </div>

        {sessions.length === 0 ? (
          <div style={{
            padding: '16px 12px',
            color: 'var(--text-muted)',
            fontSize: '0.825rem',
            textAlign: 'center',
            fontStyle: 'italic',
          }}>
            No prior chat history yet.
          </div>
        ) : (
          sessions.map((sess) => {
            const isActive = sess.id === activeSessionId;
            return (
              <div
                key={sess.id}
                onClick={() => onSelectSession(sess.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  backgroundColor: isActive ? 'var(--bg-surface-light)' : 'transparent',
                  border: isActive ? '1px solid var(--border-color-highlight)' : '1px solid transparent',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                }}
                onMouseOver={(e) => {
                  if (!isActive) e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)';
                }}
                onMouseOut={(e) => {
                  if (!isActive) e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', overflow: 'hidden', flex: 1 }}>
                  <MessageSquare size={16} color={isActive ? 'var(--accent-coral)' : 'var(--text-muted)'} style={{ flexShrink: 0 }} />
                  <span style={{
                    fontSize: '0.875rem',
                    fontWeight: isActive ? 600 : 500,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {sess.title || 'New Conversation'}
                  </span>
                </div>

                <button
                  onClick={(e) => onDeleteSession(sess.id, e)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    padding: '4px',
                    cursor: 'pointer',
                    borderRadius: '4px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: 0.7,
                  }}
                  title="Delete chat"
                  onMouseOver={(e) => {
                    e.stopPropagation();
                    e.currentTarget.style.color = 'var(--accent-coral)';
                    e.currentTarget.style.opacity = '1';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.color = 'var(--text-muted)';
                    e.currentTarget.style.opacity = '0.7';
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* User Profile Footer */}
      <div style={{
        padding: '14px 16px',
        borderTop: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: 'rgba(0, 0, 0, 0.15)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', overflow: 'hidden' }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            backgroundColor: 'var(--accent-coral)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FFF',
            flexShrink: 0,
          }}>
            <User size={16} />
          </div>
          <div style={{ overflow: 'hidden' }}>
            <div style={{
              fontSize: '0.825rem',
              fontWeight: 600,
              color: 'var(--text-primary)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}>
              {userEmail ? userEmail.split('@')[0] : 'User'}
            </div>
            <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)' }}>Pro Plan</div>
          </div>
        </div>

        <button
          onClick={onSignOut}
          className="btn-secondary"
          style={{ padding: '6px', border: 'none', background: 'transparent' }}
          title="Sign out"
        >
          <LogOut size={16} color="var(--text-secondary)" />
        </button>
      </div>
    </aside>
  );
};
