import { useEffect, useMemo, useState } from 'react';
import { useApp } from '@/stores/appStore';
import { api } from '@/lib/api';
import { openSplitMeetingWindow } from '@/lib/meetings';

export default function MeetingsView({ channelId }: { channelId: string }) {
  const { meetings, addMeeting, deleteMeeting, channels } = useApp();
  const channel = channels.find(c => c.id === channelId);
  const channelMeetings = meetings.filter(m => m.channelId === channelId);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    title: '',
    date: '',
    time: '',
    duration: 30,
    description: '',
    attendees: [] as string[],
  });
  const [googleConnected, setGoogleConnected] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/integrations/google/status')
      .then(res => setGoogleConnected(Boolean(res?.connected)))
      .catch(() => setGoogleConnected(false));
  }, []);

  useEffect(() => {
    if (channel?.members?.length && form.attendees.length === 0) {
      setForm(f => ({ ...f, attendees: channel.members }));
    }
  }, [channel?.members, form.attendees.length]);

  const orderedAttendees = useMemo(() => {
    if (!channel?.members) return [];
    return [...channel.members].sort();
  }, [channel?.members]);

  const [customEmail, setCustomEmail] = useState('');

  const handleAddCustomEmail = () => {
    const email = customEmail.trim();
    if (!email) return;
    if (!email.includes('@') || !email.includes('.')) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    if (!form.attendees.includes(email)) {
      setForm(f => ({ ...f, attendees: [...f.attendees, email] }));
    }
    setCustomEmail('');
  };

  const handleRemoveAttendee = (email: string) => {
    setForm(f => ({ ...f, attendees: f.attendees.filter(a => a !== email) }));
  };

  const handleCreate = () => {
    if (!form.title.trim() || !form.date || !form.time || !form.duration) return;
    if (!googleConnected) {
      setError('Connect Google Calendar to schedule meetings with Meet links.');
      return;
    }
    if (form.attendees.length === 0) {
      setError('Select or add at least one participant email.');
      return;
    }
    setError('');
    addMeeting({
      ...form,
      channelId,
      notes: '',
      status: 'upcoming',
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
    setCreating(false);
    setForm({ title: '', date: '', time: '', duration: 30, description: '', attendees: channel?.members || [] });
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Channel Meetings</h2>
        <div className="flex items-center gap-2">
          {!googleConnected && (
            <button
              onClick={async () => {
                const res = await api.get('/integrations/google/connect');
                if (res?.url) window.location.href = res.url;
              }}
              className="px-3 py-2 text-xs border border-border rounded-md hover:bg-secondary transition-colors"
            >
              Connect Google
            </button>
          )}
          <button onClick={() => setCreating(true)} className="btn-emerald rounded-md text-xs">Schedule Meeting</button>
        </div>
      </div>

      {creating && (
        <div className="content-card rounded-md p-5 mb-5 space-y-4">
          <div className="space-y-3">
            <input type="text" placeholder="Meeting title" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className="input-field" />
            <div className="flex gap-3">
              <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} className="input-field flex-1" />
              <input type="time" value={form.time} onChange={e => setForm(f => ({ ...f, time: e.target.value }))} className="input-field flex-1" />
            </div>
            <input
              type="number"
              min={5}
              step={5}
              value={form.duration}
              onChange={e => setForm(f => ({ ...f, duration: Number(e.target.value) }))}
              className="input-field"
              placeholder="Duration (minutes)"
            />
            <textarea placeholder="Meeting description" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className="input-field" rows={3} />
            
            {/* Participants Section */}
            <div className="space-y-2 pt-2 border-t border-border/60">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Participants</p>
                <span className="text-xs text-muted-foreground">{form.attendees.length} added</span>
              </div>

              {/* Add Custom Email Input */}
              <div className="flex gap-2">
                <input
                  type="email"
                  value={customEmail}
                  onChange={e => { setCustomEmail(e.target.value); setError(''); }}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddCustomEmail(); } }}
                  placeholder="Add participant by email (e.g. colleague@gmail.com)"
                  className="input-field flex-1 text-xs"
                />
                <button
                  type="button"
                  onClick={handleAddCustomEmail}
                  className="btn-emerald text-xs px-3 py-1.5 rounded-md font-semibold shrink-0"
                >
                  + Add Email
                </button>
              </div>

              {/* Selected Attendees List / Badges */}
              {form.attendees.length > 0 && (
                <div className="flex flex-wrap gap-1.5 p-2 rounded-md bg-secondary/40 border border-border">
                  {form.attendees.map(email => (
                    <span
                      key={email}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs bg-emerald/10 border border-emerald/20 text-emerald font-medium"
                    >
                      <span>{email}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveAttendee(email)}
                        className="hover:text-red-500 font-bold ml-1 text-xs"
                        title="Remove participant"
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Quick Select from Channel Members */}
              {orderedAttendees.length > 0 && (
                <div className="pt-1">
                  <p className="text-[11px] font-medium text-muted-foreground mb-1">Quick select channel members:</p>
                  <div className="flex flex-wrap gap-2">
                    {orderedAttendees.map(member => (
                      <label key={member} className="flex items-center gap-1.5 text-xs bg-background px-2.5 py-1 rounded border border-border cursor-pointer hover:bg-secondary transition-colors">
                        <input
                          type="checkbox"
                          checked={form.attendees.includes(member)}
                          onChange={e => {
                            setForm(f => ({
                              ...f,
                              attendees: e.target.checked ? [...f.attendees, member] : f.attendees.filter(a => a !== member),
                            }));
                          }}
                        />
                        <span>{member}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
            {!googleConnected && (
              <div className="flex items-center justify-between p-3 rounded-md bg-amber-500/10 border border-amber-500/20 text-xs">
                <span className="text-amber-700 dark:text-amber-400">Google Calendar is not connected yet. Connect your account to enable Google Meet links.</span>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await api.get('/integrations/google/connect');
                    if (res?.url) window.location.href = res.url;
                  }}
                  className="px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-700 text-white font-medium transition-colors shrink-0 ml-2"
                >
                  Connect Google
                </button>
              </div>
            )}
            {error && <p className="text-xs text-red-600">{error}</p>}
            <div className="flex gap-2">
              <button onClick={handleCreate} className="btn-emerald rounded-md text-xs">Schedule</button>
              <button onClick={() => setCreating(false)} className="px-3 py-2 text-xs border border-border rounded-md hover:bg-secondary transition-colors">Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {channelMeetings.map(m => (
          <div key={m.id} className="content-card rounded-md p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium">{m.title}</h3>
                <p className="text-xs text-muted-foreground">{m.date} at {m.time}{m.duration ? ` · ${m.duration}m` : ''}</p>
              </div>
              <div className="flex items-center gap-2">
                {m.status === 'upcoming' && (
                <button
                  className="btn-emerald rounded-md text-xs px-3 py-1"
                  disabled={!m.meetLink}
                  onClick={() => openSplitMeetingWindow({ meetingId: m.id, meetingTitle: m.title, meetLink: m.meetLink })}
                >
                  Join
                </button>
              )}
                <button
                  className="px-3 py-1 text-xs border border-border rounded-md hover:bg-secondary transition-colors text-red-600"
                  onClick={() => deleteMeeting(m.id)}
                >
                  Delete
                </button>
              </div>
            </div>
            {(m.description || m.notes) && (
              <p className="text-xs text-muted-foreground mt-2 font-serif-content">{m.description || m.notes}</p>
            )}
          </div>
        ))}
        {channelMeetings.length === 0 && !creating && (
          <p className="text-sm text-muted-foreground text-center py-8">No meetings scheduled.</p>
        )}
      </div>
    </div>
  );
}
