import { useParams, useNavigate } from 'react-router-dom';
import { useApp, Task } from '@/stores/appStore';
import { useState, useEffect } from 'react';
import { api } from '@/lib/api';

type ProjectInsights = {
  summary: string;
  health: 'on-track' | 'at-risk' | 'delayed';
  bottlenecks: string[];
  deadlineRisks: string[];
  workloadInsights: Array<{
    assignee: string;
    taskCount: number;
    status: 'balanced' | 'overloaded' | 'idle';
  }>;
  recommendations: string[];
};

const columns: { key: Task['status']; label: string }[] = [
  { key: 'backlog', label: 'Backlog' },
  { key: 'todo', label: 'To Do' },
  { key: 'in-progress', label: 'In Progress' },
  { key: 'done', label: 'Done' },
];

export default function ProjectDetail() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { projects, addTask, updateTaskStatus, addComment, currentUser } = useApp();
  const project = projects.find(p => p.id === projectId);
  const [view, setView] = useState<'overview' | 'tasks' | 'timeline' | 'files' | 'discussions' | 'ai-insights'>('overview');
  const [addingTask, setAddingTask] = useState(false);
  const [taskForm, setTaskForm] = useState({ title: '', description: '', assignee: 'You', status: 'todo' as Task['status'] });
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [commentText, setCommentText] = useState('');
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [insights, setInsights] = useState<ProjectInsights | null>(null);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightsError, setInsightsError] = useState('');
  const [projectMemories, setProjectMemories] = useState<any[]>([]);

  useEffect(() => {
    if (!projectId) return;
    api.get(`/meetings/memory?projectId=${projectId}`)
      .then(res => setProjectMemories(res || []))
      .catch(() => setProjectMemories([]));
  }, [projectId]);

  const fetchInsights = async () => {
    if (!projectId) return;
    setInsightsLoading(true);
    setInsightsError('');
    try {
      const res = await api.get(`/ai/projects/${projectId}/insights`);
      setInsights(res);
    } catch (err: any) {
      setInsightsError(err?.message || 'Failed to fetch AI insights.');
    } finally {
      setInsightsLoading(false);
    }
  };

  useEffect(() => {
    if (view === 'ai-insights' && !insights) {
      fetchInsights();
    }
  }, [view, projectId]);

  if (!project) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">Project not found.</p>
        <button onClick={() => navigate('/projects')} className="mt-4 text-sm text-emerald">Back to Projects</button>
      </div>
    );
  }

  const handleAddTask = () => {
    if (!taskForm.title.trim()) return;
    addTask({ ...taskForm, projectId: project.id });
    setAddingTask(false);
    setTaskForm({ title: '', description: '', assignee: 'You', status: 'todo' });
  };

  const handleAddComment = () => {
    if (!commentText.trim() || !selectedTask) return;
    addComment(selectedTask.id, { author: currentUser, text: commentText });
    setCommentText('');
    // refresh selected task
    const updated = projects.find(p => p.id === projectId)?.tasks.find(t => t.id === selectedTask.id);
    if (updated) setSelectedTask(updated);
  };

  const handleDragStart = (taskId: string) => setDraggedTaskId(taskId);
  const handleDrop = (status: Task['status']) => {
    if (draggedTaskId) {
      updateTaskStatus(draggedTaskId, status);
      setDraggedTaskId(null);
    }
  };

  const totalTasks = project.tasks.length;
  const doneTasks = project.tasks.filter(t => t.status === 'done').length;
  const progress = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  return (
    <div className="h-full flex flex-col -m-6">
      {/* Header */}
      <div className="px-6 py-3 border-b border-border bg-background">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate('/projects')} className="btn-emerald rounded-md text-xs px-3 py-1.5">
              ← Back to Projects
            </button>
            <div>
              <h1 className="text-lg font-bold">{project.name}</h1>
              <p className="text-xs text-muted-foreground">{project.description}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium">{progress}% complete</span>
            <button onClick={() => setAddingTask(true)} className="btn-emerald rounded-md text-xs">
              Add Task
            </button>
          </div>
        </div>

        <div className="flex gap-0 mt-3">
          <button onClick={() => setView('overview')} className={`tab-text ${view === 'overview' ? 'tab-text-active' : ''}`}>Overview</button>
          <button onClick={() => setView('tasks')} className={`tab-text ${view === 'tasks' ? 'tab-text-active' : ''}`}>Tasks</button>
          <button onClick={() => setView('timeline')} className={`tab-text ${view === 'timeline' ? 'tab-text-active' : ''}`}>Timeline</button>
          <button onClick={() => setView('files')} className={`tab-text ${view === 'files' ? 'tab-text-active' : ''}`}>Files</button>
          <button onClick={() => setView('discussions')} className={`tab-text ${view === 'discussions' ? 'tab-text-active' : ''}`}>Discussions</button>
          <button onClick={() => setView('ai-insights')} className={`tab-text flex items-center gap-1 text-emerald font-semibold ${view === 'ai-insights' ? 'tab-text-active' : ''}`}>
            ✨ AI Insights
          </button>
        </div>
      </div>

      {/* Add Task Form */}
      {addingTask && (
        <div className="px-6 py-4 border-b border-border bg-secondary">
          <div className="flex gap-3 items-end max-w-2xl">
            <div className="flex-1 space-y-2">
              <input type="text" placeholder="Task title" value={taskForm.title} onChange={e => setTaskForm(f => ({ ...f, title: e.target.value }))} className="input-field" />
              <input type="text" placeholder="Description" value={taskForm.description} onChange={e => setTaskForm(f => ({ ...f, description: e.target.value }))} className="input-field" />
            </div>
            <select value={taskForm.status} onChange={e => setTaskForm(f => ({ ...f, status: e.target.value as Task['status'] }))} className="input-field w-32">
              {columns.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
            </select>
            <button onClick={handleAddTask} className="btn-emerald rounded-md">Add</button>
            <button onClick={() => setAddingTask(false)} className="px-3 py-2.5 text-sm border border-border rounded-md hover:bg-background transition-colors">Cancel</button>
          </div>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-x-auto p-6">
        {view === 'overview' && (
          <div className="content-card rounded-md p-5 max-w-3xl">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-4">Project Overview</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Owner</p>
                <p className="font-medium">{project.owner}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Status</p>
                <p className="font-medium">{project.status.replace('-', ' ')}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Deadline</p>
                <p className="font-medium">{project.deadline || 'TBD'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Team Members</p>
                <p className="font-medium">{project.members.join(', ')}</p>
              </div>
            </div>
            <div className="mt-4">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Progress</span>
                <span className="font-medium">{progress}%</span>
              </div>
              <div className="h-2 bg-secondary rounded-full overflow-hidden mt-1">
                <div className="h-full bg-emerald rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
              </div>
            </div>
          </div>
        )}

        {view === 'tasks' && (
          <div className="flex gap-4 h-full min-w-max">
            {columns.map(col => {
              const colTasks = project.tasks.filter(t => t.status === col.key);
              return (
                <div
                  key={col.key}
                  className="w-72 flex flex-col"
                  onDragOver={e => e.preventDefault()}
                  onDrop={() => handleDrop(col.key)}
                >
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{col.label}</h3>
                    <span className="text-xs text-muted-foreground">{colTasks.length}</span>
                  </div>
                  <div className="flex-1 space-y-2">
                    {colTasks.map(task => (
                      <div
                        key={task.id}
                        draggable
                        onDragStart={() => handleDragStart(task.id)}
                        onClick={() => setSelectedTask(task)}
                        className="content-card rounded-md p-3 cursor-pointer hover:bg-secondary transition-colors"
                      >
                        <h4 className="text-sm font-medium mb-1">{task.title}</h4>
                        <p className="text-xs text-muted-foreground mb-2 line-clamp-2">{task.description}</p>
                        <div className="flex items-center justify-between">
                          <div className="w-5 h-5 rounded-full bg-charcoal text-beige flex items-center justify-center text-xs font-bold">
                            {task.assignee[0]}
                          </div>
                          {task.comments.length > 0 && (
                            <span className="text-xs text-muted-foreground">{task.comments.length} comments</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {view === 'timeline' && (
          /* Historical Timeline View */
          <div className="space-y-6 max-w-4xl animate-fade-in">
            {/* Connected Meeting Memories Milestone Section */}
            {projectMemories.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald flex items-center gap-1.5">
                  <span>🧠</span> Connected Meeting Milestones ({projectMemories.length})
                </h3>
                <div className="space-y-3">
                  {projectMemories.map(mem => (
                    <div
                      key={mem.id}
                      onClick={() => navigate(`/meetings/memory/${mem.id}`)}
                      className="content-card rounded-lg p-4 border-emerald/30 bg-emerald/5 hover:bg-emerald/10 cursor-pointer transition-all space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                          <span>📹</span> {mem.title}
                        </span>
                        <span className="text-[11px] font-mono text-emerald font-semibold">
                          📅 {mem.date} · ⏱️ {mem.duration}
                        </span>
                      </div>
                      <p className="text-xs font-serif-content text-muted-foreground line-clamp-2">
                        {mem.summaryOverview}
                      </p>
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-emerald/20">
                        <span>🎯 {mem.decisions?.length || 0} Decisions Logged</span>
                        <span className="text-emerald font-semibold hover:underline">
                          Open Time-Indexed Memory & Recording →
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Task Execution Progress Timeline */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                📋 Task Execution & Kanban Evolution
              </h3>
              <div className="space-y-3">
                {project.tasks.map((task, i) => (
                  <div key={task.id} className="flex items-center gap-4">
                    <div className="w-8 text-center">
                      <div className={`w-3 h-3 rounded-full mx-auto ${task.status === 'done' ? 'bg-emerald' : task.status === 'in-progress' ? 'bg-copper' : 'bg-muted'}`} />
                      {i < project.tasks.length - 1 && <div className="w-px h-8 bg-border mx-auto" />}
                    </div>
                    <div className="content-card rounded-md p-3 flex-1 cursor-pointer hover:bg-secondary transition-colors" onClick={() => setSelectedTask(task)}>
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-medium">{task.title}</h4>
                        <span className={`text-xs px-2 py-0.5 rounded-sm font-medium ${
                          task.status === 'done' ? 'bg-emerald/10 text-emerald' :
                          task.status === 'in-progress' ? 'bg-copper/10 text-copper' :
                          'bg-secondary text-muted-foreground'
                        }`}>{task.status}</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{task.assignee}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {view === 'files' && (
          <div className="content-card rounded-md p-5 max-w-3xl">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-4">Project Files</h2>
            {(project.files || []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No files uploaded yet.</p>
            ) : (
              <div className="space-y-2">
                {project.files?.map(file => (
                  <div key={file.id} className="flex items-center justify-between p-3 rounded-md bg-secondary">
                    <div>
                      <p className="text-sm font-medium">{file.name}</p>
                      <p className="text-xs text-muted-foreground">{file.size} · {file.uploadedBy}</p>
                    </div>
                    <span className="text-xs text-muted-foreground">{file.uploadedAt}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {view === 'discussions' && (
          <div className="content-card rounded-md p-5 max-w-3xl">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-4">Project Discussions</h2>
            {(project.discussions || []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No discussions yet.</p>
            ) : (
              <div className="space-y-3">
                {project.discussions?.map(item => (
                  <div key={item.id} className="p-3 rounded-md bg-secondary">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-semibold">{item.author}</span>
                      <span className="text-xs text-muted-foreground">{new Date(item.timestamp).toLocaleString()}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{item.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {view === 'ai-insights' && (
          <div className="space-y-6 max-w-4xl animate-fade-in">
            {/* Header & Refresh */}
            <div className="content-card rounded-lg p-5 flex items-center justify-between border-emerald/30 bg-emerald/5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-emerald text-base font-bold">✨</span>
                  <h2 className="text-sm font-bold">SLORECA Predictive Project Intelligence</h2>
                  {insights?.health && (
                    <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                      insights.health === 'on-track'
                        ? 'bg-emerald/20 text-emerald'
                        : insights.health === 'at-risk'
                        ? 'bg-amber-500/20 text-amber-600'
                        : 'bg-red-500/20 text-red-600'
                    }`}>
                      Status: {insights.health}
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">Real-time AI analysis of tasks, dependencies, bottlenecks, and team workloads.</p>
              </div>
              <button
                onClick={fetchInsights}
                disabled={insightsLoading}
                className="btn-emerald rounded-md text-xs px-3 py-1.5 font-semibold disabled:opacity-50"
              >
                {insightsLoading ? 'Analyzing...' : '🔄 Re-Analyze'}
              </button>
            </div>

            {insightsError && <p className="text-xs text-red-600">{insightsError}</p>}

            {insightsLoading && !insights && (
              <div className="content-card rounded-lg p-10 text-center space-y-3">
                <div className="w-8 h-8 rounded-full bg-emerald text-beige flex items-center justify-center text-sm font-bold mx-auto animate-spin">
                  ✨
                </div>
                <p className="text-xs text-muted-foreground animate-pulse">
                  Analyzing project tasks, deadlines, and dependencies...
                </p>
              </div>
            )}

            {insights && (
              <div className="space-y-5">
                {/* Executive Summary */}
                <div className="content-card rounded-lg p-5 space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">📊 Executive Summary</h3>
                  <p className="text-sm font-serif-content leading-relaxed text-foreground whitespace-pre-wrap">{insights.summary}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Bottlenecks */}
                  <div className="content-card rounded-lg p-5 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-amber-600 flex items-center gap-1.5">
                      <span>⚠️</span> Bottlenecks & Blockers
                    </h3>
                    {(insights.bottlenecks || []).length === 0 ? (
                      <p className="text-xs text-muted-foreground">No significant blockers detected.</p>
                    ) : (
                      <ul className="space-y-2">
                        {insights.bottlenecks.map((b, i) => (
                          <li key={i} className="text-xs p-2.5 rounded bg-amber-500/10 border border-amber-500/20 text-foreground">
                            {b}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Deadline Risks */}
                  <div className="content-card rounded-lg p-5 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-red-600 flex items-center gap-1.5">
                      <span>⏳</span> Deadline Risks
                    </h3>
                    {(insights.deadlineRisks || []).length === 0 ? (
                      <p className="text-xs text-muted-foreground">All tasks are tracking on schedule.</p>
                    ) : (
                      <ul className="space-y-2">
                        {insights.deadlineRisks.map((d, i) => (
                          <li key={i} className="text-xs p-2.5 rounded bg-red-500/10 border border-red-500/20 text-foreground">
                            {d}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {/* Workload Insights */}
                {(insights.workloadInsights || []).length > 0 && (
                  <div className="content-card rounded-lg p-5 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">👥 Team Workload Distribution</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {insights.workloadInsights.map((w, i) => (
                        <div key={i} className="p-3 rounded bg-secondary/60 border border-border">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold">{w.assignee}</span>
                            <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${
                              w.status === 'balanced'
                                ? 'bg-emerald/20 text-emerald'
                                : w.status === 'overloaded'
                                ? 'bg-red-500/20 text-red-600'
                                : 'bg-secondary text-muted-foreground'
                            }`}>
                              {w.status}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">{w.taskCount} active tasks</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* AI Recommendations */}
                {(insights.recommendations || []).length > 0 && (
                  <div className="content-card rounded-lg p-5 space-y-3 border-emerald/30">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-emerald">💡 Recommended Next Actions</h3>
                    <ul className="space-y-2">
                      {insights.recommendations.map((rec, i) => (
                        <li key={i} className="text-xs p-3 rounded bg-emerald/5 border border-emerald/20 flex items-start justify-between gap-3">
                          <span className="flex-1 text-foreground">{rec}</span>
                          <button
                            onClick={() => {
                              addTask({
                                projectId: project.id,
                                title: rec.slice(0, 60),
                                description: rec,
                                assignee: currentUser,
                                status: 'todo',
                              });
                              alert('Task added to Kanban board!');
                            }}
                            className="btn-emerald text-[11px] px-2.5 py-1 rounded shrink-0"
                          >
                            + Add as Task
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Task Detail Panel */}
      {selectedTask && (
        <>
          <div className="fixed inset-0 panel-overlay z-40" onClick={() => setSelectedTask(null)} />
          <div className="fixed right-0 top-0 bottom-0 w-96 panel-slide z-50 animate-slide-in-right flex flex-col">
            <div className="p-5 border-b" style={{ borderColor: 'hsl(0,0%,20%)' }}>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-bold" style={{ color: 'hsl(38,33%,93%)' }}>{selectedTask.title}</h2>
                <button onClick={() => setSelectedTask(null)} className="text-sm" style={{ color: 'hsl(38,20%,60%)' }}>✕</button>
              </div>
              <p className="text-sm" style={{ color: 'hsl(38,20%,70%)' }}>{selectedTask.description}</p>
              <div className="flex gap-2 mt-3">
                {columns.map(col => (
                  <button
                    key={col.key}
                    onClick={() => {
                      updateTaskStatus(selectedTask.id, col.key);
                      setSelectedTask({ ...selectedTask, status: col.key });
                    }}
                    className={`text-xs px-2 py-1 rounded-sm transition-colors ${
                      selectedTask.status === col.key
                        ? 'bg-emerald text-beige'
                        : 'text-beige/50 hover:text-beige/80'
                    }`}
                    style={selectedTask.status !== col.key ? { background: 'hsl(0,0%,20%)' } : {}}
                  >
                    {col.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <h3 className="text-xs font-semibold uppercase tracking-wide mb-3" style={{ color: 'hsl(38,20%,60%)' }}>Comments</h3>
              {selectedTask.comments.length === 0 ? (
                <p className="text-sm" style={{ color: 'hsl(38,20%,50%)' }}>No comments yet.</p>
              ) : (
                <div className="space-y-3">
                  {selectedTask.comments.map((c, i) => (
                    <div key={i} className="p-3 rounded-md" style={{ background: 'hsl(0,0%,18%)' }}>
                      <div className="flex justify-between mb-1">
                        <span className="text-xs font-medium copper-highlight">{c.author}</span>
                        <span className="text-xs" style={{ color: 'hsl(38,20%,50%)' }}>{c.date}</span>
                      </div>
                      <p className="text-sm font-serif-content" style={{ color: 'hsl(38,33%,85%)' }}>{c.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="p-4 border-t" style={{ borderColor: 'hsl(0,0%,20%)' }}>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add a comment..."
                  value={commentText}
                  onChange={e => setCommentText(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleAddComment()}
                  className="flex-1 px-3 py-2 text-sm rounded-md border-0"
                  style={{ background: 'hsl(0,0%,18%)', color: 'hsl(38,33%,93%)' }}
                />
                <button onClick={handleAddComment} className="btn-emerald rounded-md text-xs">Send</button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
