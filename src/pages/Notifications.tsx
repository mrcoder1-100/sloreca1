import { useApp } from '@/stores/appStore';

export default function Notifications() {
  const { notifications, markNotificationRead } = useApp();

  const typeIcon = (type: string) => {
    switch (type) {
      case 'mention': return '@';
      case 'task': return '✓';
      case 'meeting': return '◉';
      case 'channel': return '#';
      default: return '•';
    }
  };

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold mb-2">Notifications</h1>
      <p className="text-muted-foreground mb-8">{notifications.filter(n => !n.read).length} unread</p>

      <div className="space-y-1">
        {notifications.map(n => (
          <div
            key={n.id}
            onClick={() => markNotificationRead(n.id)}
            className={`content-card rounded-md p-4 flex items-start gap-4 cursor-pointer hover:bg-secondary transition-colors ${!n.read ? 'border-l-2 border-copper' : 'opacity-70'}`}
          >
            <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${
              !n.read ? 'bg-copper/15 text-copper' : 'bg-secondary text-muted-foreground'
            }`}>
              {typeIcon(n.type)}
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-medium">{n.title}</h3>
              <p className="text-xs text-muted-foreground mt-0.5">{n.description}</p>
            </div>
            <span className="text-xs text-muted-foreground flex-shrink-0">
              {new Date(n.timestamp).toLocaleDateString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
