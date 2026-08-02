export interface ToolAction {
  type: string;
  title: string;
  details?: string;
}

export interface Message {
  id: string;
  user_id: string;
  session_id?: string;
  role: 'user' | 'assistant' | 'tool';
  content: string;
  metadata?: ToolAction | null;
  created_at: string;
}

export interface ChatSession {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  updated_at?: string;
}

export type SessionStatus = 'connected' | 'reconnecting' | 'offline';

export interface PromptSuggestion {
  id: string;
  title: string;
  prompt: string;
  category: string;
}
