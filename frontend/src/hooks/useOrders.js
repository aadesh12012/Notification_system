import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';

/**
 * Orders for a given customer, plus the mutations that affect them
 * (placing an order, advancing status). Refetches automatically whenever
 * the target userId changes.
 */
export function useOrders(userId) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    if (!userId) {
      setOrders([]);
      return [];
    }
    setLoading(true);
    setError('');
    try {
      const { orders: list } = await api.listOrders(userId);
      setOrders(list);
      return list;
    } catch (err) {
      setError(err.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const placeOrder = useCallback(
    async (payload) => {
      const { order } = await api.placeOrder(payload);
      await refresh();
      return order;
    },
    [refresh]
  );

  const advanceStatus = useCallback(
    async (orderId, newStatus) => {
      const { order } = await api.updateOrderStatus(orderId, newStatus);
      await refresh();
      return order;
    },
    [refresh]
  );

  return { orders, loading, error, refresh, placeOrder, advanceStatus };
}
