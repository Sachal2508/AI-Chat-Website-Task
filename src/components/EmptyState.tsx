import React from 'react';
import type { PromptSuggestion } from '../types/chat';
import { Sparkles, MessageSquare, Mail, Lightbulb, FileText, ArrowRight } from 'lucide-react';

interface EmptyStateProps {
  onSelectPrompt: (prompt: string) => void;
}

const SUGGESTED_PROMPTS: PromptSuggestion[] = [
  {
    id: '1',
    title: 'Summarize key points',
    prompt: 'Summarize our recent discussion into 3 actionable bullet points and email me a copy.',
    category: 'Summary & Email',
  },
  {
    id: '2',
    title: 'What can you help with?',
    prompt: 'What specific capabilities and automation tools do you have available?',
    category: 'Capabilities',
  },
  {
    id: '3',
    title: 'Draft a client update',
    prompt: 'Draft a concise, friendly email update to a project client summarizing our weekly milestone progress.',
    category: 'Drafting',
  },
  {
    id: '4',
    title: 'Register agenda tasks',
    prompt: 'Help me organize my tasks for today and save them to my session agenda.',
    category: 'Task Management',
  },
];

export const EmptyState: React.FC<EmptyStateProps> = ({ onSelectPrompt }) => {
  return (
    <div style={{
      maxWidth: '680px',
      margin: '0 auto',
      padding: '40px 20px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      textAlign: 'center',
    }}>
      {/* Hero Icon */}
      <div style={{
        width: '64px',
        height: '64px',
        borderRadius: '20px',
        backgroundColor: 'rgba(255, 107, 74, 0.12)',
        border: '1px solid rgba(255, 107, 74, 0.25)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--accent-coral)',
        marginBottom: '20px',
        boxShadow: 'var(--shadow-glow)',
      }}>
        <Sparkles size={32} />
      </div>

      <h1 style={{ fontSize: '1.8rem', fontWeight: 800, marginBottom: '8px' }}>
        How can I help you today?
      </h1>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.975rem', marginBottom: '32px', maxWidth: '480px' }}>
        Ask me anything or choose one of the suggested prompts below to start your conversation.
      </p>

      {/* Suggested Prompt Chips */}
      <div style={{
        width: '100%',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '12px',
      }}>
        {SUGGESTED_PROMPTS.map((item) => (
          <button
            key={item.id}
            onClick={() => onSelectPrompt(item.prompt)}
            className="suggestion-chip"
          >
            <div style={{ textAlign: 'left', flex: 1 }}>
              <div style={{
                fontSize: '0.75rem',
                color: 'var(--text-muted)',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                marginBottom: '4px',
              }}>
                {item.category}
              </div>
              <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.925rem' }}>
                {item.title}
              </div>
            </div>
            <ArrowRight size={16} className="chip-icon" />
          </button>
        ))}
      </div>
    </div>
  );
};
