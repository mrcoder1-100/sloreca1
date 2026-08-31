import { Link } from 'react-router-dom';
import { useApp } from '@/stores/appStore';
import { useMemo, useState } from 'react';

const statusLabel: Record<string, string> = {
  'not-started': 'Not Started',
  'in-progress': 'In Progress',
  'review': 'Review',
  'completed': 'Completed',
};

export default function ProjectsView({ channelId }: { channelId: string }) {
  const { projects, channels, addProject, updateProject, deleteProject, currentUser } = useApp();
  const channelProjects = projects.filter(p => p.channelId === channelId);
  const channel = channels.find(c => c.id === channelId);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    name: '',
    description: '',
    status: 'not-started' as const,
    progress: 0,
    owner: '',
    deadline: '',
  });

  const members = useMemo(() => channel?.members || [], [channel?.members]);

  const handleCreate = () => {
    if (!form.name.trim()) return;
    addProject({
      name: form.name.trim(),
      description: form.description.trim(),
      status: form.status,
      progress: Number(form.progress) || 0,
      owner: form.owner.trim() || currentUser,
      deadline: form.deadline,
      members: members.length ? members : [currentUser],
      color: '#005542',
      channelId,
    });
    setCreating(false);
    setForm({ name: '', description: '', status: 'not-started', progress: 0, owner: '', deadline: '' });
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Channel Projects</h2>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">{channelProjects.length} projects</span>
          <button onClick={() => setCreating(true)} className="btn-emerald rounded-md text-xs">Add Project</button>
        </div>
      </div>

      {creating && (
        <div className="content-card rounded-md p-5 mb-4">
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Project name"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              className="input-field"
            />
            <textarea
              placeholder="Project description"
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              className="input-field"
              rows={3}
            />
            <div className="flex gap-2">
              <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as typeof form.status }))} className="input-field flex-1">
                <option value="not-started">Not Started</option>
                <option value="in-progress">In Progress</option>
                <option value="review">Review</option>
                <option value="completed">Completed</option>
              </select>
              <input
                type="number"
                min={0}
                max={100}
                value={form.progress}
                onChange={e => setForm(f => ({ ...f, progress: Number(e.target.value) }))}
                className="input-field flex-1"
                placeholder="Progress %"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Project owner"
                value={form.owner}
                onChange={e => setForm(f => ({ ...f, owner: e.target.value }))}
                className="input-field flex-1"
              />
              <input
                type="date"
                value={form.deadline}
                onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))}
                className="input-field flex-1"
              />
            </div>
            <div className="flex gap-2">
              <button onClick={handleCreate} className="btn-emerald rounded-md text-xs">Create</button>
              <button onClick={() => setCreating(false)} className="px-3 py-2 text-xs border border-border rounded-md hover:bg-secondary transition-colors">Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {channelProjects.map(project => {
          const status = project.status || 'not-started';
          return (
            <div key={project.id} className="content-card rounded-md p-4 hover:bg-secondary transition-colors">
              <Link to={`/projects/${project.id}`} className="block">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-semibold">{project.name}</h3>
                    <p className="text-xs text-muted-foreground mt-1">{project.description}</p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-sm font-medium ${
                    status === 'completed' ? 'bg-emerald/10 text-emerald' :
                    status === 'review' ? 'bg-copper/10 text-copper' :
                    status === 'in-progress' ? 'bg-emerald/10 text-emerald' :
                    'bg-secondary text-muted-foreground'
                  }`}>
                    {statusLabel[status]}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-muted-foreground">
                  <div>
                    <span className="font-semibold text-foreground">Owner:</span> {project.owner}
                  </div>
                  <div>
                    <span className="font-semibold text-foreground">Members:</span> {project.members.join(', ')}
                  </div>
                  {project.deadline && (
                    <div>
                      <span className="font-semibold text-foreground">Deadline:</span> {project.deadline}
                    </div>
                  )}
                </div>

                <div className="mt-3">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="font-medium">{project.progress}%</span>
                  </div>
                  <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                    <div className="h-full bg-emerald rounded-full transition-all duration-500" style={{ width: `${project.progress}%` }} />
                  </div>
                </div>
              </Link>

              <div className="mt-3 flex items-center gap-2">
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    updateProject(project.id, { status: status === 'completed' ? 'in-progress' : 'completed' });
                  }}
                  className="px-3 py-1 text-xs border border-border rounded-md hover:bg-secondary transition-colors"
                >
                  {status === 'completed' ? 'Mark In Progress' : 'Mark Completed'}
                </button>
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    deleteProject(project.id);
                  }}
                  className="px-3 py-1 text-xs border border-border rounded-md hover:bg-secondary transition-colors text-red-600"
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })}

        {channelProjects.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">No projects in this channel yet.</p>
        )}
      </div>
    </div>
  );
}
