import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { useApp } from '@/stores/appStore';

type Topic = {
  id: string;
  title: string;
  startTimestamp: string;
  endTimestamp: string;
  startSeconds: number;
  endSeconds: number;
  durationStr: string;
  summary: string[];
};

type Decision = {
  id: string;
  text: string;
  timestamp: string;
  seconds: number;
};

type ActionItem = {
  id: string;
  task: string;
  assignee: string | null;
  deadline: string | null;
  priority: 'low' | 'medium' | 'high';
  timestamp: string;
  seconds: number;
  pushedToKanban?: boolean;
};

type MeetingMemory = {
  id: string;
  meetingId: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  duration: string;
  durationSeconds: number;
  projectId: string;
  channelId: string;
  participants: string[];
  recordingUrl: string;
  summaryOverview: string;
  topics: Topic[];
  decisions: Decision[];
  actionItems: ActionItem[];
  transcript: string;
  createdAt: string;
};

export default function MeetingMemoryDetail() {
  const { memoryId } = useParams<{ memoryId: string }>();
  const navigate = useNavigate();
  const { projects } = useApp();

  const [memory, setMemory] = useState<MeetingMemory | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentTime, setCurrentTime] = useState(0);
  const [activeTopicId, setActiveTopicId] = useState<string | null>(null);
  const [transcriptSearch, setTranscriptSearch] = useState('');
  const [pushingTask, setPushingTask] = useState<Record<string, boolean>>({});
  const [pushedTasks, setPushedTasks] = useState<Record<string, boolean>>({});

  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!memoryId) return;
    setLoading(true);
    api.get(`/meetings/memory/${memoryId}`)
      .then((data: MeetingMemory) => {
        setMemory(data);
        // Initialize pushed tasks map
        const pushedMap: Record<string, boolean> = {};
        (data.actionItems || []).forEach(a => {
          if (a.pushedToKanban) pushedMap[a.id] = true;
        });
        setPushedTasks(pushedMap);
      })
      .catch((err: any) => setError(err?.message || 'Failed to load meeting memory'))
      .finally(() => setLoading(false));
  }, [memoryId]);

  // Track video playback time and highlight current topic
  const handleTimeUpdate = () => {
    if (!videoRef.current || !memory) return;
    const curr = videoRef.current.currentTime;
    setCurrentTime(curr);

    const active = memory.topics.find(
      t => curr >= t.startSeconds && curr <= t.endSeconds
    );
    if (active) {
      setActiveTopicId(active.id);
    }
  };

  // Jump player directly to timestamp seconds
  const seekTo = (seconds: number) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = seconds;
    videoRef.current.play().catch(() => {});
  };

  const handlePushToKanban = async (action: ActionItem) => {
    if (!memory) return;
    setPushingTask(prev => ({ ...prev, [action.id]: true }));
    try {
      await api.post('/meetings/memory/push-to-kanban', {
        memoryId: memory.id,
        actionItemId: action.id,
        projectId: memory.projectId,
      });
      setPushedTasks(prev => ({ ...prev, [action.id]: true }));
    } catch (err: any) {
      alert('Error pushing task to Kanban: ' + (err?.message || 'Server error'));
    } finally {
      setPushingTask(prev => ({ ...prev, [action.id]: false }));
    }
  };

  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
        <div className="w-8 h-8 rounded-full border-2 border-emerald border-t-transparent animate-spin" />
        <p className="text-xs text-muted-foreground">Retrieving organizational meeting memory...</p>
      </div>
    );
  }

  if (error || !memory) {
    return (
      <div className="text-center py-20">
        <p className="text-sm text-red-600 mb-4">{error || 'Meeting memory record not found'}</p>
        <button onClick={() => navigate('/meetings')} className="btn-emerald text-xs px-4 py-2 rounded-md">
          ← Back to Meetings
        </button>
      </div>
    );
  }

  const projectObj = projects.find(p => p.id === memory.projectId);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-fade-in">
      {/* Header & Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
            <Link to="/meetings" className="hover:text-foreground">Meetings</Link>
            <span>/</span>
            <span className="text-emerald font-semibold">Historical Memory Record</span>
            {projectObj && (
              <>
                <span>/</span>
                <span className="bg-secondary px-2 py-0.5 rounded text-[11px] font-medium">{projectObj.name}</span>
              </>
            )}
          </div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <span>🧠</span>
            <span>{memory.title}</span>
          </h1>
          <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-muted-foreground">
            <span>📅 {memory.date}</span>
            <span>•</span>
            <span>⏱️ {memory.duration}</span>
            <span>•</span>
            <span>👥 {memory.participants.length} Participants</span>
            <span>•</span>
            <span className="text-emerald font-medium">✓ Permanent Record Verified</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={() => navigate('/meetings')} className="px-3 py-1.5 text-xs rounded border border-border hover:bg-secondary transition-colors">
            ← Back to All Meetings
          </button>
        </div>
      </div>

      {/* Participants Bar */}
      <div className="flex items-center gap-2 flex-wrap text-xs p-3 rounded-lg bg-secondary/30 border border-border">
        <span className="font-semibold text-muted-foreground">Participants:</span>
        {memory.participants.map((p, i) => (
          <span key={i} className="px-2 py-0.5 rounded bg-background border border-border font-medium">
            {p}
          </span>
        ))}
      </div>

      {/* Main Grid: Player & Timeline (Left) + Decisions & Action Items (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Video Player & Time-Indexed Topics (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Recording Player Card */}
          <div className="content-card rounded-xl overflow-hidden border-border bg-charcoal shadow-lg">
            <div className="p-3 bg-secondary/80 border-b border-border flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                <span className="font-bold uppercase tracking-wider">Original Meeting Recording</span>
              </div>
              <span className="font-mono text-emerald text-xs">
                {formatSeconds(currentTime)} / {memory.duration}
              </span>
            </div>

            <div className="relative aspect-video bg-black flex items-center justify-center">
              <video
                ref={videoRef}
                src={memory.recordingUrl}
                controls
                onTimeUpdate={handleTimeUpdate}
                className="w-full h-full object-contain"
              />
            </div>
          </div>

          {/* AI Executive Summary Overview */}
          <div className="content-card rounded-xl p-5 border-emerald/30 bg-emerald/5 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald flex items-center gap-1.5">
              <span>✨</span> Executive Meeting Overview
            </h3>
            <p className="text-xs font-serif-content leading-relaxed text-foreground whitespace-pre-wrap">
              {memory.summaryOverview}
            </p>
          </div>

          {/* Time-Indexed Topic Timeline */}
          <div className="content-card rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  ⏱️ Time-Indexed Topic Timeline
                </h3>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Click any topic timestamp to jump the recording directly to that exact moment.
                </p>
              </div>
              <span className="text-xs font-medium text-muted-foreground">{memory.topics.length} Chapters</span>
            </div>

            <div className="space-y-3 relative before:absolute before:inset-0 before:left-3.5 before:w-0.5 before:bg-border">
              {memory.topics.map((topic, index) => {
                const isActive = activeTopicId === topic.id;
                return (
                  <div
                    key={topic.id}
                    className={`relative pl-8 transition-all group ${
                      isActive ? 'scale-[1.01]' : ''
                    }`}
                  >
                    {/* Timeline Node dot */}
                    <div
                      onClick={() => seekTo(topic.startSeconds)}
                      className={`absolute left-2 top-3 w-3.5 h-3.5 rounded-full border-2 cursor-pointer transition-all ${
                        isActive
                          ? 'bg-emerald border-emerald ring-4 ring-emerald/20'
                          : 'bg-background border-muted-foreground group-hover:border-emerald'
                      }`}
                    />

                    {/* Topic Card */}
                    <div
                      className={`p-4 rounded-lg border transition-all ${
                        isActive
                          ? 'bg-emerald/10 border-emerald/40 shadow-md'
                          : 'bg-secondary/20 border-border hover:border-emerald/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <button
                          onClick={() => seekTo(topic.startSeconds)}
                          className="text-left font-bold text-xs hover:text-emerald transition-colors flex items-center gap-1.5"
                        >
                          <span className="text-muted-foreground font-normal">{index + 1}.</span>
                          <span>{topic.title}</span>
                        </button>
                        <button
                          onClick={() => seekTo(topic.startSeconds)}
                          className="px-2 py-0.5 rounded bg-emerald text-white text-[11px] font-mono font-semibold hover:bg-emerald/90 transition-all shrink-0 flex items-center gap-1"
                          title="Jump recording to this timestamp"
                        >
                          <span>▶</span>
                          <span>{topic.startTimestamp}</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-muted-foreground mb-2 font-mono">
                        <span>{topic.startTimestamp} – {topic.endTimestamp}</span>
                        <span>•</span>
                        <span>Duration: {topic.durationStr}</span>
                      </div>

                      <ul className="space-y-1">
                        {topic.summary.map((pt, pIdx) => (
                          <li key={pIdx} className="text-xs text-muted-foreground flex items-start gap-1.5">
                            <span className="text-emerald mt-0.5">•</span>
                            <span className="font-serif-content leading-relaxed">{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Sidebar: Key Decisions & Action Items (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Key Decisions Card */}
          <div className="content-card rounded-xl p-5 space-y-3.5 border-amber-500/20 bg-amber-500/5">
            <div className="flex items-center justify-between border-b border-amber-500/20 pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-600 flex items-center gap-1.5">
                <span>🎯</span> Key Decisions Made ({memory.decisions.length})
              </h3>
            </div>

            {memory.decisions.length === 0 ? (
              <p className="text-xs text-muted-foreground">No specific decisions logged.</p>
            ) : (
              <div className="space-y-2.5">
                {memory.decisions.map(dec => (
                  <div
                    key={dec.id}
                    className="p-3 rounded-lg bg-background border border-amber-500/20 space-y-2 shadow-sm"
                  >
                    <p className="text-xs font-serif-content font-medium text-foreground leading-relaxed">
                      {dec.text}
                    </p>
                    <div className="flex items-center justify-between pt-1 border-t border-border/40 text-[11px]">
                      <span className="text-muted-foreground">Decided at:</span>
                      <button
                        onClick={() => seekTo(dec.seconds)}
                        className="font-mono text-amber-600 hover:underline flex items-center gap-1 font-semibold"
                      >
                        <span>▶ {dec.timestamp}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Action Items → Kanban Integration Card */}
          <div className="content-card rounded-xl p-5 space-y-3.5 border-emerald/30">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald flex items-center gap-1.5">
                <span>📋</span> Action Items → Kanban ({memory.actionItems.length})
              </h3>
            </div>

            {memory.actionItems.length === 0 ? (
              <p className="text-xs text-muted-foreground">No action items extracted.</p>
            ) : (
              <div className="space-y-3">
                {memory.actionItems.map(act => (
                  <div
                    key={act.id}
                    className="p-3.5 rounded-lg bg-secondary/30 border border-border space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-medium text-foreground">{act.task}</p>
                      <button
                        onClick={() => seekTo(act.seconds)}
                        className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-secondary text-muted-foreground hover:text-emerald hover:bg-emerald/10 shrink-0 font-semibold"
                        title="Jump to where this task was discussed"
                      >
                        ▶ {act.timestamp}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground pt-1 border-t border-border/50">
                      <div>
                        {act.assignee && <span className="font-semibold text-foreground">👤 {act.assignee}</span>}
                        {act.deadline && <span className="ml-2">📅 {act.deadline}</span>}
                      </div>

                      <button
                        onClick={() => handlePushToKanban(act)}
                        disabled={pushedTasks[act.id] || pushingTask[act.id]}
                        className={`text-[11px] px-2.5 py-1 rounded font-semibold transition-all ${
                          pushedTasks[act.id]
                            ? 'bg-emerald/20 text-emerald cursor-default'
                            : 'btn-emerald hover:scale-105'
                        }`}
                      >
                        {pushedTasks[act.id] ? '✓ In Kanban' : pushingTask[act.id] ? 'Pushing...' : '+ Push to Kanban'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Historical Meta Card */}
          <div className="content-card rounded-xl p-4 space-y-2 text-xs text-muted-foreground">
            <h4 className="font-bold uppercase tracking-wider text-[11px] text-foreground">🏛️ Organizational Context</h4>
            <p>This meeting memory is permanently indexed in SLORECA's historical database and connected to project milestones.</p>
            <div className="pt-2 text-[11px] space-y-1">
              <div>Record ID: <span className="font-mono">{memory.id}</span></div>
              <div>Captured On: <span>{new Date(memory.createdAt).toLocaleString()}</span></div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section: Full Searchable Transcript */}
      <div className="content-card rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-3">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
              <span>📜</span> Complete Searchable Transcript
            </h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Full speech-to-text record with speaker preservation and clickable timestamps.
            </p>
          </div>

          <div className="w-64">
            <input
              type="text"
              placeholder="Search in transcript..."
              value={transcriptSearch}
              onChange={e => setTranscriptSearch(e.target.value)}
              className="input-field text-xs w-full py-1.5"
            />
          </div>
        </div>

        <div className="max-h-96 overflow-y-auto space-y-2 font-serif-content text-xs leading-relaxed p-4 rounded-lg bg-secondary/20 border border-border">
          {memory.transcript.split('\n').filter(Boolean).map((line, idx) => {
            const isMatch = transcriptSearch && line.toLowerCase().includes(transcriptSearch.toLowerCase());
            
            // Extract timestamp if line starts with [00:00]
            const timeMatch = line.match(/^\[([0-9:]+)\]/);
            const timeCode = timeMatch ? timeMatch[1] : null;
            const content = timeMatch ? line.slice(timeMatch[0].length).trim() : line;

            return (
              <div
                key={idx}
                className={`p-2 rounded transition-colors flex items-start gap-2 ${
                  isMatch ? 'bg-amber-500/20 font-medium' : 'hover:bg-secondary/60'
                }`}
              >
                {timeCode && (
                  <button
                    onClick={() => {
                      const parts = timeCode.split(':').map(Number);
                      const sec = parts.length === 3 ? parts[0]*3600 + parts[1]*60 + parts[2] : parts[0]*60 + parts[1];
                      seekTo(sec);
                    }}
                    className="font-mono text-[10px] text-emerald hover:underline font-bold shrink-0 bg-background px-1.5 py-0.5 rounded border border-border"
                  >
                    ▶ {timeCode}
                  </button>
                )}
                <span className="flex-1 text-foreground">{content}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
