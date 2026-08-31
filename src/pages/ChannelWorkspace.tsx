import { useParams, useNavigate } from 'react-router-dom';
import { useApp } from '@/stores/appStore';
import { useState } from 'react';
import ChatView from '@/components/workspace/ChatView';
import DocsView from '@/components/workspace/DocsView';
import MeetingsView from '@/components/workspace/MeetingsView';
import ProjectsView from '@/components/workspace/ProjectsView';

const tabs = ['Chat', 'Docs', 'Meetings', 'Projects'] as const;

export default function ChannelWorkspace() {
  const { channelId } = useParams<{ channelId: string }>();
  const navigate = useNavigate();
  const { channels } = useApp();
  const channel = channels.find(c => c.id === channelId);
  const [activeTab, setActiveTab] = useState<typeof tabs[number]>('Chat');

  if (!channel && channels.length === 0) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">Loading channel…</p>
      </div>
    );
  }

  if (!channel) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">Channel not found.</p>
        <button onClick={() => navigate('/channels')} className="mt-4 text-sm text-emerald hover:text-emerald-light">
          Back to Channels
        </button>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col -m-6">
      {/* Workspace header */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-border bg-background">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/channels')}
            className="btn-emerald rounded-md text-xs px-3 py-1.5"
          >
            ← Exit Workspace
          </button>
          <div>
            <h1 className="text-lg font-bold">#{channel.name}</h1>
            <p className="text-xs text-muted-foreground">{channel.members.length} members · {channel.description}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-0 px-6 border-b border-border bg-background">
        {tabs.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`tab-text ${activeTab === tab ? 'tab-text-active' : ''}`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {activeTab === 'Chat' && <ChatView channelId={channel.id} />}
        {activeTab === 'Docs' && <DocsView channelId={channel.id} />}
        {activeTab === 'Meetings' && <MeetingsView channelId={channel.id} />}
        {activeTab === 'Projects' && <ProjectsView channelId={channel.id} />}
      </div>
    </div>
  );
}
