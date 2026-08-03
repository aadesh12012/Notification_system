import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';

/**
 * Delivery agents + assignment/tracking mutations. Kept separate from
 * `useOrders` because agents are a distinct resource owned by the
 * delivery-service.
 */
export function useAgents() {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { agents: list } = await api.listAgents();
      setAgents(list);
      return list;
    } catch (err) {
      setError(err.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const registerAgent = useCallback(
    async (payload) => {
      const { agent } = await api.registerAgent(payload);
      await refresh();
      return agent;
    },
    [refresh]
  );

  const assignAgent = useCallback(
    async (payload) => {
      const { delivery } = await api.assignAgent(payload);
      await refresh();
      return delivery;
    },
    [refresh]
  );

  return { agents, loading, error, refresh, registerAgent, assignAgent };
}
