import { useState } from 'react';
import { api } from '@/lib/api';

const suggestedPrompts = [
  '📊 What is the status of our active projects?',
  '⏳ What tasks are pending across the workspace?',
  '📅 What are our upcoming deadlines and meetings?',
  '🔍 Find recent discussions about API and authentication',
  '💡 Who is handling UI and design tokens?',
];

export default function AiAssistantModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    {
      role: 'assistant',
      text: 'Hello! I am your **SLORECA AI Workplace Assistant**. Ask me anything about your active projects, tasks, discussions, meetings, or organizational knowledge.',
    },
  ]);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSend = async (textToSend?: string) => {
    const q = (textToSend || query).trim();
    if (!q || loading) return;

    setMessages(prev => [...prev, { role: 'user', text: q }]);
    setQuery('');
    setLoading(true);

    try {
      const res = await api.post('/ai/chat', { query: q });
      setMessages(prev => [
        ...prev,
        { role: 'assistant', text: res?.answer || 'No response received from AI.' },
      ]);
    } catch (err: any) {
      setMessages(prev => [
        ...prev,
        { role: 'assistant', text: `⚠️ Error: ${err?.message || 'Failed to get a response from AI.'}` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-background border border-border rounded-xl shadow-2xl w-full max-w-2xl flex flex-col h-[600px] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-secondary/30">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald/10 border border-emerald/30 flex items-center justify-center text-emerald font-bold">
              ✨
            </div>
            <div>
              <h2 className="text-sm font-bold flex items-center gap-1.5">
                SLORECA AI Assistant
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald/10 text-emerald font-semibold uppercase">
                  Connected
                </span>
              </h2>
              <p className="text-xs text-muted-foreground">Unified Workplace Intelligence</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Message stream */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {m.role === 'assistant' && (
                <div className="w-7 h-7 rounded-full bg-emerald text-beige flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                  AI
                </div>
              )}
              <div
                className={`max-w-[82%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-emerald text-white font-medium ml-8'
                    : 'bg-secondary/60 border border-border text-foreground'
                }`}
              >
                <div className="whitespace-pre-wrap font-serif-content">{m.text}</div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex gap-3 items-center">
              <div className="w-7 h-7 rounded-full bg-emerald text-beige flex items-center justify-center text-xs font-bold flex-shrink-0 animate-spin">
                ✨
              </div>
              <div className="bg-secondary/60 border border-border rounded-xl px-4 py-2.5 text-xs text-muted-foreground animate-pulse">
                Analyzing workspace data...
              </div>
            </div>
          )}
        </div>

        {/* Suggested Prompts */}
        {messages.length <= 2 && (
          <div className="px-6 py-2 border-t border-border/50 bg-secondary/10">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">
              Suggested questions:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {suggestedPrompts.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSend(p)}
                  className="text-xs px-2.5 py-1 rounded-full bg-secondary/80 hover:bg-emerald/10 hover:text-emerald border border-border transition-all text-left"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input Bar */}
        <div className="p-4 border-t border-border bg-background">
          <form
            onSubmit={e => {
              e.preventDefault();
              handleSend();
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Ask anything about projects, tasks, meetings, or documents..."
              className="input-field flex-1 text-sm py-2.5"
              disabled={loading}
              autoFocus
            />
            <button
              type="submit"
              disabled={!query.trim() || loading}
              className="btn-emerald rounded-md px-5 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
            >
              Ask AI
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
