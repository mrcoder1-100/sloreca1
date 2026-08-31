import { Link } from 'react-router-dom';
import { useApp } from '@/stores/appStore';
import { useState } from 'react';

export default function Projects() {
  const { projects, addProject, updateProject, deleteProject, currentUser } = useApp();
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    progress: 0,
    members: ['You'],
    color: '#005542',
    status: 'not-started' as const,
    owner: 'You',
    deadline: '',
  });

  const handleCreate = () => {
    if (!form.name.trim()) return;
    addProject({ ...form, owner: form.owner || currentUser });
    setCreating(false);
    setForm({ name: '', description: '', progress: 0, members: ['You'], color: '#005542', status: 'not-started', owner: 'You', deadline: '' });
  };

  const startEdit = (projectId: string) => {
    const project = projects.find(p => p.id === projectId);
    if (!project) return;
    setEditingId(projectId);
    setForm({
      name: project.name,
      description: project.description,
      progress: project.progress,
      members: project.members,
      color: project.color,
      status: project.status || 'not-started',
      owner: project.owner || currentUser,
      deadline: project.deadline || '',
    });
  };

  const handleUpdate = () => {
    if (!editingId || !form.name.trim()) return;
    updateProject(editingId, {
      name: form.name.trim(),
      description: form.description.trim(),
      status: form.status,
      progress: Number(form.progress) || 0,
      owner: form.owner.trim() || currentUser,
      deadline: form.deadline,
    });
    setEditingId(null);
  };

  return (
    <div className="max-w-5xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Projects</h1>
          <p className="text-muted-foreground mt-1">{projects.length} active projects</p>
        </div>
        <button onClick={() => setCreating(true)} className="btn-emerald rounded-md">
          New Project
        </button>
      </div>

      {creating && !editingId && (
        <div className="content-card rounded-md p-6 mb-6">
          <h2 className="text-lg font-bold mb-4">New Project</h2>
          <div className="space-y-3">
            <input type="text" placeholder="Project name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="input-field" />
            <textarea placeholder="Description" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className="input-field" rows={3} />
            <div className="flex gap-2">
              <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as typeof form.status }))} className="input-field flex-1">
                <option value="not-started">Not Started</option>
                <option value="in-progress">In Progress</option>
                <option value="review">Review</option>
                <option value="completed">Completed</option>
              </select>
              <input type="date" value={form.deadline} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))} className="input-field flex-1" />
            </div>
            <div className="flex gap-2">
              <button onClick={handleCreate} className="btn-emerald rounded-md">Create Project</button>
              <button onClick={() => setCreating(false)} className="px-4 py-2.5 text-sm border border-border rounded-md hover:bg-secondary transition-colors">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {editingId && (
        <div className="content-card rounded-md p-6 mb-6">
          <h2 className="text-lg font-bold mb-4">Edit Project</h2>
          <div className="space-y-3">
            <input type="text" placeholder="Project name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="input-field" />
            <textarea placeholder="Description" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className="input-field" rows={3} />
            <div className="flex gap-2">
              <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as typeof form.status }))} className="input-field flex-1">
                <option value="not-started">Not Started</option>
                <option value="in-progress">In Progress</option>
                <option value="review">Review</option>
                <option value="completed">Completed</option>
              </select>
              <input type="date" value={form.deadline} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))} className="input-field flex-1" />
            </div>
            <div className="flex gap-2">
              <button onClick={handleUpdate} className="btn-emerald rounded-md">Save Changes</button>
              <button onClick={() => setEditingId(null)} className="px-4 py-2.5 text-sm border border-border rounded-md hover:bg-secondary transition-colors">Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {projects.map(project => {
          const totalTasks = project.tasks.length;
          const doneTasks = project.tasks.filter(t => t.status === 'done').length;
          const progress = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

          return (
            <div key={project.id} className="content-card rounded-md p-5 group">
              <Link to={`/projects/${project.id}`} className="block hover:text-emerald transition-colors">
                <div className="flex items-start justify-between mb-3">
                  <div className="w-3 h-3 rounded-sm" style={{ background: project.color }} />
                  <span className="text-xs text-muted-foreground">{totalTasks} tasks</span>
                </div>
                <h3 className="text-sm font-bold mb-1 group-hover:text-emerald transition-colors">{project.name}</h3>
                <p className="text-xs text-muted-foreground mb-4 line-clamp-2">{project.description}</p>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="font-medium">{progress}%</span>
                  </div>
                  <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                    <div className="h-full bg-emerald rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
                  </div>
                </div>
                <div className="mt-3 flex -space-x-1">
                  {project.members.slice(0, 3).map((m, i) => (
                    <div key={i} className="w-6 h-6 rounded-full bg-charcoal text-beige flex items-center justify-center text-xs font-bold border-2 border-beige-dark">
                      {m[0]}
                    </div>
                  ))}
                  {project.members.length > 3 && <span className="text-xs text-muted-foreground ml-2 self-center">+{project.members.length - 3}</span>}
                </div>
              </Link>
              <div className="mt-4 flex items-center gap-2">
                <button onClick={() => startEdit(project.id)} className="px-3 py-1.5 text-xs border border-border rounded-md hover:bg-secondary transition-colors">Edit</button>
                <button onClick={() => deleteProject(project.id)} className="px-3 py-1.5 text-xs border border-border rounded-md hover:bg-secondary transition-colors text-red-600">Delete</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
