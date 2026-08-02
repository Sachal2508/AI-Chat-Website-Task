import React, { useState, useEffect, useRef } from 'react';
import {
  supabase,
  isSupabaseConfigured,
  fetchUserSessions,
  saveChatSession,
  deleteChatSession,
  fetchSessionMessages,
  saveUserMessage,
  clearUserMessages,
} from './lib/supabase';
import type { Message, ChatSession, SessionStatus, ToolAction } from './types/chat';
import { Auth } from './components/Auth';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { EmptyState } from './components/EmptyState';
import { ChatMessage } from './components/ChatMessage';
import { ChatInput } from './components/ChatInput';
import { RetryCard } from './components/RetryCard';

export function App() {
  const [user, setUser] = useState<any>(null);
  const [demoUser, setDemoUser] = useState<boolean>(false);
  const [authInitialized, setAuthInitialized] = useState<boolean>(false);

  // Sidebar & Session State
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  // Chat Messages & State
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [sessionStatus, setSessionStatus] = useState<SessionStatus>('connected');

  // Typewriter streaming state
  const [streamingText, setStreamingText] = useState<string>('');
  const [streamingToolAction, setStreamingToolAction] = useState<ToolAction | null>(null);

  // Error & Retry state
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastFailedMessage, setLastFailedMessage] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auth Listener
  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setAuthInitialized(true);
      return;
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setAuthInitialized(true);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthInitialized(true);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Load User Sessions when user logs in
  useEffect(() => {
    const activeUserId = user?.id || (demoUser ? 'demo_user_id' : null);
    if (!activeUserId) return;

    fetchUserSessions(activeUserId).then((loadedSessions) => {
      setSessions(loadedSessions);
      if (loadedSessions.length > 0 && !activeSessionId) {
        setActiveSessionId(loadedSessions[0].id);
      } else if (loadedSessions.length === 0) {
        // Create initial default session
        const newSessionId = crypto.randomUUID();
        const initialSession: ChatSession = {
          id: newSessionId,
          user_id: activeUserId,
          title: 'New Chat',
          created_at: new Date().toISOString(),
        };
        saveChatSession(initialSession).then((saved) => {
          setSessions([saved]);
          setActiveSessionId(saved.id);
        });
      }
    });
  }, [user, demoUser]);

  // Load Messages whenever activeSessionId changes
  useEffect(() => {
    const activeUserId = user?.id || (demoUser ? 'demo_user_id' : null);
    if (!activeUserId || !activeSessionId) return;

    fetchSessionMessages(activeSessionId, activeUserId).then((loadedMsgs) => {
      setMessages(loadedMsgs);
    });
  }, [activeSessionId, user, demoUser]);

  // Auto Scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingText, loading, errorMessage]);

  // Create New Chat Session
  const handleNewChat = async () => {
    const activeUserId = user?.id || (demoUser ? 'demo_user_id' : null);
    if (!activeUserId) return;

    const newSessionId = crypto.randomUUID();
    const newSession: ChatSession = {
      id: newSessionId,
      user_id: activeUserId,
      title: 'New Conversation',
      created_at: new Date().toISOString(),
    };

    const saved = await saveChatSession(newSession);
    setSessions((prev) => [saved, ...prev]);
    setActiveSessionId(saved.id);
    setMessages([]);
    setErrorMessage(null);
  };

  // Select Existing Session
  const handleSelectSession = (sessionId: string) => {
    setActiveSessionId(sessionId);
    setErrorMessage(null);
  };

  // Delete Session
  const handleDeleteSession = async (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const activeUserId = user?.id || (demoUser ? 'demo_user_id' : null);
    if (!activeUserId) return;

    if (window.confirm('Delete this conversation history?')) {
      await deleteChatSession(sessionId, activeUserId);
      const remaining = sessions.filter((s) => s.id !== sessionId);
      setSessions(remaining);

      if (activeSessionId === sessionId) {
        if (remaining.length > 0) {
          setActiveSessionId(remaining[0].id);
        } else {
          handleNewChat();
        }
      }
    }
  };

  // Send Message Logic
  const handleSendMessage = async (text: string) => {
    const activeUserId = user?.id || (demoUser ? 'demo_user_id' : null);
    if (!activeUserId || !text.trim() || loading) return;

    let currentSessionId = activeSessionId;
    if (!currentSessionId) {
      currentSessionId = crypto.randomUUID();
      setActiveSessionId(currentSessionId);
    }

    setErrorMessage(null);
    setLastFailedMessage(null);

    // Auto-update session title if it's the first message
    const currentSession = sessions.find((s) => s.id === currentSessionId);
    if (currentSession && (currentSession.title === 'New Chat' || currentSession.title === 'New Conversation' || messages.length === 0)) {
      const generatedTitle = text.slice(0, 32) + (text.length > 32 ? '...' : '');
      const updatedSess = { ...currentSession, title: generatedTitle };
      saveChatSession(updatedSess);
      setSessions((prev) => prev.map((s) => (s.id === currentSessionId ? updatedSess : s)));
    }

    // 1. Save User Message
    const userMsgObj: Omit<Message, 'id' | 'created_at'> & { session_id: string } = {
      user_id: activeUserId,
      session_id: currentSessionId,
      role: 'user',
      content: text,
    };

    const savedUserMsg = await saveUserMessage(userMsgObj);
    const updatedMessages = [...messages, savedUserMsg];
    setMessages(updatedMessages);

    setLoading(true);
    setSessionStatus('connected');

    // 2. Prepare payload with last 10 messages as history context
    const historyContext = updatedMessages.slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: text,
          user_id: activeUserId,
          session_id: currentSessionId,
          history: historyContext,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Server responded with code ${response.status}`);
      }

      const data = await response.json();
      const replyFullText = data.reply || 'I processed your request.';
      const toolActionData = data.toolAction || null;

      // 3. Client-side Typewriter Animation
      setLoading(false);
      setStreamingToolAction(toolActionData);
      setStreamingText('');

      let currentIndex = 0;
      const speed = 16; // ms per character

      const intervalId = setInterval(() => {
        currentIndex++;
        setStreamingText(replyFullText.slice(0, currentIndex));

        if (currentIndex >= replyFullText.length) {
          clearInterval(intervalId);

          // Save completed assistant message to Supabase
          const assistantMsgObj: Omit<Message, 'id' | 'created_at'> & { session_id: string } = {
            user_id: activeUserId,
            session_id: currentSessionId,
            role: 'assistant',
            content: replyFullText,
            metadata: toolActionData,
          };

          saveUserMessage(assistantMsgObj).then((savedAssistantMsg) => {
            setMessages((prev) => [...prev, savedAssistantMsg]);
            setStreamingText('');
            setStreamingToolAction(null);
          });
        }
      }, speed);
    } catch (err: any) {
      console.error('Chat Error:', err);
      setLoading(false);
      setSessionStatus('reconnecting');
      setErrorMessage(err.message || 'Unable to connect to assistant backend.');
      setLastFailedMessage(text);
    }
  };

  const handleClearCurrentChat = async () => {
    const activeUserId = user?.id || (demoUser ? 'demo_user_id' : null);
    if (!activeUserId || !activeSessionId) return;

    if (window.confirm('Clear all messages in this conversation?')) {
      await clearUserMessages(activeUserId, activeSessionId);
      setMessages([]);
    }
  };

  const handleSignOut = async () => {
    if (user && isSupabaseConfigured()) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setDemoUser(false);
    setSessions([]);
    setMessages([]);
  };

  if (!authInitialized) {
    return (
      <div style={{
        minHeight: '100vh',
        backgroundColor: 'var(--bg-primary)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--text-secondary)'
      }}>
        <div className="typing-dots">
          <div className="typing-dot" />
          <div className="typing-dot" />
          <div className="typing-dot" />
        </div>
      </div>
    );
  }

  if (!user && !demoUser) {
    return <Auth onGuestLogin={() => setDemoUser(true)} />;
  }

  const activeEmail = user?.email || (demoUser ? 'demo.user@antigravity.ai' : undefined);
  const activeSessionObj = sessions.find((s) => s.id === activeSessionId);

  return (
    <div style={{
      display: 'flex',
      height: '100vh',
      width: '100vw',
      backgroundColor: 'var(--bg-primary)',
      color: 'var(--text-primary)',
      overflow: 'hidden',
    }}>
      {/* Claude-style Left Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen(false)}
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelectSession={handleSelectSession}
        onNewChat={handleNewChat}
        onDeleteSession={handleDeleteSession}
        userEmail={activeEmail}
        onSignOut={handleSignOut}
      />

      {/* Main Content Area */}
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        overflow: 'hidden',
      }}>
        <Header
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen(true)}
          sessionStatus={sessionStatus}
          currentTitle={activeSessionObj?.title}
          userEmail={activeEmail}
          onClearChat={handleClearCurrentChat}
          onSignOut={handleSignOut}
        />

        {/* Scrollable Message List */}
        <main style={{
          flex: 1,
          overflowY: 'auto',
          padding: '20px 16px',
          display: 'flex',
          flexDirection: 'column',
        }}>
          <div style={{
            maxWidth: '800px',
            width: '100%',
            margin: '0 auto',
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
          }}>
            {messages.length === 0 && !streamingText && !loading && (
              <div style={{ margin: 'auto 0' }}>
                <EmptyState onSelectPrompt={handleSendMessage} />
              </div>
            )}

            {messages.map((msg) => (
              <ChatMessage key={msg.id} message={msg} />
            ))}

            {streamingText && (
              <ChatMessage
                message={{
                  id: 'streaming-msg',
                  user_id: user?.id || 'demo_user_id',
                  role: 'assistant',
                  content: streamingText,
                  metadata: streamingToolAction,
                  created_at: new Date().toISOString(),
                }}
                isStreaming={true}
              />
            )}

            {loading && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '16px 0' }}>
                <div style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '20px',
                  padding: '10px 16px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                }}>
                  <span style={{ fontSize: '0.825rem', color: 'var(--text-secondary)' }}>Thinking</span>
                  <div className="typing-dots">
                    <div className="typing-dot" />
                    <div className="typing-dot" />
                    <div className="typing-dot" />
                  </div>
                </div>
              </div>
            )}

            {errorMessage && (
              <RetryCard
                errorMessage={errorMessage}
                onRetry={() => {
                  if (lastFailedMessage) handleSendMessage(lastFailedMessage);
                }}
              />
            )}

            <div ref={messagesEndRef} />
          </div>
        </main>

        <ChatInput
          onSendMessage={handleSendMessage}
          disabled={loading || Boolean(streamingText)}
        />
      </div>
    </div>
  );
}
