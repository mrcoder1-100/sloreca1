import { useState, useRef, useEffect } from 'react';
import { Link, useLocation, Outlet } from 'react-router-dom';
import { useApp } from '@/stores/appStore';
import { useAuth } from '@/stores/authStore';
import AiAssistantModal from '@/components/ai/AiAssistantModal';

const navItems = [
  { label: 'Home', path: '/' },
  { label: 'Channels', path: '/channels' },
  { label: 'Wiki', path: '/wiki' },
  { label: 'Projects', path: '/projects' },
  { label: 'Meetings', path: '/meetings' },
  { label: 'Notifications', path: '/notifications' },
  { label: 'Settings', path: '/settings' },
];

export default function DashboardLayout() {
  const location = useLocation();
  const { notifications, search } = useApp();
  const { user, logout } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{ type: string; title: string; snippet: string; id: string }[]>([]);
  const [showSearch, setShowSearch] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const searchRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const unreadCount = notifications.filter(n => !n.read).length;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setShowSearch(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setShowProfile(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSearch = (q: string) => {
    setSearchQuery(q);
    if (q.length >= 2) {
      void (async () => {
        const results = await search(q);
        setSearchResults(results);
        setShowSearch(true);
      })();
    } else {
      setShowSearch(false);
    }
  };

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-56' : 'w-0'} transition-all duration-200 bg-charcoal flex-shrink-0 overflow-hidden`}>
        <div className="w-56 h-full flex flex-col">
          <div className="px-5 py-5">
            <Link to="/" className="text-lg font-bold tracking-tight" style={{ color: 'hsl(38, 33%, 93%)' }}>
              Sloreca
            </Link>
          </div>

          <nav className="flex-1 py-2">
            {navItems.map(item => {
              const isActive = item.path === '/' ? location.pathname === '/' : location.pathname.startsWith(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                >
                  <span>{item.label}</span>
                  {item.label === 'Notifications' && unreadCount > 0 && (
                    <span className="badge-copper ml-auto">{unreadCount}</span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="px-5 py-4 border-t" style={{ borderColor: 'hsl(0, 0%, 20%)' }}>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-emerald flex items-center justify-center text-xs font-bold" style={{ color: 'hsl(38, 33%, 93%)' }}>
                {(user?.name || 'You').slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium truncate" style={{ color: 'hsl(38, 33%, 93%)' }}>{user?.name || 'You'}</p>
                <p className="text-xs truncate" style={{ color: 'hsl(38, 20%, 60%)' }}>{user?.email || 'you@sloreca.com'}</p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="h-14 flex items-center gap-4 px-4 border-b border-border bg-background flex-shrink-0">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-muted-foreground hover:text-foreground transition-colors p-1"
            aria-label="Toggle sidebar"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
              <line x1="3" y1="5" x2="17" y2="5" /><line x1="3" y1="10" x2="17" y2="10" /><line x1="3" y1="15" x2="17" y2="15" />
            </svg>
          </button>

          {/* Search */}
          <div ref={searchRef} className="relative flex-1 max-w-lg">
            <input
              type="text"
              placeholder="Search messages, docs, wiki..."
              value={searchQuery}
              onChange={e => handleSearch(e.target.value)}
              onFocus={() => searchQuery.length >= 2 && setShowSearch(true)}
              className="input-field w-full pl-9 text-sm"
            />
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="7" cy="7" r="5" /><line x1="11" y1="11" x2="14" y2="14" />
            </svg>

            {showSearch && searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-background border border-border rounded-md shadow-lg z-50 max-h-80 overflow-y-auto">
                {searchResults.map((r, i) => (
                  <div key={i} className="px-4 py-3 hover:bg-secondary cursor-pointer border-b border-border last:border-0">
                    <div className="flex items-center gap-2">
                      <span className="badge-copper">{r.type}</span>
                      <span className="text-sm font-medium">{r.title}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{r.snippet}</p>
                  </div>
                ))}
              </div>
            )}
            {showSearch && searchResults.length === 0 && searchQuery.length >= 2 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-background border border-border rounded-md shadow-lg z-50 px-4 py-6 text-center text-sm text-muted-foreground">
                No results found for "{searchQuery}"
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {/* Ask AI Button */}
            <button
              onClick={() => setShowAiModal(true)}
              className="btn-emerald text-xs px-3 py-1.5 rounded-md font-semibold flex items-center gap-1.5 shadow-sm hover:scale-105 transition-all"
            >
              <span>✨</span>
              <span>Ask AI</span>
            </button>

            {/* Notifications */}
            <Link to="/notifications" className="relative p-2 text-muted-foreground hover:text-foreground transition-colors">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M13.5 6.75a4.5 4.5 0 1 0-9 0c0 4.5-2.25 5.75-2.25 5.75h13.5s-2.25-1.25-2.25-5.75Z" />
                <path d="M10.3 14.25a1.5 1.5 0 0 1-2.6 0" />
              </svg>
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-copper" />
              )}
            </Link>

            {/* Profile */}
            <div ref={profileRef} className="relative">
              <button
                onClick={() => setShowProfile(!showProfile)}
                className="w-8 h-8 rounded-full bg-emerald flex items-center justify-center text-xs font-bold transition-transform hover:scale-105"
                style={{ color: 'hsl(38, 33%, 93%)' }}
              >
                {(user?.name || 'You').slice(0, 1).toUpperCase()}
              </button>
              {showProfile && (
                <div className="absolute right-0 top-full mt-2 w-48 bg-background border border-border rounded-md shadow-lg z-50 animate-fade-in">
                  <Link to="/settings" className="block px-4 py-2.5 text-sm hover:bg-secondary transition-colors" onClick={() => setShowProfile(false)}>
                    Profile Settings
                  </Link>
                  <button
                    className="w-full text-left px-4 py-2.5 text-sm hover:bg-secondary transition-colors text-destructive"
                    onClick={() => {
                      logout();
                      setShowProfile(false);
                    }}
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-6 relative">
          <Outlet />

          {/* Floating AI Assistant Trigger */}
          <button
            onClick={() => setShowAiModal(true)}
            className="fixed bottom-6 right-6 z-40 bg-emerald hover:bg-emerald/90 text-white rounded-full px-4 py-3 shadow-xl flex items-center gap-2 text-xs font-bold transition-all hover:scale-105 border border-emerald-light/40"
            title="Open SLORECA AI Workplace Assistant"
          >
            <span className="text-base">✨</span>
            <span>Ask AI</span>
          </button>

          {/* AI Assistant Modal */}
          <AiAssistantModal
            isOpen={showAiModal}
            onClose={() => setShowAiModal(false)}
          />
        </main>
      </div>
    </div>
  );
}
