import { useMemo, useState } from 'react';
import { useAuth } from '@/stores/authStore';

export default function Settings() {
  const [activeSection, setActiveSection] = useState('profile');
  const { user } = useAuth();

  const profile = useMemo(() => {
    const name = user?.name?.trim() || 'You';
    return {
      name,
      email: user?.email?.trim() || 'you@sloreca.com',
      initials: name.slice(0, 1).toUpperCase(),
    };
  }, [user]);

  const sections = [
    { key: 'profile', label: 'Profile' },
    { key: 'notifications', label: 'Notifications' },
    { key: 'appearance', label: 'Appearance' },
    { key: 'workspace', label: 'Workspace' },
  ];

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold mb-8">Settings</h1>

      <div className="flex gap-6">
        <nav className="w-44 flex-shrink-0 space-y-1">
          {sections.map(s => (
            <button
              key={s.key}
              onClick={() => setActiveSection(s.key)}
              className={`w-full text-left px-3 py-2 text-sm rounded-md transition-colors ${
                activeSection === s.key ? 'bg-emerald text-beige font-semibold' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
              }`}
            >
              {s.label}
            </button>
          ))}
        </nav>

        <div className="flex-1">
          {activeSection === 'profile' && (
            <div className="content-card rounded-md p-6">
              <h2 className="text-lg font-bold mb-5">Profile</h2>
              <div className="space-y-4">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-16 h-16 rounded-full bg-emerald flex items-center justify-center text-xl font-bold text-beige">
                    {profile.initials}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{profile.name}</p>
                    <p className="text-xs text-muted-foreground">{profile.email}</p>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Display Name</label>
                  <input type="text" value={profile.name} readOnly className="input-field mt-1" />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Email</label>
                  <input type="email" value={profile.email} readOnly className="input-field mt-1" />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Role</label>
                  <input type="text" value="Team Lead" readOnly className="input-field mt-1" />
                </div>
                <button className="btn-emerald rounded-md mt-2" disabled title="Profile editing isn't wired yet">
                  Save Changes
                </button>
              </div>
            </div>
          )}

          {activeSection === 'notifications' && (
            <div className="content-card rounded-md p-6">
              <h2 className="text-lg font-bold mb-5">Notification Preferences</h2>
              <div className="space-y-4">
                {['Direct messages', 'Channel mentions', 'Task assignments', 'Meeting reminders'].map(pref => (
                  <label key={pref} className="flex items-center justify-between py-2">
                    <span className="text-sm">{pref}</span>
                    <input type="checkbox" defaultChecked className="w-4 h-4 accent-emerald" />
                  </label>
                ))}
              </div>
            </div>
          )}

          {activeSection === 'appearance' && (
            <div className="content-card rounded-md p-6">
              <h2 className="text-lg font-bold mb-5">Appearance</h2>
              <p className="text-sm text-muted-foreground">Sloreca uses a carefully designed warm palette optimized for extended focus sessions. Theme customization is intentionally minimal to maintain visual consistency across your workspace.</p>
            </div>
          )}

          {activeSection === 'workspace' && (
            <div className="content-card rounded-md p-6">
              <h2 className="text-lg font-bold mb-5">Workspace</h2>
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Workspace Name</label>
                  <input type="text" defaultValue="Sloreca Team" className="input-field mt-1" />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Timezone</label>
                  <select className="input-field mt-1">
                    <option>UTC</option>
                    <option>America/New_York</option>
                    <option>Europe/London</option>
                    <option>Asia/Tokyo</option>
                  </select>
                </div>
                <button className="btn-emerald rounded-md mt-2">Save Changes</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
