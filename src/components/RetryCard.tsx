import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';

interface RetryCardProps {
  errorMessage: string;
  onRetry: () => void;
}

export const RetryCard: React.FC<RetryCardProps> = ({ errorMessage, onRetry }) => {
  return (
    <div className="retry-card">
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
        <AlertCircle size={20} color="var(--accent-coral)" style={{ flexShrink: 0, marginTop: '2px' }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.9rem', marginBottom: '2px' }}>
            Connection interrupted
          </div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: 1.4 }}>
            {errorMessage || 'Something interrupted the message delivery. Don\'t worry, your previous history is safe.'}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
        <button
          onClick={onRetry}
          className="btn-primary"
          style={{ padding: '6px 14px', fontSize: '0.825rem', height: 'auto' }}
        >
          <RotateCcw size={14} /> Retry Message
        </button>
      </div>
    </div>
  );
};
