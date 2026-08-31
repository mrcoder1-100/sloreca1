import React, { createContext, useContext, useState, useCallback, ReactNode, useEffect, useRef } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/stores/authStore';

export interface Channel {
  id: string;
  name: string;
  description: string;
  members: string[];
  createdAt: string;
  isNew?: boolean;
}

export interface Message {
  id: string;
  channelId: string;
  author: string;
  content: string;
  timestamp: string;
  reactions: { emoji: string; count: number }[];
  threadCount: number;
  parentId?: string;
}

export interface Doc {
  id: string;
  channelId?: string;
  title: string;
  content: string;
  author: string;
  updatedAt: string;
}

export interface Meeting {
  id: string;
  channelId?: string;
  title: string;
  date: string;
  time: string;
  duration?: number;
  description?: string;
  meetLink?: string;
  calendarEventId?: string;
  timeZone?: string;
  attendees: string[];
  notes: string;
  status: 'upcoming' | 'completed';
}

export interface FileItem {
  id: string;
  channelId?: string;
  name: string;
  size: string;
  uploadedBy: string;
  uploadedAt: string;
  type: string;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: 'backlog' | 'todo' | 'in-progress' | 'done';
  assignee: string;
  comments: { author: string; text: string; date: string }[];
  dueDate?: string;
}

