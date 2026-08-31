import { Link } from 'react-router-dom';
import { useApp } from '@/stores/appStore';
import CreateChannelPanel from '@/components/CreateChannelPanel';
import { useState } from 'react';

export default function Channels() {
  const { channels, updateChannel, deleteChannel } = useApp();
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', description: '' });

  const startEdit = (id: string, name: string, description: string) => {
    setEditingId(id);
    setForm({ name, description });
  };

  const saveEdit = () => {
    if (!editingId || !form.name.trim()) return;
    updateChannel(editingId, { name: form.name.trim(), description: form.description.trim() });
    setEditingId(null);
  };

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Channels</h1>
          <p className="text-muted-foreground mt-1">{channels.length} active channels</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-emerald rounded-md">
          Create New Channel
        </button>
      </div>

      <div className="space-y-1">
        {channels.map(ch => (
          <div
            key={ch.id}
            className={`content-card rounded-md flex items-center justify-between p-4 hover:bg-secondary transition-colors ${ch.isNew ? 'animate-pulse-emerald' : ''}`}
          >
            {editingId === ch.id ? (
              <div className="flex-1 space-y-2">
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  className="input-field"
                  placeholder="Channel name"
                />
                <textarea
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  className="input-field"
                  rows={2}
                  placeholder="Description"
                />
                <div className="flex gap-2">
                  <button onClick={saveEdit} className="btn-emerald rounded-md text-xs px-3 py-1.5">Save</button>
                  <button onClick={() => setEditingId(null)} className="px-3 py-1.5 text-xs border border-border rounded-md hover:bg-secondary transition-colors">Cancel</button>
                </div>
              </div>
            ) : (
              <>
                <Link to={`/channels/${ch.id}`} className="flex-1 min-w-0">
                  <div>
                    <span className="text-sm font-semibold">#{ch.name}</span>
                    <p className="text-xs text-muted-foreground mt-0.5">{ch.description}</p>
                  </div>
                </Link>
                <div className="text-right mr-4">
                  <span className="text-xs text-muted-foreground">{ch.members.length} members</span>
                  <p className="text-xs text-muted-foreground">Created {ch.createdAt}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => startEdit(ch.id, ch.name, ch.description)} className="px-3 py-1.5 text-xs border border-border rounded-md hover:bg-secondary transition-colors">Edit</button>
                  <button
                    onClick={() => deleteChannel(ch.id)}
                    className="px-3 py-1.5 text-xs border border-border rounded-md hover:bg-secondary transition-colors text-red-600"
                  >
                    Delete
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      <CreateChannelPanel open={showCreate} onClose={() => setShowCreate(false)} />
    </div>
  );
}
