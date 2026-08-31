import { useEffect, useMemo, useState } from 'react';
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

  const handleSummarizeAndSaveToMemory = async () => {
    setAiLoading(true);
    setAiError('');
    const fullTranscript = [
      notes ? `Live Notes:\n${notes}` : '',
      points.length ? `Speaking Points:\n${points.map(p => `- ${p.text}`).join('\n')}` : '',
      actionItems.length ? `Action Items:\n${actionItems.map(a => `- ${a.text}`).join('\n')}` : '',
    ].filter(Boolean).join('\n\n');

    if (!fullTranscript.trim()) {
      setAiError('Please type some notes or speaking points to process.');
      setAiLoading(false);
      return;
    }

    try {
      // 1. Generate live executive summary
      const summaryRes = await api.post('/ai/summarize-meeting', {
        title: meetingTitle,
        meetingId,
        notes,
        transcript: fullTranscript,
      });
      setAiSummary(summaryRes);

      // 2. Automatically save & index into Historical Meeting Memory database!
      setSavingMemory(true);
      const memoryRes = await api.post('/meetings/memory/process', {
        meetingId,
        title: meetingTitle,
        date: new Date().toISOString().split('T')[0],
        duration: '00:15:00',
        projectId: selectedProjectId,
        participants: [currentUser || 'You'],
        transcript: fullTranscript,
        notes,
      });

      if (memoryRes?.id) {
        setSavedMemoryId(memoryRes.id);
      }
    } catch (err: any) {
      setAiError(err?.message || 'Failed to generate & save meeting memory.');
    } finally {
      setAiLoading(false);
      setSavingMemory(false);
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

        {/* AI Meeting Memory Processing Card */}
        <div className="p-3.5 rounded-lg bg-emerald/10 border border-emerald/20 space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="text-emerald font-bold">🧠</span>
              <span className="text-xs font-bold text-emerald">SLORECA Meeting Memory</span>
            </div>
            <button
              onClick={handleSummarizeAndSaveToMemory}
              disabled={aiLoading || savingMemory}
              className="btn-emerald rounded-md text-xs px-3 py-1.5 font-semibold disabled:opacity-50 flex items-center gap-1"
            >
              {aiLoading ? 'Analyzing & Indexing...' : '✨ Summarize & Save to Memory'}
            </button>
          </div>

          {savedMemoryId && (
            <div className="p-2 rounded bg-emerald/20 border border-emerald/30 text-xs text-emerald flex items-center justify-between">
              <span>✓ Permanently saved in SLORECA Memory!</span>
              <a
                href={`/meetings/memory/${savedMemoryId}`}
                target="_blank"
                rel="noreferrer"
                className="font-bold underline text-[11px] hover:text-emerald-light"
              >
                Open Memory Record →
              </a>
            </div>
          )}

          {aiError && <p className="text-xs text-red-600">{aiError}</p>}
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