export interface ProjectFile {
  id: string;
  name: string;
  size: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface ProjectDiscussion {
  id: string;
  author: string;
  message: string;
  timestamp: string;
}

export interface Project {
  id: string;
  channelId?: string;
  name: string;
  description: string;
  owner: string;
  status: 'not-started' | 'in-progress' | 'review' | 'completed';
  deadline?: string;
  progress: number;
  members: string[];
  color: string;
  tasks: Task[];
  files?: ProjectFile[];
  discussions?: ProjectDiscussion[];
}

export interface WikiPage {
  id: string;
  title: string;
  content: string;
  category: 'sop' | 'faq' | 'guide' | 'best-practice';
  author: string;
  updatedAt: string;
}

export interface Notification {
  id: string;
  type: 'mention' | 'task' | 'meeting' | 'channel';
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
  source?: 'local' | 'server';
}

interface AppState {
  channels: Channel[];
  messages: Message[];
  docs: Doc[];
  meetings: Meeting[];
  files: FileItem[];
  projects: Project[];
  wikiPages: WikiPage[];
  notifications: Notification[];
  currentUser: string;
  addChannel: (channel: Omit<Channel, 'id' | 'createdAt'> & { invites?: string[] }) => Promise<Channel>;
  updateChannel: (id: string, updates: Partial<Channel>) => void;
  deleteChannel: (id: string) => void;
  addMessage: (message: Omit<Message, 'id' | 'timestamp' | 'reactions' | 'threadCount'>) => void;
  addDoc: (doc: Omit<Doc, 'id' | 'updatedAt'>) => void;
  addMeeting: (meeting: Omit<Meeting, 'id'>) => void;
  deleteMeeting: (id: string) => void;
  addFile: (file: { channelId: string; file: File; type: string; uploadedBy: string }) => void;
  addProject: (project: Omit<Project, 'id' | 'tasks'>) => void;
  updateProject: (id: string, updates: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  addTask: (task: Omit<Task, 'id' | 'comments'>) => void;
  updateTaskStatus: (taskId: string, status: Task['status']) => void;
  addWikiPage: (page: Omit<WikiPage, 'id' | 'updatedAt'>) => void;
  updateWikiPage: (id: string, updates: Partial<WikiPage>) => void;
  markNotificationRead: (id: string) => void;
  addReaction: (messageId: string, emoji: string) => void;
  addComment: (taskId: string, comment: { author: string; text: string }) => void;
  search: (query: string) => Promise<{ type: string; title: string; snippet: string; id: string }[]>;
}

const uid = () => Math.random().toString(36).slice(2, 10);

const defaultChannels: Channel[] = [
  { id: 'ch-general', name: 'General', description: 'Company-wide announcements and updates', members: ['you@sloreca.com', 'alice@sloreca.com', 'bob@sloreca.com'], createdAt: '2026-03-01' },
  { id: 'ch-engineering', name: 'Engineering', description: 'Engineering team discussions', members: ['you@sloreca.com', 'alice@sloreca.com'], createdAt: '2026-03-02' },
  { id: 'ch-design', name: 'Design', description: 'Design team workspace', members: ['you@sloreca.com', 'bob@sloreca.com'], createdAt: '2026-03-03' },
];

const defaultMessages: Message[] = [
  { id: 'm1', channelId: 'ch-general', author: 'Alice Chen', content: 'Welcome to Sloreca! Let\'s get started with our new collaboration platform.', timestamp: '2026-03-09T10:00:00', reactions: [{ emoji: '\u{1F44B}', count: 3 }], threadCount: 2 },
  { id: 'm2', channelId: 'ch-general', author: 'Bob Park', content: 'Excited to have everyone here. Don\'t forget to check the Wiki for onboarding docs.', timestamp: '2026-03-09T10:15:00', reactions: [{ emoji: '\u{1F389}', count: 1 }], threadCount: 0 },
  { id: 'm3', channelId: 'ch-engineering', author: 'Alice Chen', content: 'Sprint planning meeting moved to Thursday. Please update your task estimates.', timestamp: '2026-03-09T14:00:00', reactions: [], threadCount: 1 },
  { id: 'm4', channelId: 'ch-design', author: 'Bob Park', content: 'New brand guidelines uploaded to the Files section. Please review.', timestamp: '2026-03-10T09:00:00', reactions: [{ emoji: '\u{1F44D}', count: 2 }], threadCount: 0 },
  { id: 'm1-r1', channelId: 'ch-general', author: 'You', content: 'Thanks! Happy to be here.', timestamp: '2026-03-09T10:05:00', reactions: [], threadCount: 0, parentId: 'm1' },
  { id: 'm1-r2', channelId: 'ch-general', author: 'Bob Park', content: 'Let me know if you need anything.', timestamp: '2026-03-09T10:06:00', reactions: [], threadCount: 0, parentId: 'm1' },
  { id: 'm3-r1', channelId: 'ch-engineering', author: 'You', content: 'Got it, will update estimates today.', timestamp: '2026-03-09T14:20:00', reactions: [], threadCount: 0, parentId: 'm3' },
];

const defaultDocs: Doc[] = [
  { id: 'd1', channelId: 'ch-engineering', title: 'API Documentation v2', content: 'Complete API reference for the Sloreca platform including endpoints, authentication, and rate limits.', author: 'Alice Chen', updatedAt: '2026-03-09' },
  { id: 'd2', channelId: 'ch-general', title: 'Company Handbook', content: 'Our company values, policies, and procedures for all team members.', author: 'HR Team', updatedAt: '2026-03-08' },
];

const defaultMeetings: Meeting[] = [
  { id: 'mt1', channelId: 'ch-engineering', title: 'Sprint Planning', date: '2026-03-13', time: '10:00', duration: 60, attendees: ['alice@sloreca.com', 'you@sloreca.com'], description: 'Review backlog and assign tasks for sprint 12.', notes: '', status: 'upcoming' },
  { id: 'mt2', title: 'All Hands Meeting', date: '2026-03-14', time: '14:00', duration: 45, attendees: ['everyone@sloreca.com'], description: 'Q1 review and Q2 planning.', notes: '', status: 'upcoming' },
  { id: 'mt3', channelId: 'ch-design', title: 'Design Review', date: '2026-03-08', time: '15:00', duration: 30, attendees: ['bob@sloreca.com', 'you@sloreca.com'], description: 'Reviewed new dashboard mockups. Approved with minor changes.', notes: '', status: 'completed' },
];

const defaultFiles: FileItem[] = [
  { id: 'f1', channelId: 'ch-design', name: 'brand-guidelines-v3.pdf', size: '2.4 MB', uploadedBy: 'Bob Park', uploadedAt: '2026-03-10', type: 'pdf' },
  { id: 'f2', channelId: 'ch-engineering', name: 'architecture-diagram.png', size: '890 KB', uploadedBy: 'Alice Chen', uploadedAt: '2026-03-09', type: 'image' },
];

const defaultProjects: Project[] = [
  {
    id: 'p1',
    channelId: 'ch-design',
    name: 'Platform Redesign',
    description: 'Complete redesign of the Sloreca platform UI/UX',
    owner: 'Bob Park',
    status: 'in-progress',
    deadline: '2026-03-28',
    progress: 65,
    members: ['Alice Chen', 'Bob Park', 'You'],
    color: '#005542',
    tasks: [
      { id: 't1', projectId: 'p1', title: 'Design system tokens', description: 'Define color, typography, and spacing tokens', status: 'done', assignee: 'Bob Park', comments: [{ author: 'Alice Chen', text: 'Looks great!', date: '2026-03-08' }], dueDate: '2026-03-12' },
      { id: 't2', projectId: 'p1', title: 'Dashboard layout', description: 'Implement the main dashboard grid layout', status: 'in-progress', assignee: 'You', comments: [], dueDate: '2026-03-16' },
      { id: 't3', projectId: 'p1', title: 'Channel workspace tabs', description: 'Build tabbed workspace for channels', status: 'todo', assignee: 'Alice Chen', comments: [], dueDate: '2026-03-20' },
      { id: 't4', projectId: 'p1', title: 'Mobile responsive nav', description: 'Make sidebar responsive for mobile', status: 'backlog', assignee: 'You', comments: [], dueDate: '2026-03-25' },
    ],
    files: [
      { id: 'pf1', name: 'UI-kit-v4.fig', size: '8.2 MB', uploadedBy: 'Bob Park', uploadedAt: '2026-03-10' },
      { id: 'pf2', name: 'dashboard-wireframes.pdf', size: '2.1 MB', uploadedBy: 'Alice Chen', uploadedAt: '2026-03-11' },
    ],
    discussions: [
      { id: 'pd1', author: 'Alice Chen', message: 'We should align on the navigation density for mobile.', timestamp: '2026-03-10T09:10:00' },
      { id: 'pd2', author: 'You', message: 'Agreed. I will share a compact variant by EOD.', timestamp: '2026-03-10T11:40:00' },
    ],
  },
  {
    id: 'p2',
    channelId: 'ch-engineering',
    name: 'API v2 Migration',
    description: 'Migrate all services to API v2 endpoints',
    owner: 'Alice Chen',
    status: 'review',
    deadline: '2026-04-05',
    progress: 30,
    members: ['Alice Chen', 'You'],
    color: '#B87333',
    tasks: [
      { id: 't5', projectId: 'p2', title: 'Audit current endpoints', description: 'Map all v1 endpoints and their usage', status: 'done', assignee: 'Alice Chen', comments: [], dueDate: '2026-03-09' },
      { id: 't6', projectId: 'p2', title: 'Auth service migration', description: 'Migrate auth endpoints to v2', status: 'in-progress', assignee: 'You', comments: [], dueDate: '2026-03-18' },
      { id: 't7', projectId: 'p2', title: 'Data service migration', description: 'Migrate data endpoints to v2', status: 'todo', assignee: 'Alice Chen', comments: [], dueDate: '2026-03-27' },
    ],
    files: [
      { id: 'pf3', name: 'endpoint-map.xlsx', size: '780 KB', uploadedBy: 'Alice Chen', uploadedAt: '2026-03-08' },
      { id: 'pf4', name: 'migration-checklist.md', size: '14 KB', uploadedBy: 'You', uploadedAt: '2026-03-10' },
    ],
    discussions: [
      { id: 'pd3', author: 'You', message: 'Auth service is 70% migrated, need QA on token refresh.', timestamp: '2026-03-10T13:15:00' },
    ],
  },
  {
    id: 'p3',
    channelId: 'ch-general',
    name: 'Company Handbook Refresh',
    description: 'Update policies, onboarding steps, and team directory content.',
    owner: 'HR Team',
    status: 'not-started',
    deadline: '2026-04-15',
    progress: 10,
    members: ['HR Team', 'You', 'Bob Park'],
    color: '#4B6CB7',
    tasks: [
      { id: 't8', projectId: 'p3', title: 'Collect policy updates', description: 'Gather changes from each department', status: 'todo', assignee: 'HR Team', comments: [], dueDate: '2026-03-25' },
      { id: 't9', projectId: 'p3', title: 'Revise onboarding checklist', description: 'Align checklist with new tooling', status: 'backlog', assignee: 'You', comments: [], dueDate: '2026-03-30' },
    ],
    files: [
      { id: 'pf5', name: 'handbook-outline.docx', size: '120 KB', uploadedBy: 'HR Team', uploadedAt: '2026-03-11' },
    ],
    discussions: [
      { id: 'pd4', author: 'HR Team', message: 'Please share any onboarding gaps you noticed.', timestamp: '2026-03-11T09:00:00' },
    ],
  },
];

const defaultWikiPages: WikiPage[] = [
  { id: 'w1', title: 'Getting Started with Sloreca', content: 'Welcome to Sloreca! This guide will walk you through setting up your workspace, joining channels, and collaborating with your team.\n\n## Step 1: Set Up Your Profile\nNavigate to Settings and complete your profile information.\n\n## Step 2: Join Channels\nBrowse available channels and join the ones relevant to your team.\n\n## Step 3: Start Collaborating\nSend messages, share files, and create documents with your team.', category: 'guide', author: 'Admin', updatedAt: '2026-03-01' },
  { id: 'w2', title: 'Code Review SOP', content: 'Standard Operating Procedure for code reviews.\n\n1. All PRs require at least 2 approvals\n2. Use conventional commit messages\n3. Include tests for new features\n4. Keep PRs under 400 lines when possible', category: 'sop', author: 'Alice Chen', updatedAt: '2026-03-05' },
  { id: 'w3', title: 'FAQ: Remote Work Policy', content: '**Q: What are the core hours?**\nA: Core hours are 10 AM - 2 PM in your local timezone.\n\n**Q: Is equipment provided?**\nA: Yes, we provide a laptop, monitor, and a stipend for home office setup.\n\n**Q: How do I request time off?**\nA: Submit through the HR portal at least 2 weeks in advance.', category: 'faq', author: 'HR Team', updatedAt: '2026-03-07' },
];

const defaultNotifications: Notification[] = [
  { id: 'n1', type: 'mention', title: 'Alice mentioned you', description: 'in #Engineering: "Can you review the PR?"', timestamp: '2026-03-10T09:30:00', read: false, source: 'local' },
  { id: 'n2', type: 'task', title: 'Task assigned to you', description: 'Dashboard layout — Platform Redesign', timestamp: '2026-03-10T08:00:00', read: false, source: 'local' },
  { id: 'n3', type: 'meeting', title: 'Upcoming: Sprint Planning', description: 'Tomorrow at 10:00 AM', timestamp: '2026-03-09T18:00:00', read: true, source: 'local' },
  { id: 'n4', type: 'channel', title: 'New channel created', description: '#Design workspace is now available', timestamp: '2026-03-09T12:00:00', read: true, source: 'local' },
];

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const { user, token } = useAuth();
  const [channels, setChannels] = useState<Channel[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [wikiPages, setWikiPages] = useState<WikiPage[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>(defaultNotifications);
  const reminderTimers = useRef<number[]>([]);

  useEffect(() => {
    reminderTimers.current.forEach(timer => window.clearTimeout(timer));
    reminderTimers.current = [];
    if (!user?.email) return;
    const now = Date.now();
    const upcoming = meetings.filter(m => m.status === 'upcoming' && m.attendees.includes(user.email));
    upcoming.forEach(meeting => {
      if (!meeting.date || !meeting.time) return;
      const start = new Date(`${meeting.date}T${meeting.time}`);
      if (Number.isNaN(start.getTime())) return;
      const reminderAt = start.getTime() - 10 * 60 * 1000;
      if (reminderAt <= now) return;
      const exists = notifications.some(n => n.type === 'meeting' && n.title === `Reminder: ${meeting.title}`);
      if (exists) return;
      const timer = window.setTimeout(() => {
        setNotifications(prev => [{
          id: `n-${uid()}`,
          type: 'meeting',
          title: `Reminder: ${meeting.title}`,
          description: `${meeting.date} at ${meeting.time} · starts in 10 minutes`,
          timestamp: new Date().toISOString(),
          read: false,
          source: 'local',
        }, ...prev]);
      }, reminderAt - now);
      reminderTimers.current.push(timer);
    });
    return () => {
      reminderTimers.current.forEach(timer => window.clearTimeout(timer));
      reminderTimers.current = [];
    };
  }, [meetings, notifications, user?.email]);

  useEffect(() => {
    if (!token) return;
    const load = async () => {
      const [ch, msg, dc, mt, fl, pr, wk, nt] = await Promise.all([
        api.get('/channels'),
        api.get('/messages'),
        api.get('/docs'),
        api.get('/meetings'),
        api.get('/files'),
        api.get('/projects'),
        api.get('/wiki'),
        api.get('/notifications'),
      ]);
      setChannels(prev => {
        if (!prev.length) return ch;
        const map = new Map(prev.map(c => [c.id, c]));
        ch.forEach(c => map.set(c.id, c));
        return Array.from(map.values());
      });
      setMessages(msg);
      setDocs(dc);
      setMeetings(mt);
      setFiles(fl);
      setProjects(pr);
      setWikiPages(wk);
      setNotifications(nt.map((n: Notification) => ({ ...n, source: 'server' })));
    };
    load().catch(() => {
      setChannels(defaultChannels);
      setMessages(defaultMessages);
      setDocs(defaultDocs);
      setMeetings(defaultMeetings);
      setFiles(defaultFiles);
      setProjects(defaultProjects);
      setWikiPages(defaultWikiPages);
    });
  }, [token]);

  useEffect(() => {
    if (!token) return;
    const interval = window.setInterval(() => {
      void (async () => {
        try {
          const [mt, nt] = await Promise.all([
            api.get('/meetings'),
            api.get('/notifications'),
          ]);
          setMeetings(mt);
          setNotifications(nt.map((n: Notification) => ({ ...n, source: 'server' })));
        } catch {
          // Silent polling failure
        }
      })();
    }, 60000);
    return () => window.clearInterval(interval);
  }, [token]);

  const addChannel = useCallback(async (ch: Omit<Channel, 'id' | 'createdAt'> & { invites?: string[] }) => {
    const placeholder: Channel = { ...ch, id: `ch-${uid()}`, createdAt: new Date().toISOString().slice(0, 10), isNew: true };
    setChannels(prev => [...prev, placeholder]);
    setNotifications(prev => [{ id: `n-${uid()}`, type: 'channel', title: `Channel #${ch.name} created`, description: `${ch.members.length} members invited`, timestamp: new Date().toISOString(), read: false, source: 'local' }, ...prev]);
    try {
      const created = await api.post('/channels', ch);
      setChannels(prev => {
        const exists = prev.some(c => c.id === placeholder.id);
        if (exists) return prev.map(c => c.id === placeholder.id ? created : c);
        return [...prev, created];
      });
      return created;
    } catch {
      return placeholder;
    }
  }, []);

  const updateChannel = useCallback((id: string, updates: Partial<Channel>) => {
    setChannels(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
    void api.put(`/channels/${id}`, updates);
  }, []);

  const deleteChannel = useCallback((id: string) => {
    setChannels(prev => prev.filter(c => c.id !== id));
    void api.del(`/channels/${id}`);
  }, []);

  const addMessage = useCallback((msg: Omit<Message, 'id' | 'timestamp' | 'reactions' | 'threadCount'>) => {
    const placeholder: Message = { ...msg, id: `m-${uid()}`, timestamp: new Date().toISOString(), reactions: [], threadCount: 0 };
    setMessages(prev => [...prev, placeholder]);
    void (async () => {
      const created = await api.post('/messages', msg);
      setMessages(prev => prev.map(m => m.id === placeholder.id ? created : m));
    })();
  }, []);

  const addReaction = useCallback((messageId: string, emoji: string) => {
    setMessages(prev => prev.map(m => {
      if (m.id !== messageId) return m;
      const existing = m.reactions.find(r => r.emoji === emoji);
      if (existing) {
        return { ...m, reactions: m.reactions.map(r => r.emoji === emoji ? { ...r, count: r.count + 1 } : r) };
      }
      return { ...m, reactions: [...m.reactions, { emoji, count: 1 }] };
    }));
    void api.post(`/messages/${messageId}/reactions`, { emoji });
  }, []);

  const addDoc = useCallback((doc: Omit<Doc, 'id' | 'updatedAt'>) => {
    const placeholder: Doc = { ...doc, id: `d-${uid()}`, updatedAt: new Date().toISOString().slice(0, 10) };
    setDocs(prev => [...prev, placeholder]);
    void (async () => {
      const created = await api.post('/docs', doc);
      setDocs(prev => prev.map(d => d.id === placeholder.id ? created : d));
    })();
  }, []);

  const addMeeting = useCallback((meeting: Omit<Meeting, 'id'>) => {
    const placeholder: Meeting = { ...meeting, id: `mt-${uid()}` };
    setMeetings(prev => [...prev, placeholder]);
    void (async () => {
      try {
        const created = await api.post('/meetings', meeting);
        setMeetings(prev => prev.map(m => m.id === placeholder.id ? created : m));
        if (meeting.attendees.includes(user?.email || '')) {
          setNotifications(prev => [{
            id: `n-${uid()}`,
            type: 'meeting',
            title: `Meeting scheduled: ${meeting.title}`,
            description: `${meeting.date} at ${meeting.time}`,
            timestamp: new Date().toISOString(),
            read: false,
            source: 'local',
          }, ...prev]);
        }
      } catch (err) {
        setMeetings(prev => prev.filter(m => m.id !== placeholder.id));
      }
    })();
  }, [user?.email]);

  const deleteMeeting = useCallback((id: string) => {
    setMeetings(prev => prev.filter(m => m.id !== id));
    void api.del(`/meetings/${id}`);
  }, []);

  const addFile = useCallback((payload: { channelId: string; file: File; type: string; uploadedBy: string }) => {
    const form = new FormData();
    form.append('file', payload.file);
    form.append('channelId', payload.channelId);
    form.append('uploadedBy', payload.uploadedBy);
    form.append('type', payload.type);
    void (async () => {
      const created = await api.upload('/files/upload', form);
      setFiles(prev => [...prev, created]);
    })();
  }, []);

  const addProject = useCallback((project: Omit<Project, 'id' | 'tasks'>) => {
    const placeholder: Project = { ...project, id: `p-${uid()}`, tasks: [], files: project.files || [], discussions: project.discussions || [] };
    setProjects(prev => [...prev, placeholder]);
    void (async () => {
      const created = await api.post('/projects', project);
      setProjects(prev => prev.map(p => p.id === placeholder.id ? created : p));
    })();
  }, []);

  const updateProject = useCallback((id: string, updates: Partial<Project>) => {
    setProjects(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
    void api.put(`/projects/${id}`, updates);
  }, []);

  const deleteProject = useCallback((id: string) => {
    setProjects(prev => prev.filter(p => p.id !== id));
    void api.del(`/projects/${id}`);
  }, []);

  const addTask = useCallback((task: Omit<Task, 'id' | 'comments'>) => {
    const newTask: Task = { ...task, id: `t-${uid()}`, comments: [] };
    setProjects(prev => prev.map(p => p.id === task.projectId ? { ...p, tasks: [...p.tasks, newTask] } : p));
    void (async () => {
      const created = await api.post('/tasks', task);
      setProjects(prev => prev.map(p => p.id === task.projectId
        ? { ...p, tasks: p.tasks.map(t => t.id === newTask.id ? created : t) }
        : p));
    })();
  }, []);

  const updateTaskStatus = useCallback((taskId: string, status: Task['status']) => {
    setProjects(prev => prev.map(p => ({
      ...p,
      tasks: p.tasks.map(t => t.id === taskId ? { ...t, status } : t),
    })));
    void api.put(`/tasks/${taskId}`, { status });
  }, []);

  const addComment = useCallback((taskId: string, comment: { author: string; text: string }) => {
    const newComment = { ...comment, date: new Date().toISOString().slice(0, 10) };
    setProjects(prev => prev.map(p => ({
      ...p,
      tasks: p.tasks.map(t => t.id === taskId ? { ...t, comments: [...t.comments, newComment] } : t),
    })));
    void api.post(`/tasks/${taskId}/comments`, comment);
  }, []);

  const addWikiPage = useCallback((page: Omit<WikiPage, 'id' | 'updatedAt'>) => {
    const placeholder: WikiPage = { ...page, id: `w-${uid()}`, updatedAt: new Date().toISOString().slice(0, 10) };
    setWikiPages(prev => [...prev, placeholder]);
    void (async () => {
      const created = await api.post('/wiki', page);
      setWikiPages(prev => prev.map(w => w.id === placeholder.id ? created : w));
    })();
  }, []);

  const updateWikiPage = useCallback((id: string, updates: Partial<WikiPage>) => {
    setWikiPages(prev => prev.map(p => p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString().slice(0, 10) } : p));
    void api.put(`/wiki/${id}`, updates);
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    let source: Notification['source'] | undefined;
    setNotifications(prev => prev.map(n => {
      if (n.id !== id) return n;
      source = n.source;
      return { ...n, read: true };
    }));
    if (source === 'local') return;
    void (async () => {
      try {
        await api.put(`/notifications/${id}`, { read: true });
      } catch {
        // Ignore if notification only exists locally
      }
    })();
  }, []);

  const search = useCallback(async (query: string) => {
    if (query.length < 2) return [];
    return api.get(`/search?q=${encodeURIComponent(query)}`);
  }, []);

  return (
    <AppContext.Provider value={{
      channels, messages, docs, meetings, files, projects, wikiPages, notifications, currentUser: user?.name || 'You',
      addChannel, updateChannel, deleteChannel, addMessage, addDoc, addMeeting, deleteMeeting, addFile, addProject, updateProject, deleteProject, addTask, updateTaskStatus,
      addWikiPage, updateWikiPage, markNotificationRead, addReaction, addComment, search,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
