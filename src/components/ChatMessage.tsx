import React, { useState } from 'react';
import type { Message } from '../types/chat';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Bot, User, Copy, Check, Mail, CheckCircle2, Bookmark, Wrench } from 'lucide-react';

interface ChatMessageProps {
  message: Message;
  isStreaming?: boolean;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ message, isStreaming = false }) => {
  const isUser = message.role === 'user';
  const isTool = message.role === 'tool' || message.metadata;
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: isUser ? 'flex-end' : 'flex-start',
      margin: '16px 0',
      width: '100%',
    }}>
      {/* Sender Avatar & Role Label */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        marginBottom: '6px',
        padding: '0 4px',
      }}>
        {isUser ? (
          <>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>You</span>
            <div style={{
              width: '22px',
              height: '22px',
              borderRadius: '50%',
              backgroundColor: 'var(--accent-coral)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFF',
            }}>
              <User size={13} />
            </div>
          </>
        ) : (
          <>
            <div style={{
              width: '22px',
              height: '22px',
              borderRadius: '6px',
              backgroundColor: 'rgba(255, 107, 74, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-coral)',
            }}>
              <Bot size={14} />
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Neural Noodle</span>
          </>
        )}
      </div>

      {/* Message Bubble Container */}
      <div style={{
        maxWidth: '85%',
        position: 'relative',
      }}>
        {/* User Message Bubble */}
        {isUser ? (
          <div style={{
            backgroundColor: 'var(--accent-coral)',
            color: '#FFFFFF',
            borderRadius: '20px 20px 4px 20px',
            padding: '12px 18px',
            fontSize: '0.95rem',
            lineHeight: 1.5,
            fontWeight: 500,
            boxShadow: '0 2px 10px rgba(255, 107, 74, 0.2)',
            wordBreak: 'break-word',
          }}>
            {message.content}
          </div>
        ) : (
          /* Assistant / Tool Response Container */
          <div style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-color)',
            borderRadius: '20px 20px 20px 4px',
            padding: '14px 18px',
            boxShadow: 'var(--shadow-sm)',
          }}>
            {/* Inline Amber Tool Action Card if present */}
            {message.metadata && (
              <div className="tool-action-card">
                <div className="tool-action-badge">
                  {message.metadata.type === 'email_sent' ? (
                    <Mail size={18} />
                  ) : message.metadata.type === 'summary_saved' ? (
                    <Bookmark size={18} />
                  ) : (
                    <CheckCircle2 size={18} />
                  )}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{
                    fontWeight: 700,
                    color: 'var(--accent-amber)',
                    fontSize: '0.875rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}>
                    ✓ {message.metadata.title || 'Tool Action Executed'}
                  </div>
                  {message.metadata.details && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      {message.metadata.details}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Markdown Text Body */}
            <div className="markdown-body">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {message.content}
              </ReactMarkdown>
              {isStreaming && <span className="blinking-cursor" />}
            </div>

            {/* Copy & Action Bar */}
            {!isStreaming && message.content && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                marginTop: '8px',
                paddingTop: '6px',
                borderTop: '1px solid rgba(255, 255, 255, 0.05)',
              }}>
                <button
                  onClick={handleCopy}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '2px 6px',
                    borderRadius: '4px',
                    transition: 'color 0.2s ease',
                  }}
                  title="Copy response"
                  onMouseOver={(e) => (e.currentTarget.style.color = 'var(--text-primary)')}
                  onMouseOut={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                >
                  {copied ? <Check size={12} color="var(--success-color)" /> : <Copy size={12} />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
