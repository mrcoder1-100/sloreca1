import { useState } from 'react';
import { useApp } from '@/stores/appStore';

export type ExtractedTask = {
  title: string;
  description?: string;
  assignee?: string;
  deadline?: string;
  priority?: 'low' | 'medium' | 'high';
  projectId?: string;
};

export default function AiTaskSuggestionModal({
  isOpen,
  onClose,
  initialTask,
  messageText,
}: {
  isOpen: boolean;
  onClose: () => void;
  initialTask: ExtractedTask;
  messageText?: string;
}) {
  const { projects, addTask, currentUser } = useApp();
  const [projectId, setProjectId] = useState(initialTask.projectId || projects[0]?.id || 'p1');
  const [title, setTitle] = useState(initialTask.title || '');
  const [description, setDescription] = useState(initialTask.description || messageText || '');
  const [assignee, setAssignee] = useState(initialTask.assignee || currentUser);
  const [status, setStatus] = useState<'backlog' | 'todo' | 'in-progress' | 'done'>('todo');
  const [saved, setSaved] = useState(false);

  if (!isOpen) return null;

  const handleCreate = () => {
    if (!title.trim() || !projectId) return;
    addTask({
      projectId,
      title: title.trim(),
      description: description.trim(),
      assignee,
      status,
    });
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      onClose();
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-background border border-border rounded-xl shadow-2xl w-full max-w-lg p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <span className="text-emerald text-base font-bold">✨</span>
            <h3 className="text-sm font-bold">AI Extracted Task</h3>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-sm">✕</button>
        </div>

        {messageText && (
          <div className="p-2.5 rounded-md bg-secondary/50 border border-border/60 text-xs">
            <span className="text-muted-foreground font-semibold">From Message: </span>
            <span className="italic font-serif-content">"{messageText}"</span>
          </div>
        )}

        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1 block">Project</label>
            <select
              value={projectId}
              onChange={e => setProjectId(e.target.value)}
              className="input-field w-full text-sm"
            >
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1 block">Task Title</label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="input-field w-full text-sm font-medium"
              placeholder="Task title"
            />
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1 block">Description</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="input-field w-full text-xs font-serif-content"
              rows={3}
              placeholder="Task description / context"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1 block">Assignee</label>
              <input
                type="text"
                value={assignee}
                onChange={e => setAssignee(e.target.value)}
                className="input-field w-full text-xs"
                placeholder="Assignee name"
              />
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1 block">Initial Kanban Column</label>
              <select
                value={status}
                onChange={e => setStatus(e.target.value as any)}
                className="input-field w-full text-xs"
              >
                <option value="todo">To Do</option>
                <option value="backlog">Backlog</option>
                <option value="in-progress">In Progress</option>
              </select>
            </div>
          </div>
        </div>

        {saved && (
          <div className="p-2.5 rounded bg-emerald/10 text-emerald text-xs font-semibold text-center animate-fade-in">
            ✓ Task successfully added to Kanban!
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-border">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs border border-border rounded-md hover:bg-secondary transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleCreate}
            disabled={!title.trim() || saved}
            className="btn-emerald rounded-md px-5 text-xs font-semibold disabled:opacity-50"
          >
            Add to Kanban Board
          </button>
        </div>
      </div>
    </div>
  );
}
