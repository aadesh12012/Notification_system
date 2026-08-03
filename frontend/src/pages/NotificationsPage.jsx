import { useSession } from '../context/SessionContext';
import { useNotifications } from '../hooks/useNotifications';
import { timeAgo } from '../utils/format';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { SkeletonRows } from '../components/ui/Skeleton';

const ICONS = {
  'user.registered': '👋',
  'order.placed': '🧾',
  'order.status_updated': '📦',
  'agent.assigned': '🛵',
  'agent.location_updated': '📍',
};

export default function NotificationsPage({ liveNotifications }) {
  const { currentUserId, currentUser } = useSession();
  const { notifications, loading, refresh } = useNotifications(currentUserId, liveNotifications);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Notifications</h1>
          <p className="text-sm text-slate-500">
            {currentUser ? `Real-time updates for ${currentUser.name}.` : 'Select a customer to see their notifications.'}
          </p>
        </div>
        <Button variant="secondary" onClick={refresh} disabled={!currentUserId}>
          Refresh
        </Button>
      </div>

      <Card bodyClassName="p-0">
        {!currentUserId ? (
          <div className="p-5">
            <EmptyState title="No active customer" description="Choose a customer on the Customers page to view their notification feed." />
          </div>
        ) : loading ? (
          <div className="p-5">
            <SkeletonRows count={5} className="h-16" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-5">
            <EmptyState title="No notifications yet" description="Notifications will appear here as orders and deliveries progress." />
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {notifications.map((n) => (
              <li key={n._id} className="flex gap-3 px-5 py-4">
                <span className="text-lg leading-none" aria-hidden="true">
                  {ICONS[n.event_type] || '🔔'}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-medium text-slate-900">{n.title}</p>
                    <span className="shrink-0 text-xs text-slate-400">{timeAgo(n.created_at)}</span>
                  </div>
                  <p className="mt-0.5 text-sm text-slate-500">{n.message}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
