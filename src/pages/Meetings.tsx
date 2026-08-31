import { api } from '@/lib/api';
import { useApp } from '@/stores/appStore';
import { useEffect, useState } from 'react';
import { openSplitMeetingWindow } from '@/lib/meetings';
import MeetingMemoryList from '@/components/meetings/MeetingMemoryList';

export default function Meetings() {
  const { meetings, addMeeting, deleteMeeting } = useApp();
  const [activeTab, setActiveTab] = useState<'memory' | 'scheduled'>('memory');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    title: '',
    date: '',
    time: '',
    duration: 30,
    description: '',
    attendees: [] as string[],
    status: 'upcoming' as const,
  });
  const [googleConnected, setGoogleConnected] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/integrations/google/status')
      .then(res => setGoogleConnected(Boolean(res?.connected)))
      .catch(() => setGoogleConnected(false));
  }, []);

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

  const upcoming = meetings.filter(m => m.status === 'upcoming');
  const completed = meetings.filter(m => m.status === 'completed');

  const handleCreate = () => {
    if (!form.title.trim() || !form.date || !form.time || !form.duration) return;
    if (!googleConnected) {
      setError('Connect Google Calendar to schedule meetings with Meet links.');
      return;
    }
    if (form.attendees.length === 0) {
      setError('Add at least one participant email.');
      return;
    }
    setError('');
    addMeeting({ ...form, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone });
    setCreating(false);
    setForm({ title: '', date: '', time: '', duration: 30, description: '', attendees: [], status: 'upcoming' });
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <span>📹</span>
            <span>Meetings & Intelligence</span>
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Capture, schedule, and explore permanent historical meeting memory.
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 bg-secondary/50 p-1 rounded-lg border border-border">
          <button
            onClick={() => setActiveTab('memory')}
            className={`text-xs px-3.5 py-1.5 rounded-md font-semibold transition-all ${
              activeTab === 'memory'
                ? 'bg-emerald text-white shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            🧠 Historical Meeting Memory
          </button>
          <button
            onClick={() => setActiveTab('scheduled')}
            className={`text-xs px-3.5 py-1.5 rounded-md font-semibold transition-all ${
              activeTab === 'scheduled'
                ? 'bg-emerald text-white shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            📅 Live & Scheduled ({upcoming.length})
          </button>
        </div>
      </div>

      {/* Tab 1: Historical Meeting Memory */}
      {activeTab === 'memory' && (
        <div className="animate-fade-in">
          <MeetingMemoryList />
        </div>
      )}

      {/* Tab 2: Live & Scheduled Meetings */}
      {activeTab === 'scheduled' && (
        <div className="max-w-3xl space-y-6 animate-fade-in">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Upcoming Schedule</h2>
            <div className="flex items-center gap-2">
              {!googleConnected && (
                <button
                  onClick={async () => {
                    const res = await api.get('/integrations/google/connect');
                    if (res?.url) window.location.href = res.url;
                  }}
                  className="px-3 py-1.5 text-xs border border-border rounded-md hover:bg-secondary transition-colors"
                >
                  Connect Google
                </button>
              )}
              <button onClick={() => setCreating(true)} className="btn-emerald text-xs rounded-md">
                Schedule Meeting
              </button>
            </div>
          </div>

      {creating && (
        <div className="content-card rounded-md p-6 mb-6">
          <h2 className="text-lg font-bold mb-4">Schedule Meeting</h2>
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

              {/* Selected Attendees Badges */}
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
              <button onClick={handleCreate} className="btn-emerald rounded-md">Schedule</button>
              <button onClick={() => setCreating(false)} className="px-4 py-2.5 text-sm border border-border rounded-md hover:bg-secondary transition-colors">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {upcoming.length > 0 && (
        <section className="mb-8">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-4">Upcoming</h2>
          <div className="space-y-2">
            {upcoming.map(m => (
              <div key={m.id} className="content-card rounded-md p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-semibold">{m.title}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{m.date} at {m.time}{m.duration ? ` · ${m.duration}m` : ''}</p>
                    {(m.description || m.notes) && (
                      <p className="text-xs text-muted-foreground mt-2 font-serif-content">{m.description || m.notes}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{m.attendees.join(', ')}</span>
                    <button
                      className="btn-emerald rounded-md text-xs px-3 py-1"
                      disabled={!m.meetLink}
                      onClick={() => openSplitMeetingWindow({ meetingId: m.id, meetingTitle: m.title, meetLink: m.meetLink })}
                    >
                      Join
                    </button>
                    <button
                      className="px-3 py-1 text-xs border border-border rounded-md hover:bg-secondary transition-colors text-red-600"
                      onClick={() => deleteMeeting(m.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {completed.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-4">Completed</h2>
          <div className="space-y-2">
            {completed.map(m => (
              <div key={m.id} className="content-card rounded-md p-4 opacity-70">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-semibold">{m.title}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{m.date} at {m.time}{m.duration ? ` · ${m.duration}m` : ''}</p>
                    {(m.description || m.notes) && (
                      <p className="text-xs text-muted-foreground mt-2 font-serif-content">{m.description || m.notes}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{m.attendees.join(', ')}</span>
                    <button
                      className="px-3 py-1 text-xs border border-border rounded-md hover:bg-secondary transition-colors text-red-600"
                      onClick={() => deleteMeeting(m.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
        </div>
      )}
    </div>
  );
}
