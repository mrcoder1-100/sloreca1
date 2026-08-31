import { useState } from 'react';
import { useApp } from '@/stores/appStore';

export default function DocsView({ channelId }: { channelId: string }) {
  const { docs, addDoc, currentUser } = useApp();
  const channelDocs = docs.filter(d => d.channelId === channelId);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', content: '' });

  const handleSave = () => {
    if (!form.title.trim()) return;
    addDoc({ channelId, title: form.title, content: form.content, author: currentUser });
    setCreating(false);
    setForm({ title: '', content: '' });
  };

  const editDoc = docs.find(d => d.id === editing);

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{channelDocs.length} Documents</h2>
        <button onClick={() => { setCreating(true); setEditing(null); }} className="btn-emerald rounded-md text-xs">
          New Document
        </button>
      </div>

      {creating && (
        <div className="content-card rounded-md p-5 mb-5">
          <div className="space-y-3">
            <input type="text" placeholder="Document title" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className="input-field" />
            <textarea placeholder="Write your content..." value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} className="input-field font-serif-content min-h-[160px]" rows={8} />
            <div className="flex gap-2">
              <button onClick={handleSave} className="btn-emerald rounded-md text-xs">Save Document</button>
              <button onClick={() => setCreating(false)} className="px-3 py-2 text-xs border border-border rounded-md hover:bg-secondary transition-colors">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {editing && editDoc && (
        <div className="content-card rounded-md p-5 mb-5">
          <h3 className="text-sm font-bold mb-2">{editDoc.title}</h3>
          <p className="text-xs text-muted-foreground mb-1">by {editDoc.author} · Updated {editDoc.updatedAt}</p>
          <div className="font-serif-content text-sm mt-3 whitespace-pre-wrap">{editDoc.content}</div>
          <button onClick={() => setEditing(null)} className="mt-4 text-xs text-emerald hover:text-emerald-light">Close</button>
        </div>
      )}

      <div className="space-y-2">
        {channelDocs.map(doc => (
          <div
            key={doc.id}
            onClick={() => setEditing(doc.id)}
            className="content-card rounded-md p-4 cursor-pointer hover:bg-secondary transition-colors"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">{doc.title}</h3>
              <span className="text-xs text-muted-foreground">{doc.updatedAt}</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">{doc.author}</p>
          </div>
        ))}
        {channelDocs.length === 0 && !creating && (
          <p className="text-sm text-muted-foreground text-center py-8">No documents yet.</p>
        )}
      </div>
    </div>
  );
}
