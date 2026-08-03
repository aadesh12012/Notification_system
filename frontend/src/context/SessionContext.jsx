import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { connectSocket, disconnectSocket } from '../services/socket';

const SessionContext = createContext(null);

const STORAGE_KEY = 'quickeats.current_user_id';
const OWNED_KEY = 'quickeats.owned_user_ids';

function loadOwnedIds() {
  try {
    const raw = JSON.parse(localStorage.getItem(OWNED_KEY) || '[]');
    return new Set(Array.isArray(raw) ? raw : []);
  } catch {
    return new Set();
  }
}

function saveOwnedIds(ids) {
  localStorage.setItem(OWNED_KEY, JSON.stringify([...ids]));
}

/**
 * Tracks the "active customer" for this demo session (there's no real
 * auth layer), the full customer list, and the live WebSocket connection
 * tied to whichever customer is currently active.
 *
 * Since there's no login, "ownership" is tracked per-browser: a customer
 * can only be switched to as the active user if it was registered from
 * this same browser (or was already active here before this check
 * existed). This stops one browser from impersonating/activating an
 * arbitrary customer someone else registered.
 */
export function SessionProvider({ children, onNotification }) {
  const [users, setUsers] = useState([]);
  const [currentUserId, setCurrentUserId] = useState(() => localStorage.getItem(STORAGE_KEY) || '');
  const [ownedUserIds, setOwnedUserIds] = useState(() => {
    const owned = loadOwnedIds();
    const existingCurrent = localStorage.getItem(STORAGE_KEY);
    if (existingCurrent && !owned.has(existingCurrent)) {
      owned.add(existingCurrent);
      saveOwnedIds(owned);
    }
    return owned;
  });
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [connected, setConnected] = useState(false);

  const refreshUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const { users: list } = await api.listUsers();
      setUsers(list);
      return list;
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    refreshUsers().catch(() => {});
  }, [refreshUsers]);

  useEffect(() => {
    if (currentUserId) {
      localStorage.setItem(STORAGE_KEY, currentUserId);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }

    const socket = connectSocket(currentUserId);
    if (socket) {
      socket.on('connect', () => setConnected(true));
      socket.on('disconnect', () => setConnected(false));
      if (onNotification) socket.on('notification', onNotification);
    } else {
      setConnected(false);
    }

    return () => disconnectSocket();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUserId]);

  const isOwned = useCallback((userId) => ownedUserIds.has(userId), [ownedUserIds]);

  /** Switch active customer, but only to one this browser owns. */
  const activateUser = useCallback(
    (userId) => {
      if (!isOwned(userId)) return false;
      setCurrentUserId(userId);
      return true;
    },
    [isOwned]
  );

  /** Registers a new customer and grants this browser ownership of it. */
  const registerCustomer = useCallback(
    async (payload) => {
      const { user } = await api.registerUser(payload);
      setOwnedUserIds((prev) => {
        const next = new Set(prev);
        next.add(user._id);
        saveOwnedIds(next);
        return next;
      });
      const list = await refreshUsers();
      if (!currentUserId) setCurrentUserId(user._id);
      return { user, list };
    },
    [refreshUsers, currentUserId]
  );

  /**
   * Deletes a customer, but only one this browser owns (mirrors the
   * activation restriction). Clears it as the active customer and drops
   * ownership if it was the one being removed.
   */
  const deleteCustomer = useCallback(
    async (userId) => {
      if (!isOwned(userId)) return false;
      await api.deleteUser(userId);
      setOwnedUserIds((prev) => {
        const next = new Set(prev);
        next.delete(userId);
        saveOwnedIds(next);
        return next;
      });
      if (currentUserId === userId) setCurrentUserId('');
      await refreshUsers();
      return true;
    },
    [isOwned, currentUserId, refreshUsers]
  );

  const currentUser = users.find((u) => u._id === currentUserId) || null;

  return (
    <SessionContext.Provider
      value={{
        users,
        currentUserId,
        setCurrentUserId: activateUser,
        currentUser,
        refreshUsers,
        loadingUsers,
        connected,
        isOwned,
        registerCustomer,
        deleteCustomer,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used within SessionProvider');
  return ctx;
}

