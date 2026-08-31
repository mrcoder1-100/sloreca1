import { Link } from 'react-router-dom';
import { useApp } from '@/stores/appStore';
import CreateChannelPanel from '@/components/CreateChannelPanel';
import { useState } from 'react';

export default function Index() {
  const { channels, meetings, projects, notifications, currentUser } = useApp();
  const [showCreateChannel, setShowCreateChannel] = useState(false);
  const upcomingMeetings = meetings.filter(m => m.status === 'upcoming');
  const assignedTasks = projects.flatMap(p => p.tasks).filter(t => t.assignee === 'You' && t.status !== 'done');
  const recentNotifs = notifications.slice(0, 3);
  const myProjects = projects.filter(p => p.members.includes(currentUser));

  return (
    <div className="max-w-5xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Welcome back</h1>
          <p className="text-muted-foreground mt-1">Here's what's happening across your workspace.</p>
        </div>
        <button onClick={() => setShowCreateChannel(true)} className="btn-emerald rounded-md">
          Create New Channel
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Active Channels */}
        <section className="content-card rounded-md p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-4">Active Channels</h2>
          <div className="space-y-1">
            {channels.map(ch => (
              <Link
                key={ch.id}
                to={`/channels/${ch.id}`}
                className={`flex items-center justify-between py-2.5 px-3 rounded-sm hover:bg-secondary transition-colors ${ch.isNew ? 'animate-pulse-emerald' : ''}`}
              >
                <div>
                  <span className="text-sm font-medium">#{ch.name}</span>
                  <p className="text-xs text-muted-foreground">{ch.description}</p>
                </div>
                <span className="text-xs text-muted-foreground">{ch.members.length} members</span>
              </Link>
            ))}
          </div>
          <Link to="/channels" className="block mt-3 text-xs font-medium text-emerald hover:text-emerald-light transition-colors">
            View all channels →
          </Link>
        </section>

        {/* My Projects */}
        <section className="content-card rounded-md p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-4">My Projects</h2>
          {myProjects.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">No projects assigned</p>
          ) : (
            <div className="space-y-2">
              {myProjects.map(project => {
                const channelName = channels.find(c => c.id === project.channelId)?.name || 'General';
                const role = project.owner === currentUser ? 'Owner' : 'Member';
                const status = project.status || 'not-started';
                return (
                  <Link
                    key={project.id}
                    to={`/projects/${project.id}`}
                    className="flex items-center justify-between py-2.5 px-3 rounded-sm hover:bg-secondary transition-colors"
                  >
                    <div>
                      <span className="text-sm font-medium">{project.name}</span>
                      <p className="text-xs text-muted-foreground">#{channelName} · {role}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">{status.replace('-', ' ')}</p>
                      <p className="text-xs font-medium">{project.progress}%</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Assigned Tasks */}
        <section className="content-card rounded-md p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-4">Your Tasks</h2>
          {assignedTasks.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">No pending tasks</p>
          ) : (
            <div className="space-y-1">
              {assignedTasks.map(task => (
                <Link
                  key={task.id}
                  to={`/projects/${task.projectId}`}
                  className="flex items-center justify-between py-2.5 px-3 rounded-sm hover:bg-secondary transition-colors"
                >
                  <span className="text-sm">{task.title}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-sm font-medium ${
                    task.status === 'in-progress' ? 'bg-emerald/10 text-emerald' : 'bg-secondary text-muted-foreground'
                  }`}>
                    {task.status}
                  </span>
                </Link>
              ))}
            </div>
          )}
          <Link to="/projects" className="block mt-3 text-xs font-medium text-emerald hover:text-emerald-light transition-colors">
            View all projects →
          </Link>
        </section>

        {/* Upcoming Meetings */}
        <section className="content-card rounded-md p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-4">Upcoming Meetings</h2>
          {upcomingMeetings.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">No upcoming meetings</p>
          ) : (
            <div className="space-y-1">
              {upcomingMeetings.map(m => (
                <Link
                  key={m.id}
                  to="/meetings"
                  className="flex items-center justify-between py-2.5 px-3 rounded-sm hover:bg-secondary transition-colors"
                >
                  <div>
                    <span className="text-sm font-medium">{m.title}</span>
                    <p className="text-xs text-muted-foreground">{m.date} at {m.time}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">{m.attendees.length} attendees</span>
                </Link>
              ))}
            </div>
          )}
          <Link to="/meetings" className="block mt-3 text-xs font-medium text-emerald hover:text-emerald-light transition-colors">
            View all meetings →
          </Link>
        </section>

        {/* Recent Activity */}
        <section className="content-card rounded-md p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-4">Recent Activity</h2>
          <div className="space-y-1">
            {recentNotifs.map(n => (
              <Link
                key={n.id}
                to="/notifications"
                className={`flex items-start gap-3 py-2.5 px-3 rounded-sm hover:bg-secondary transition-colors ${!n.read ? 'border-l-2 border-copper' : ''}`}
              >
                <div className="min-w-0">
                  <span className="text-sm font-medium">{n.title}</span>
                  <p className="text-xs text-muted-foreground">{n.description}</p>
                </div>
              </Link>
            ))}
          </div>
          <Link to="/notifications" className="block mt-3 text-xs font-medium text-emerald hover:text-emerald-light transition-colors">
            View all notifications →
          </Link>
        </section>
      </div>

      <CreateChannelPanel open={showCreateChannel} onClose={() => setShowCreateChannel(false)} />
    </div>
  );
}
