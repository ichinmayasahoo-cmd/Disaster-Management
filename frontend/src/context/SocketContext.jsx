import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { notificationsApi } from "../api/notificationsApi";
import { subscribeEvents } from "../engine/inMemoryEngine";
import { useAuth } from "./AuthContext";

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toasts, setToasts] = useState([]);
  const [lastEvent, setLastEvent] = useState(null);

  const pushToast = useCallback((toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, ...toast }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const data = await notificationsApi.list();
      setNotifications(data.notifications || []);
      setUnreadCount(data.unread_count || 0);
    } catch {
      // ignore if signed out
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      setConnected(false);
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    setConnected(true);
    fetchNotifications();

    const unsubscribe = subscribeEvents((eventName, payload) => {
      if (eventName === "notification") {
        setNotifications((prev) => [payload, ...prev.slice(0, 49)]);
        setUnreadCount((c) => c + 1);
        pushToast({ title: payload.title, message: payload.message, type: payload.type });
      } else {
        setLastEvent({ name: eventName, payload, ts: Date.now() });
      }
    });

    return () => {
      unsubscribe();
    };
  }, [isAuthenticated, user, fetchNotifications, pushToast]);

  const markAsRead = async (id) => {
    await notificationsApi.markRead(id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const markAllRead = async () => {
    await notificationsApi.markAllRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
  };

  const dismissToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <SocketContext.Provider
      value={{
        connected,
        notifications,
        unreadCount,
        lastEvent,
        fetchNotifications,
        markAsRead,
        markAllRead,
        pushToast,
      }}
    >
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto bg-slate-900 text-white border border-slate-700 rounded-xl shadow-xl p-4 flex items-start justify-between gap-3 animate-fade-in"
          >
            <div>
              <p className="text-sm font-semibold text-sky-300">{t.title}</p>
              <p className="text-xs text-slate-300 mt-0.5">{t.message}</p>
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              className="text-slate-400 hover:text-white text-xs font-bold"
              aria-label="Dismiss notification"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error("useSocket must be used within SocketProvider");
  return ctx;
}
