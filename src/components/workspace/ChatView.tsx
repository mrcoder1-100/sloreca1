import { useState } from 'react';
import { useApp } from '@/stores/appStore';
import { api } from '@/lib/api';
import AiTaskSuggestionModal, { ExtractedTask } from '@/components/ai/AiTaskSuggestionModal';

const emojis = ["\u{1F44D}", "\u2764\uFE0F", "\u{1F602}", "\u{1F389}", "\u{1F525}", "\u{1F440}"];

export default function ChatView({ channelId }: { channelId: string }) {
  const { messages, addMessage, addReaction, currentUser } = useApp();
  const [newMsg, setNewMsg] = useState('');
  const [replyFor, setReplyFor] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const channelMessages = messages.filter(m => m.channelId === channelId);
  const [showEmojiFor, setShowEmojiFor] = useState<string | null>(null);
  const [extractingTask, setExtractingTask] = useState(false);
  const [suggestedTask, setSuggestedTask] = useState<{ task: ExtractedTask; text: string } | null>(null);

  const handleExtractTask = async (content: string) => {
    setExtractingTask(true);
    try {
      const res = await api.post('/ai/extract-tasks', { text: content, channelId });
      const found = res?.tasks?.[0] || {
        title: content.slice(0, 50),
        description: content,
        assignee: currentUser,
      };
      setSuggestedTask({ task: found, text: content });
    } catch {
      setSuggestedTask({
        task: { title: content.slice(0, 50), description: content, assignee: currentUser },
        text: content,
      });
    } finally {
      setExtractingTask(false);
    }
  };

  const handleSend = () => {
    if (!newMsg.trim()) return;
    addMessage({ channelId, author: currentUser, content: newMsg });
    setNewMsg('');
  };

  const handleReply = (parentId: string) => {
    if (!replyText.trim()) return;
    addMessage({ channelId, author: currentUser, content: replyText, parentId });
    setReplyText('');
  };

  return (
    <div className="flex flex-col h-[calc(100vh-220px)]">
      <div className="flex-1 overflow-y-auto space-y-4 pb-4">
        {channelMessages.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-muted-foreground text-sm">No messages yet. Start the conversation!</p>
          </div>
        ) : (
          channelMessages.filter(m => !m.parentId).map(msg => {
            const replies = channelMessages.filter(r => r.parentId === msg.id);
            const replyCount = replies.length;
            return (
            <div key={msg.id} className="group flex gap-3 hover:bg-secondary/50 p-2 rounded-md transition-colors">
              <div className="w-8 h-8 rounded-full bg-charcoal text-beige flex items-center justify-center text-xs font-bold flex-shrink-0">
                {msg.author[0]}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">{msg.author}</span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="text-sm font-serif-content mt-0.5">{msg.content}</p>
                <div className="flex items-center gap-2 mt-1.5">
                  {msg.reactions.map(r => (
                    <button
                      key={r.emoji}
                      onClick={() => addReaction(msg.id, r.emoji)}
                      className="text-xs px-2 py-0.5 rounded-sm bg-secondary hover:bg-muted transition-colors"
                    >
                      {r.emoji} {r.count}
                    </button>
                  ))}
                  <div className="relative">
                    <button
                      onClick={() => setShowEmojiFor(showEmojiFor === msg.id ? null : msg.id)}
                      className="text-xs text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity hover:text-foreground"
                    >
                      +
                    </button>
                    {showEmojiFor === msg.id && (
                      <div className="absolute bottom-full left-0 mb-1 flex gap-1 bg-background border border-border rounded-md p-1.5 shadow-lg z-10 animate-fade-in">
                        {emojis.map(e => (
                          <button key={e} onClick={() => { addReaction(msg.id, e); setShowEmojiFor(null); }} className="text-sm hover:scale-125 transition-transform">
                            {e}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {replyCount > 0 && (
                    <button
                      onClick={() => setReplyFor(replyFor === msg.id ? null : msg.id)}
                      className="text-xs text-emerald font-medium ml-2"
                    >
                      {replyCount} replies
                    </button>
                  )}
                  <button
                    onClick={() => setReplyFor(replyFor === msg.id ? null : msg.id)}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors ml-2"
                  >
                    Reply
                  </button>
                  <button
                    onClick={() => handleExtractTask(msg.content)}
                    className="text-xs text-emerald/80 hover:text-emerald hover:bg-emerald/10 px-2 py-0.5 rounded transition-colors ml-1 flex items-center gap-1"
                    title="Extract action item and create Kanban task with AI"
                  >
                    ✨ Extract Task
                  </button>
                </div>

                {replyFor === msg.id && (
                  <div className="mt-3 space-y-2">
                    {replies.length === 0 && (
                      <p className="text-xs text-muted-foreground">No replies yet.</p>
                    )}
                    {replies.map(r => (
                      <div key={r.id} className="flex gap-3 bg-secondary/40 p-2 rounded-md">
                        <div className="w-7 h-7 rounded-full bg-charcoal text-beige flex items-center justify-center text-[10px] font-bold flex-shrink-0">
                          {r.author[0]}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold">{r.author}</span>
                            <span className="text-[10px] text-muted-foreground">
                              {new Date(r.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className="text-xs font-serif-content mt-0.5">{r.content}</p>
                        </div>
                      </div>
                    ))}

                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Write a reply..."
                        value={replyText}
                        onChange={e => setReplyText(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleReply(msg.id)}
                        className="input-field flex-1 text-sm"
                      />
                      <button onClick={() => handleReply(msg.id)} className="btn-emerald rounded-md text-xs">Reply</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )})
        )}
      </div>

      {/* Input */}
      <div className="border-t border-border pt-3">
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Type a message..."
            value={newMsg}
            onChange={e => setNewMsg(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSend()}
            className="input-field flex-1"
          />
          <button onClick={handleSend} className="btn-emerald rounded-md">Send</button>
        </div>
      </div>

      {suggestedTask && (
        <AiTaskSuggestionModal
          isOpen={Boolean(suggestedTask)}
          onClose={() => setSuggestedTask(null)}
          initialTask={suggestedTask.task}
          messageText={suggestedTask.text}
        />
      )}
    </div>
  );
}
