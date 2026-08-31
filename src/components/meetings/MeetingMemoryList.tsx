import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/lib/api';
import { useApp } from '@/stores/appStore';

type MeetingMemory = {
  id: string;
  meetingId: string;
  title: string;
  date: string;
  duration: string;
  participants: string[];
  summaryOverview: string;
  topics: Array<{ id: string; title: string; startTimestamp: string }>;
  decisions: Array<{ id: string; text: string }>;
  actionItems: Array<{ id: string; task: string }>;
};

type SearchResult = {
  memoryId: string;
  meetingTitle: string;
  date: string;
  type: 'topic' | 'decision' | 'action-item' | 'overview';
  title: string;
  snippet: string;
  timestamp: string;
  seconds: number;
  participants: string[];
};

export default function MeetingMemoryList() {
  const navigate = useNavigate();
  const { projects } = useApp();

  const [memories, setMemories] = useState<MeetingMemory[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  // Upload/Process Modal state
  const [showProcessModal, setShowProcessModal] = useState(false);
  const [processForm, setProcessForm] = useState({
    title: '',
    date: new Date().toISOString().split('T')[0],
    duration: '01:00:00',
    projectId: projects[0]?.id || 'p1',
    participants: 'Alice Chen, Bob Park, Ravi Kumar, You',
    transcript: '',
  });
  const [processing, setProcessing] = useState(false);
  const [processError, setProcessError] = useState('');

  const fetchMemories = () => {
    setLoading(true);
    api.get('/meetings/memory')
      .then((data: MeetingMemory[]) => setMemories(data))
      .catch(() => setMemories([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchMemories();
  }, []);

  const handleSearch = async (q: string) => {
    setSearchQuery(q);
    if (!q.trim()) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const results = await api.get(`/meetings/memory/search?q=${encodeURIComponent(q)}`);
      setSearchResults(results);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleProcessSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!processForm.title.trim()) {
      setProcessError('Meeting title is required.');
      return;
    }
    setProcessing(true);
    setProcessError('');
    try {
      const newMemory = await api.post('/meetings/memory/process', {
        ...processForm,
        participants: processForm.participants.split(',').map(p => p.trim()).filter(Boolean),
      });
      setShowProcessModal(false);
      setProcessForm({
        title: '',
        date: new Date().toISOString().split('T')[0],
        duration: '01:00:00',
        projectId: projects[0]?.id || 'p1',
        participants: 'Alice Chen, Bob Park, Ravi Kumar, You',
        transcript: '',
      });
      navigate(`/meetings/memory/${newMemory.id}`);
    } catch (err: any) {
      setProcessError(err?.message || 'Failed to process meeting memory');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Tagline */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold flex items-center gap-2">
            <span>🧠</span>
            <span>SLORECA Historical Meeting Memory</span>
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Permanent, searchable, time-indexed intelligence records of every completed meeting.
          </p>
        </div>

        <button
          onClick={() => setShowProcessModal(true)}
          className="btn-emerald text-xs px-3.5 py-2 rounded-md font-semibold flex items-center gap-1.5 shadow-sm hover:scale-105 transition-all"
        >
          <span>✨</span>
          <span>Process & Index Completed Meeting</span>
        </button>
      </div>

      {/* Universal Historical Search Bar */}
      <div className="content-card rounded-xl p-5 border-emerald/30 bg-emerald/5 space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold uppercase tracking-wider text-emerald flex items-center gap-1.5">
            <span>🔍</span> Search Historical Meeting Knowledge
          </label>
          <span className="text-[11px] text-muted-foreground">Search decisions, topics, assignees across all past meetings</span>
        </div>

        <div className="relative">
          <input
            type="text"
            placeholder='Try: "payment API decision", "UI design approval", "Sara testing task", "deployment requirements"...'
            value={searchQuery}
            onChange={e => handleSearch(e.target.value)}
            className="input-field w-full pl-10 text-xs py-2.5 bg-background shadow-inner"
          />
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
            🔎
          </span>
          {searchQuery && (
            <button
              onClick={() => handleSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground"
            >
              ✕
            </button>
          )}
        </div>

        {/* Quick Search Suggestions */}
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="text-muted-foreground font-medium">Quick queries:</span>
          {['Payment API', 'Blue/Green deployment', 'Design tokens', 'Sara regression'].map(chip => (
            <button
              key={chip}
              onClick={() => handleSearch(chip)}
              className="px-2 py-0.5 rounded bg-background border border-border hover:border-emerald text-muted-foreground hover:text-foreground transition-all"
            >
              {chip}
            </button>
          ))}
        </div>
      </div>

      {/* Search Results Display */}
      {searchQuery.trim() && (
        <div className="space-y-3 animate-fade-in">
          <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
            <span>Found {searchResults.length} historical moments matching "{searchQuery}"</span>
            {searching && <span className="animate-pulse">Searching memory bank...</span>}
          </div>

          {searchResults.length === 0 && !searching ? (
            <div className="content-card rounded-lg p-8 text-center text-xs text-muted-foreground">
              No historical meeting decisions or topics matched your query.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {searchResults.map((res, i) => (
                <div
                  key={i}
                  onClick={() => navigate(`/meetings/memory/${res.memoryId}`)}
                  className="content-card rounded-lg p-4 space-y-2 hover:border-emerald/40 hover:shadow-md cursor-pointer transition-all bg-background"
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                      res.type === 'decision'
                        ? 'bg-amber-500/20 text-amber-600'
                        : res.type === 'action-item'
                        ? 'bg-emerald/20 text-emerald'
                        : 'bg-secondary text-muted-foreground'
                    }`}>
                      {res.type}
                    </span>
                    <span className="text-[11px] font-mono text-emerald font-semibold flex items-center gap-1">
                      <span>▶</span> {res.timestamp}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-foreground">{res.title}</h4>
                    <p className="text-xs font-serif-content text-muted-foreground mt-1 line-clamp-2">
                      {res.snippet}
                    </p>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border/40">
                    <span className="truncate max-w-[200px]">📁 {res.meetingTitle}</span>
                    <span>📅 {res.date}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Permanent Meeting Records Grid */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          🏛️ Permanent Meeting Knowledge Base ({memories.length})
        </h3>

        {loading ? (
          <div className="text-center py-12 text-xs text-muted-foreground animate-pulse">
            Loading historical meeting memories...
          </div>
        ) : memories.length === 0 ? (
          <div className="content-card rounded-lg p-10 text-center space-y-3">
            <p className="text-xs text-muted-foreground">No historical meeting memories processed yet.</p>
            <button onClick={() => setShowProcessModal(true)} className="btn-emerald text-xs px-3 py-1.5 rounded">
              Process First Meeting
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {memories.map(mem => (
              <div
                key={mem.id}
                onClick={() => navigate(`/meetings/memory/${mem.id}`)}
                className="content-card rounded-xl p-5 space-y-4 hover:border-emerald/40 hover:shadow-lg cursor-pointer transition-all bg-background flex flex-col justify-between group"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="font-mono">📅 {mem.date}</span>
                    <span className="font-mono text-emerald font-semibold">⏱️ {mem.duration}</span>
                  </div>

                  <h3 className="text-sm font-bold text-foreground group-hover:text-emerald transition-colors">
                    {mem.title}
                  </h3>

                  <p className="text-xs font-serif-content text-muted-foreground line-clamp-2 leading-relaxed">
                    {mem.summaryOverview}
                  </p>

                  {/* Topic Timeline Preview */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {(mem.topics || []).slice(0, 4).map((t, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] px-2 py-0.5 rounded bg-secondary/80 text-muted-foreground font-medium"
                      >
                        {t.startTimestamp} {t.title}
                      </span>
                    ))}
                    {(mem.topics || []).length > 4 && (
                      <span className="text-[10px] px-1.5 py-0.5 text-muted-foreground">
                        +{mem.topics.length - 4} more
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-border text-xs text-muted-foreground">
                  <div className="flex items-center gap-3 text-[11px]">
                    <span>🎯 {mem.decisions?.length || 0} Decisions</span>
                    <span>📋 {mem.actionItems?.length || 0} Tasks</span>
                  </div>
                  <span className="text-emerald font-semibold text-xs group-hover:translate-x-0.5 transition-transform">
                    Open Memory →
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal: Process & Index Completed Meeting */}
      {showProcessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="content-card rounded-xl p-6 max-w-xl w-full space-y-4 max-h-[90vh] overflow-y-auto bg-background shadow-2xl border-emerald/30">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <span>✨</span>
                <span>Process Completed Meeting into Organizational Memory</span>
              </h3>
              <button onClick={() => setShowProcessModal(false)} className="text-xs text-muted-foreground hover:text-foreground">
                ✕
              </button>
            </div>

            <form onSubmit={handleProcessSubmit} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Meeting Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sprint 24 Architecture Review"
                  value={processForm.title}
                  onChange={e => setProcessForm(f => ({ ...f, title: e.target.value }))}
                  className="input-field w-full text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold block mb-1">Meeting Date</label>
                  <input
                    type="date"
                    value={processForm.date}
                    onChange={e => setProcessForm(f => ({ ...f, date: e.target.value }))}
                    className="input-field w-full text-xs"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Meeting Duration</label>
                  <input
                    type="text"
                    placeholder="e.g. 01:20:00"
                    value={processForm.duration}
                    onChange={e => setProcessForm(f => ({ ...f, duration: e.target.value }))}
                    className="input-field w-full text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold block mb-1">Participants (comma-separated)</label>
                <input
                  type="text"
                  value={processForm.participants}
                  onChange={e => setProcessForm(f => ({ ...f, participants: e.target.value }))}
                  className="input-field w-full text-xs"
                />
              </div>

              <div>
                <label className="font-semibold block mb-1">
                  Full Transcript / Meeting Notes for AI Topic Segmentation
                </label>
                <textarea
                  rows={6}
                  required
                  placeholder="Paste complete meeting transcript or detailed notes here. The AI will automatically segment topics, assign start/end timestamps, extract decisions, and identify action items..."
                  value={processForm.transcript}
                  onChange={e => setProcessForm(f => ({ ...f, transcript: e.target.value }))}
                  className="input-field w-full text-xs font-serif-content"
                />
              </div>

              {processError && <p className="text-xs text-red-600">{processError}</p>}

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowProcessModal(false)}
                  className="px-3 py-2 rounded border border-border hover:bg-secondary transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className="btn-emerald px-4 py-2 rounded font-semibold disabled:opacity-50 flex items-center gap-1.5"
                >
                  {processing ? 'Processing & Indexing...' : '✨ Run AI Memory Indexer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
