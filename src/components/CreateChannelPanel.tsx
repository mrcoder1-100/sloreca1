import { useState } from 'react';
import { useApp } from '@/stores/appStore';
import { useNavigate } from 'react-router-dom';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function CreateChannelPanel({ open, onClose }: Props) {
  const { addChannel } = useApp();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [emails, setEmails] = useState('');
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSubmit = async () => {
    if (!name.trim()) return;
    if (saving) return;
    setSaving(true);
    const invites = emails.split(',').map(e => e.trim()).filter(Boolean);
    const members = ['you@sloreca.com', ...invites];
    const newChannel = await addChannel({ name, description, members, invites });
    setName('');
    setDescription('');
    setEmails('');
    onClose();
    navigate(`/channels/${newChannel.id}`);
    setSaving(false);
  };

  return (
    <>
      <div className="fixed inset-0 panel-overlay z-40 animate-fade-in" onClick={onClose} />
      <div className="fixed right-0 top-0 bottom-0 w-full max-w-md panel-slide z-50 animate-slide-in-right flex flex-col">
        <div className="p-6 border-b" style={{ borderColor: 'hsl(0,0%,20%)' }}>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold" style={{ color: 'hsl(38,33%,93%)' }}>Create New Channel</h2>
            <button onClick={onClose} className="text-sm" style={{ color: 'hsl(38,20%,60%)' }}>✕</button>
          </div>
          <p className="text-sm mt-1" style={{ color: 'hsl(38,20%,60%)' }}>Create a dedicated workspace for your team.</p>
        </div>

        <div className="flex-1 p-6 space-y-5">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'hsl(38,20%,60%)' }}>Channel Name</label>
            <input
              type="text"
              placeholder="e.g. product-launch"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full mt-2 px-3 py-2.5 text-sm rounded-md border-0 focus:ring-2 focus:ring-copper"
              style={{ background: 'hsl(0,0%,18%)', color: 'hsl(38,33%,93%)' }}
              autoFocus
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'hsl(38,20%,60%)' }}>Description</label>
            <textarea
              placeholder="What is this channel about?"
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={3}
              className="w-full mt-2 px-3 py-2.5 text-sm rounded-md border-0 focus:ring-2 focus:ring-copper"
              style={{ background: 'hsl(0,0%,18%)', color: 'hsl(38,33%,93%)' }}
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'hsl(38,20%,60%)' }}>Invite Members</label>
            <input
              type="text"
              placeholder="Enter email addresses, separated by commas"
              value={emails}
              onChange={e => setEmails(e.target.value)}
              className="w-full mt-2 px-3 py-2.5 text-sm rounded-md border-0 focus:ring-2 focus:ring-copper"
              style={{ background: 'hsl(0,0%,18%)', color: 'hsl(38,33%,93%)' }}
            />
            <p className="text-xs mt-1.5" style={{ color: 'hsl(38,20%,50%)' }}>Only invited members will have direct access. Others can request to join.</p>
          </div>
        </div>

        <div className="p-6 border-t" style={{ borderColor: 'hsl(0,0%,20%)' }}>
          <button
            onClick={handleSubmit}
            disabled={!name.trim() || saving}
            className="w-full btn-emerald rounded-md disabled:opacity-40"
          >
            {saving ? 'Creating…' : 'Create Channel'}
          </button>
        </div>
      </div>
    </>
  );
}
