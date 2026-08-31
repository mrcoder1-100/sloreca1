import { useEffect, useMemo, useState, useRef } from 'react';
import { api } from '@/lib/api';
import { useApp } from '@/stores/appStore';

type SubPoint = {
  id: string;
  text: string;
  checked: boolean;
  important: boolean;
};

type Point = {
  id: string;
  text: string;
  checked: boolean;
  important: boolean;
  expanded: boolean;
  subPoints: SubPoint[];
};

type ActionItem = {
  id: string;
  text: string;
  done: boolean;
  important: boolean;
};

type AiMeetingSummary = {
  summary: string;
  keyPoints: string[];
  decisions: string[];
  actionItems: Array<{
    task: string;
    assignee?: string | null;
    deadline?: string | null;
    priority?: string;
  }>;
  risks: string[];
};

type PersistedState = {
  notes: string;
  notesImportant: boolean;
  points: Point[];
  actionItems: ActionItem[];
  aiSummary?: AiMeetingSummary | null;
};

const uid = () => Math.random().toString(36).slice(2, 10);

export default function MeetingAssistantPanel({
  meetingId,
  meetingTitle,
}: {
  meetingId: string;
  meetingTitle: string;
}) {
  const { projects, addTask, currentUser } = useApp();
  const storageKey = useMemo(() => `sloreca_meeting_assistant_${meetingId}`, [meetingId]);
  const [notes, setNotes] = useState('');
  const [notesImportant, setNotesImportant] = useState(false);
  const [points, setPoints] = useState<Point[]>([]);
  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  const [aiSummary, setAiSummary] = useState<AiMeetingSummary | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState(projects[0]?.id || 'p1');
  const [addedTasks, setAddedTasks] = useState<Record<number, boolean>>({});
  const [newPoint, setNewPoint] = useState('');
  const [newAction, setNewAction] = useState('');
  const [editingPointId, setEditingPointId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [editingSub, setEditingSub] = useState<{ pointId: string; subId: string } | null>(null);
  const [editingSubText, setEditingSubText] = useState('');

  useEffect(() => {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as PersistedState;
      setNotes(parsed.notes || '');
      setNotesImportant(Boolean(parsed.notesImportant));
      setPoints(parsed.points || []);
      setActionItems(parsed.actionItems || []);
    } catch {
      // ignore malformed data
    }
  }, [storageKey]);

  useEffect(() => {
    const payload: PersistedState = { notes, notesImportant, points, actionItems };
    localStorage.setItem(storageKey, JSON.stringify(payload));
  }, [notes, notesImportant, points, actionItems, storageKey]);

  const completedPoints = points.reduce((acc, p) => acc + (p.checked ? 1 : 0) + p.subPoints.filter(s => s.checked).length, 0);
  const totalPoints = points.reduce((acc, p) => acc + 1 + p.subPoints.length, 0);

  const addPoint = () => {
    if (!newPoint.trim()) return;
    setPoints(prev => [...prev, { id: `p-${uid()}`, text: newPoint.trim(), checked: false, important: false, expanded: true, subPoints: [] }]);
    setNewPoint('');
  };

  const addSubPoint = (pointId: string, text: string) => {
    if (!text.trim()) return;
    setPoints(prev => prev.map(p => p.id === pointId
      ? { ...p, subPoints: [...p.subPoints, { id: `sp-${uid()}`, text: text.trim(), checked: false, important: false }] }
      : p));
  };

  const togglePoint = (pointId: string) => {
    setPoints(prev => prev.map(p => p.id === pointId ? { ...p, checked: !p.checked } : p));
  };

  const toggleSubPoint = (pointId: string, subId: string) => {
    setPoints(prev => prev.map(p => p.id === pointId
      ? { ...p, subPoints: p.subPoints.map(s => s.id === subId ? { ...s, checked: !s.checked } : s) }
      : p));
  };

  const toggleImportantPoint = (pointId: string) => {
    setPoints(prev => prev.map(p => p.id === pointId ? { ...p, important: !p.important } : p));
  };

  const toggleImportantSub = (pointId: string, subId: string) => {
    setPoints(prev => prev.map(p => p.id === pointId
      ? { ...p, subPoints: p.subPoints.map(s => s.id === subId ? { ...s, important: !s.important } : s) }
      : p));
  };

  const deletePoint = (pointId: string) => {
    setPoints(prev => prev.filter(p => p.id !== pointId));
  };

  const deleteSubPoint = (pointId: string, subId: string) => {
    setPoints(prev => prev.map(p => p.id === pointId
      ? { ...p, subPoints: p.subPoints.filter(s => s.id !== subId) }
      : p));
  };

  const startEditPoint = (pointId: string, text: string) => {
    setEditingPointId(pointId);
    setEditingText(text);
  };

  const saveEditPoint = () => {
    if (!editingPointId) return;
    setPoints(prev => prev.map(p => p.id === editingPointId ? { ...p, text: editingText.trim() || p.text } : p));
    setEditingPointId(null);
    setEditingText('');
  };

  const startEditSub = (pointId: string, subId: string, text: string) => {
    setEditingSub({ pointId, subId });
    setEditingSubText(text);
  };

  const saveEditSub = () => {
    if (!editingSub) return;
    setPoints(prev => prev.map(p => p.id === editingSub.pointId
      ? { ...p, subPoints: p.subPoints.map(s => s.id === editingSub.subId ? { ...s, text: editingSubText.trim() || s.text } : s) }
      : p));
    setEditingSub(null);
    setEditingSubText('');
  };

  const toggleExpand = (pointId: string) => {
    setPoints(prev => prev.map(p => p.id === pointId ? { ...p, expanded: !p.expanded } : p));
  };

  const addActionItem = () => {
    if (!newAction.trim()) return;
    setActionItems(prev => [...prev, { id: `a-${uid()}`, text: newAction.trim(), done: false, important: false }]);
    setNewAction('');
  };

  const toggleAction = (actionId: string) => {
    setActionItems(prev => prev.map(a => a.id === actionId ? { ...a, done: !a.done } : a));
  };

  const toggleActionImportant = (actionId: string) => {
    setActionItems(prev => prev.map(a => a.id === actionId ? { ...a, important: !a.important } : a));
  };

  const deleteAction = (actionId: string) => {
    setActionItems(prev => prev.filter(a => a.id !== actionId));
  };

  const [savedMemoryId, setSavedMemoryId] = useState<string | null>(null);
  const [savingMemory, setSavingMemory] = useState(false);

  // Live Screen & Audio Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [recordStream, setRecordStream] = useState<MediaStream | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<any>(null);
  const timerRef = useRef<any>(null);

  // Real-time speech-to-text listener
  const startSpeechRecognition = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    try {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onresult = (event: any) => {
        let transcriptText = '';
        for (let i = 0; i < event.results.length; i++) {
          transcriptText += event.results[i][0].transcript + ' ';
        }
        if (transcriptText.trim()) {
          const formattedSeconds = formatTimer(recordingSeconds);
          setLiveTranscript(prev => {
            if (!prev.includes(transcriptText.trim())) {
              return `${prev}\n[${formattedSeconds}] Spoken: ${transcriptText.trim()}`.trim();
            }
            return prev;
          });
        }
      };

      rec.onerror = () => {};
      rec.start();
      recognitionRef.current = rec;
    } catch {
      // Speech recognition fallback
    }
  };

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const s = sec % 60;
    return `${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const startMeetingRecording = async (type: 'screen' | 'mic' = 'screen') => {
    try {
      setAiError('');
      let stream: MediaStream;

      if (type === 'screen') {
        // Captures Google Meet tab / full screen with tab audio
        stream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true,
        });
      } else {
        // Captures microphone audio
        stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
      }

      setRecordStream(stream);
      recordedChunksRef.current = [];

      const mimeType = type === 'screen' ? 'video/webm' : 'audio/webm';
      const options = MediaRecorder.isTypeSupported(mimeType) ? { mimeType } : undefined;
      const mediaRecorder = new MediaRecorder(stream, options);

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          recordedChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.start(1000); // 1-second chunks
      mediaRecorderRef.current = mediaRecorder;
      setIsRecording(true);
      setRecordingSeconds(0);

      // Start elapsed timer
      timerRef.current = setInterval(() => {
        setRecordingSeconds(s => s + 1);
      }, 1000);

      // Start live speech-to-text
      startSpeechRecognition();

      // Handle user stopping stream from browser share bar
      stream.getVideoTracks().forEach(track => {
        track.onended = () => {
          stopMeetingRecording();
        };
      });
    } catch (err: any) {
      setAiError('Could not start recording: ' + (err?.message || 'Permission denied'));
    }
  };

  const stopMeetingRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }

    if (recordStream) {
      recordStream.getTracks().forEach(track => track.stop());
    }

    setIsRecording(false);
  };

  const handleFinishAndSaveMemory = async () => {
    stopMeetingRecording();
    setSavingMemory(true);
    setAiLoading(true);
    setAiError('');

    const fullTranscript = [
      liveTranscript ? `Spoken Meeting Transcript:\n${liveTranscript}` : '',
      notes ? `Live Notes:\n${notes}` : '',
      points.length ? `Speaking Points:\n${points.map(p => `- ${p.text}`).join('\n')}` : '',
      actionItems.length ? `Action Items:\n${actionItems.map(a => `- ${a.text}`).join('\n')}` : '',
    ].filter(Boolean).join('\n\n');

    const durationStr = formatTimer(recordingSeconds || 60);

    try {
      const formData = new FormData();
      formData.append('meetingId', meetingId);
      formData.append('title', meetingTitle);
      formData.append('date', new Date().toISOString().split('T')[0]);
      formData.append('duration', durationStr);
      formData.append('projectId', selectedProjectId);
      formData.append('participants', currentUser || 'You');
      formData.append('transcript', fullTranscript || `Meeting transcript for ${meetingTitle}`);
      formData.append('notes', notes);

      if (recordedChunksRef.current.length > 0) {
        const mime = recordedChunksRef.current[0].type || 'video/webm';
        const recordedBlob = new Blob(recordedChunksRef.current, { type: mime });
        const ext = mime.includes('video') ? '.webm' : '.webm';
        formData.append('recording', recordedBlob, `meeting-recording-${Date.now()}${ext}`);
      }

      // Upload actual recorded meeting video & process AI topic segmentation
      const memoryRes = await fetch('/api/meetings/memory/process', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('sloreca_token') || ''}`,
        },
        body: formData,
      }).then(r => r.json());

      if (memoryRes?.id) {
        setSavedMemoryId(memoryRes.id);
      }
    } catch (err: any) {
      setAiError(err?.message || 'Failed to save actual meeting recording');
    } finally {
      setSavingMemory(false);
      setAiLoading(false);
    }
  };

  const handlePushToKanban = (item: { task: string; assignee?: string | null }, index: number) => {
    if (!item.task.trim() || !selectedProjectId) return;
    addTask({
      projectId: selectedProjectId,
      title: item.task,
      description: `Action item from meeting: ${meetingTitle}`,
      assignee: item.assignee || currentUser,
      status: 'todo',
    });
    setAddedTasks(prev => ({ ...prev, [index]: true }));
  };

  return (
    <div className="h-full bg-background border-l border-border overflow-y-auto">
      <div className="p-4 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">{meetingTitle}</h2>
          <span className="text-xs text-muted-foreground">{completedPoints} / {totalPoints} Points Completed</span>
        </div>

        {/* Live Meeting Recording & Intelligence Bar */}
        <div className="p-4 rounded-xl bg-charcoal border border-border shadow-md space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className={`w-3 h-3 rounded-full ${isRecording ? 'bg-red-500 animate-ping' : 'bg-muted-foreground'}`} />
              <span className="text-xs font-bold uppercase tracking-wider text-white">
                {isRecording ? `REC ${formatTimer(recordingSeconds)}` : 'Meeting Recorder'}
              </span>
            </div>

            {isRecording ? (
              <button
                onClick={handleFinishAndSaveMemory}
                disabled={savingMemory}
                className="px-3 py-1.5 rounded bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-md animate-pulse"
              >
                <span>⏹️</span>
                <span>{savingMemory ? 'Processing Recording...' : 'Stop & Save to Memory'}</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => startMeetingRecording('screen')}
                  className="btn-emerald text-xs px-3 py-1.5 rounded-md font-semibold flex items-center gap-1 shadow-sm"
                  title="Capture actual Google Meet screen & audio"
                >
                  <span>🎥</span>
                  <span>Record GMeet Screen</span>
                </button>
                <button
                  onClick={() => startMeetingRecording('mic')}
                  className="px-2.5 py-1.5 text-xs rounded border border-border hover:bg-secondary text-white font-medium flex items-center gap-1"
                  title="Capture live microphone audio"
                >
                  <span>🎙️</span>
                  <span>Audio</span>
                </button>
              </div>
            )}
          </div>

          {isRecording && (
            <p className="text-[11px] text-emerald-light animate-pulse">
              🔴 Live recording active! Spoken words are being automatically captured with timestamps.
            </p>
          )}

          {savedMemoryId && (
            <div className="p-2.5 rounded-lg bg-emerald/20 border border-emerald/30 text-xs text-emerald flex items-center justify-between animate-fade-in">
              <span className="font-semibold">✓ Actual recording & memory saved!</span>
              <a
                href={`/meetings/memory/${savedMemoryId}`}
                target="_blank"
                rel="noreferrer"
                className="font-bold underline text-xs hover:text-emerald-light flex items-center gap-1"
              >
                <span>View Memory & Player →</span>
              </a>
            </div>
          )}

          {aiError && <p className="text-xs text-red-400">{aiError}</p>}
        </div>

        {/* AI Generated Summary & Action Items Card */}
        {aiSummary && (
          <div className="content-card rounded-lg p-4 space-y-4 border-emerald/30 shadow-md animate-fade-in bg-secondary/20">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald">✨ AI Executive Summary</h3>
              <button onClick={() => setAiSummary(null)} className="text-xs text-muted-foreground hover:text-foreground">Dismiss</button>
            </div>

            <p className="text-xs font-serif-content leading-relaxed text-foreground whitespace-pre-wrap">{aiSummary.summary}</p>

            {aiSummary.decisions?.length > 0 && (
              <div>
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">🎯 Key Decisions</h4>
                <ul className="space-y-1">
                  {aiSummary.decisions.map((d, i) => (
                    <li key={i} className="text-xs flex items-start gap-1.5 text-foreground">
                      <span className="text-emerald">✓</span>
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {aiSummary.actionItems?.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-border/60">
                <div className="flex items-center justify-between">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">📋 Extracted Action Items → Kanban</h4>
                  <select
                    value={selectedProjectId}
                    onChange={e => setSelectedProjectId(e.target.value)}
                    className="text-[11px] py-0.5 px-2 rounded border border-border bg-background"
                  >
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>Project: {p.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  {aiSummary.actionItems.map((act, i) => (
                    <div key={i} className="flex items-center justify-between p-2 rounded bg-background border border-border text-xs">
                      <div className="flex-1 pr-2">
                        <span className="font-medium">{act.task}</span>
                        {act.assignee && (
                          <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-secondary text-muted-foreground">
                            Assignee: {act.assignee}
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => handlePushToKanban(act, i)}
                        disabled={addedTasks[i]}
                        className={`text-[11px] px-2.5 py-1 rounded transition-colors ${
                          addedTasks[i]
                            ? 'bg-emerald/20 text-emerald cursor-default font-semibold'
                            : 'btn-emerald'
                        }`}
                      >
                        {addedTasks[i] ? '✓ In Kanban' : '+ Add to Kanban'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Speaking Points</h3>
          <div className="mt-3 space-y-2">
            {points.map(p => (
              <div key={p.id} className="content-card rounded-md p-3">
                <div className="flex items-start gap-2">
                  <input type="checkbox" checked={p.checked} onChange={() => togglePoint(p.id)} />
                  <div className="flex-1">
                    {editingPointId === p.id ? (
                      <div className="flex gap-2">
                        <input value={editingText} onChange={e => setEditingText(e.target.value)} className="input-field" />
                        <button onClick={saveEditPoint} className="btn-emerald rounded-md text-xs px-2">Save</button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between">
                        <span className={`text-sm ${p.checked ? 'line-through text-muted-foreground' : ''}`}>{p.text}</span>
                        <div className="flex items-center gap-2">
                          <button onClick={() => toggleImportantPoint(p.id)} className="text-xs">{p.important ? '⭐' : '☆'}</button>
                          <button onClick={() => startEditPoint(p.id, p.text)} className="text-xs">Edit</button>
                          <button onClick={() => deletePoint(p.id)} className="text-xs text-red-600">Delete</button>
                        </div>
                      </div>
                    )}
                    <div className="mt-2">
                      <button onClick={() => toggleExpand(p.id)} className="text-xs text-muted-foreground">
                        {p.expanded ? 'Hide sub-points' : 'Show sub-points'}
                      </button>
                      {p.expanded && (
                        <div className="mt-2 space-y-2">
                          {p.subPoints.map(s => (
                            <div key={s.id} className="flex items-start gap-2 pl-4">
                              <input type="checkbox" checked={s.checked} onChange={() => toggleSubPoint(p.id, s.id)} />
                              <div className="flex-1">
                                {editingSub?.subId === s.id ? (
                                  <div className="flex gap-2">
                                    <input value={editingSubText} onChange={e => setEditingSubText(e.target.value)} className="input-field" />
                                    <button onClick={saveEditSub} className="btn-emerald rounded-md text-xs px-2">Save</button>
                                  </div>
                                ) : (
                                  <div className="flex items-center justify-between">
                                    <span className={`text-sm ${s.checked ? 'line-through text-muted-foreground' : ''}`}>{s.text}</span>
                                    <div className="flex items-center gap-2">
                                      <button onClick={() => toggleImportantSub(p.id, s.id)} className="text-xs">{s.important ? '⭐' : '☆'}</button>
                                      <button onClick={() => startEditSub(p.id, s.id, s.text)} className="text-xs">Edit</button>
                                      <button onClick={() => deleteSubPoint(p.id, s.id)} className="text-xs text-red-600">Delete</button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                          <div className="flex gap-2 pl-4">
                            <input
                              type="text"
                              placeholder="Add sub-point"
                              className="input-field"
                              onKeyDown={e => {
                                if (e.key === 'Enter') {
                                  addSubPoint(p.id, (e.target as HTMLInputElement).value);
                                  (e.target as HTMLInputElement).value = '';
                                }
                              }}
                            />
                            <button
                              onClick={(e) => {
                                const input = (e.currentTarget.previousSibling as HTMLInputElement);
                                addSubPoint(p.id, input.value);
                                input.value = '';
                              }}
                              className="btn-emerald rounded-md text-xs"
                            >
                              Add
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {points.length === 0 && (
              <p className="text-xs text-muted-foreground">No speaking points yet.</p>
            )}
            <div className="flex gap-2">
              <input
                value={newPoint}
                onChange={e => setNewPoint(e.target.value)}
                placeholder="Add speaking point"
                className="input-field"
              />
              <button onClick={addPoint} className="btn-emerald rounded-md text-xs">+ Add Speaking Point</button>
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Live Notes</h3>
            <button onClick={() => setNotesImportant(prev => !prev)} className="text-xs">{notesImportant ? '⭐ Important' : '☆ Mark Important'}</button>
          </div>
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            className="input-field"
            rows={6}
            placeholder="Type notes here…"
          />
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-2">Action Items</h3>
          <div className="space-y-2">
            {actionItems.map(item => (
              <div key={item.id} className="flex items-center gap-2">
                <input type="checkbox" checked={item.done} onChange={() => toggleAction(item.id)} />
                <span className={`text-sm flex-1 ${item.done ? 'line-through text-muted-foreground' : ''}`}>{item.text}</span>
                <button onClick={() => toggleActionImportant(item.id)} className="text-xs">{item.important ? '⭐' : '☆'}</button>
                <button onClick={() => deleteAction(item.id)} className="text-xs text-red-600">Delete</button>
              </div>
            ))}
            {actionItems.length === 0 && <p className="text-xs text-muted-foreground">No action items yet.</p>}
            <div className="flex gap-2">
              <input
                value={newAction}
                onChange={e => setNewAction(e.target.value)}
                placeholder="Add action item"
                className="input-field"
              />
              <button onClick={addActionItem} className="btn-emerald rounded-md text-xs">Add</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
