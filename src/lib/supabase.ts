/// <reference types="vite/client" />
import { createClient } from '@supabase/supabase-js';
import type { Message, ChatSession } from '../types/chat';

const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL || 'https://pjehxpbcjxagihjlvnil.supabase.co';
const supabaseAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBqZWh4cGJjanhhZ2loamx2bmlsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUyNjE5NzksImV4cCI6MjEwMDgzNzk3OX0.DwGqH_AgTuUfR5jBdKKXW6xGcw1rVsE5OGazfiFqQGI';

export const isSupabaseConfigured = () => Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

const LOCAL_SESSIONS_KEY = 'ai_chatbot_local_sessions';
const LOCAL_MESSAGES_KEY = 'ai_chatbot_local_messages';

// Fetch all Chat Sessions for a user
export async function fetchUserSessions(userId: string): Promise<ChatSession[]> {
  try {
    const { data, error } = await supabase
      .from('chat_sessions')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });

    if (error) {
      console.warn('Supabase sessions fetch error, fallback to local:', error.message);
      const raw = localStorage.getItem(`${LOCAL_SESSIONS_KEY}_${userId}`);
      return raw ? JSON.parse(raw) : [];
    }

    return data || [];
  } catch (err) {
    const raw = localStorage.getItem(`${LOCAL_SESSIONS_KEY}_${userId}`);
    return raw ? JSON.parse(raw) : [];
  }
}

// Create or update a Chat Session
export async function saveChatSession(session: ChatSession): Promise<ChatSession> {
  try {
    const { data, error } = await supabase
      .from('chat_sessions')
      .upsert({
        id: session.id,
        user_id: session.user_id,
        title: session.title,
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      const existing = await fetchUserSessions(session.user_id);
      const filtered = existing.filter((s) => s.id !== session.id);
      const updated = [session, ...filtered];
      localStorage.setItem(`${LOCAL_SESSIONS_KEY}_${session.user_id}`, JSON.stringify(updated));
      return session;
    }

    return data;
  } catch (err) {
    const existing = await fetchUserSessions(session.user_id);
    const filtered = existing.filter((s) => s.id !== session.id);
    const updated = [session, ...filtered];
    localStorage.setItem(`${LOCAL_SESSIONS_KEY}_${session.user_id}`, JSON.stringify(updated));
    return session;
  }
}

// Delete a Chat Session and its messages
export async function deleteChatSession(sessionId: string, userId: string): Promise<void> {
  try {
    await supabase.from('messages').delete().eq('session_id', sessionId);
    await supabase.from('chat_sessions').delete().eq('id', sessionId);
  } catch (err) {
    console.warn('Error deleting session from Supabase:', err);
  } finally {
    const sessions = await fetchUserSessions(userId);
    const updatedSessions = sessions.filter((s) => s.id !== sessionId);
    localStorage.setItem(`${LOCAL_SESSIONS_KEY}_${userId}`, JSON.stringify(updatedSessions));

    const msgsRaw = localStorage.getItem(`${LOCAL_MESSAGES_KEY}_${sessionId}`);
    if (msgsRaw) localStorage.removeItem(`${LOCAL_MESSAGES_KEY}_${sessionId}`);
  }
}

// Fetch messages for a specific session_id
export async function fetchSessionMessages(sessionId: string, userId: string): Promise<Message[]> {
  try {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('user_id', userId)
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true });

    if (error) {
      const raw = localStorage.getItem(`${LOCAL_MESSAGES_KEY}_${sessionId}`);
      return raw ? JSON.parse(raw) : [];
    }

    return data || [];
  } catch (err) {
    const raw = localStorage.getItem(`${LOCAL_MESSAGES_KEY}_${sessionId}`);
    return raw ? JSON.parse(raw) : [];
  }
}

// Save message associated with a session_id
export async function saveUserMessage(message: Omit<Message, 'id' | 'created_at'> & { session_id?: string }): Promise<Message> {
  const fallbackMsg: Message = {
    ...message,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };

  try {
    const { data, error } = await supabase
      .from('messages')
      .insert([
        {
          user_id: message.user_id,
          session_id: message.session_id,
          role: message.role,
          content: message.content,
          metadata: message.metadata || {},
        },
      ])
      .select()
      .single();

    if (error) {
      if (message.session_id) {
        const existing = await fetchSessionMessages(message.session_id, message.user_id);
        const updated = [...existing, fallbackMsg];
        localStorage.setItem(`${LOCAL_MESSAGES_KEY}_${message.session_id}`, JSON.stringify(updated));
      }
      return fallbackMsg;
    }

    return data;
  } catch (err) {
    if (message.session_id) {
      const existing = await fetchSessionMessages(message.session_id, message.user_id);
      const updated = [...existing, fallbackMsg];
      localStorage.setItem(`${LOCAL_MESSAGES_KEY}_${message.session_id}`, JSON.stringify(updated));
    }
    return fallbackMsg;
  }
}

export async function clearUserMessages(userId: string, sessionId?: string): Promise<void> {
  try {
    if (sessionId) {
      await supabase.from('messages').delete().eq('session_id', sessionId);
      localStorage.removeItem(`${LOCAL_MESSAGES_KEY}_${sessionId}`);
    } else {
      await supabase.from('messages').delete().eq('user_id', userId);
    }
  } catch (err) {
    console.warn('Error clearing messages:', err);
  }
}
