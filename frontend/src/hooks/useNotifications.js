import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';

/**
 * Notification history for a customer, merged with any live events
 * received over the WebSocket (passed in as `liveNotifications`, sourced
 * from SessionContext's onNotification callback).
 */
export function useNotifications(userId, liveNotifications = []) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    if (!userId) {
      setHistory([]);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const { notifications } = await api.listNotifications(userId);
      setHistory(notifications);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const relevantLive = liveNotifications
    .filter((n) => n.user_id === userId)
    .map((n) => ({ ...n, _id: n.id, created_at: n.created_at || new Date().toISOString() }));

  const seen = new Set();
  const notifications = [...relevantLive, ...history].filter((n) => {
    if (seen.has(n._id)) return false;
    seen.add(n._id);
    return true;
  });

  return { notifications, loading, error, refresh };
}
