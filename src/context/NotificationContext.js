'use client';

/**
 * Notification Context
 * Manages in-app notifications and unread counts
 * Integrates with Socket.io for real-time notifications
 */

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { notificationsAPI } from '../lib/api.js';

// ─── Context Creation ─────────────────────────────────────────────────────────
const NotificationContext = createContext(null);

// ─── Provider Component ───────────────────────────────────────────────────────
export function NotificationProvider({ children, socket = null, userId = null }) {
  // ── State ──────────────────────────────────────────────────────────────────
  const [notifications, setNotifications] = useState([]);
  const [unreadCount,   setUnreadCount]   = useState(0);
  const [loading,       setLoading]       = useState(false);
  const [hasMore,       setHasMore]       = useState(true);
  const [page,          setPage]          = useState(1);

  // ── Load notifications on mount ───────────────────────────────────────────
  useEffect(() => {
    if (userId) {
      fetchNotifications(1, true);
    }
  }, [userId]);

  // ── Real-time notifications via socket ────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    // Listen for new notifications pushed from server
    const handleNewNotification = (notification) => {
      // Add to top of list
      setNotifications(prev => [notification, ...prev]);
      setUnreadCount(prev => prev + 1);

      // Show toast for important notifications
      if (notification.type === 'order') {
        toast.custom((t) => (
          <div className={`${t.visible ? 'animate-enter' : 'animate-leave'}
            max-w-sm w-full bg-white shadow-lg rounded-2xl pointer-events-auto
            flex ring-1 ring-black ring-opacity-5 p-4`}>
            <div className="flex items-start gap-3">
              <span className="text-2xl">
                {notification.type === 'order' ? '📦' : '🔔'}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">
                  {notification.title}
                </p>
                <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">
                  {notification.message}
                </p>
              </div>
            </div>
          </div>
        ), { duration: 4000 });
      } else {
        toast(notification.message, { duration: 3000 });
      }
    };

    socket.on('notification:new', handleNewNotification);

    return () => {
      socket.off('notification:new', handleNewNotification);
    };
  }, [socket]);

  // ── Fetch Notifications ───────────────────────────────────────────────────
  const fetchNotifications = useCallback(async (pageNum = 1, reset = false) => {
    try {
      setLoading(true);
      const result = await notificationsAPI.getAll({ page: pageNum, limit: 20 });

      if (result.ok && result.data) {
        const newNotifs = result.data.notifications || result.data;
        const unread    = result.data.unreadCount || 0;

        if (reset) {
          setNotifications(newNotifs);
        } else {
          setNotifications(prev => [...prev, ...newNotifs]);
        }

        setUnreadCount(unread);
        setHasMore(newNotifs.length === 20);
        setPage(pageNum);
      }
    } catch (error) {
      console.error('fetchNotifications error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Load More ─────────────────────────────────────────────────────────────
  const loadMore = useCallback(() => {
    if (!loading && hasMore) {
      fetchNotifications(page + 1, false);
    }
  }, [loading, hasMore, page, fetchNotifications]);

  // ── Mark Single as Read ───────────────────────────────────────────────────
  const markRead = useCallback(async (notificationId) => {
    try {
      // Optimistic update
      setNotifications(prev => prev.map(n =>
        n._id === notificationId ? { ...n, isRead: true } : n
      ));
      setUnreadCount(prev => Math.max(0, prev - 1));

      await notificationsAPI.markRead(notificationId);
    } catch (error) {
      console.error('markRead error:', error);
      // Revert on failure
      fetchNotifications(1, true);
    }
  }, [fetchNotifications]);

  // ── Mark All as Read ──────────────────────────────────────────────────────
  const markAllRead = useCallback(async () => {
    try {
      // Optimistic update
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);

      await notificationsAPI.markAllRead();
    } catch (error) {
      console.error('markAllRead error:', error);
      fetchNotifications(1, true);
    }
  }, [fetchNotifications]);

  // ── Delete Notification ───────────────────────────────────────────────────
  const deleteNotification = useCallback(async (notificationId) => {
    const toDelete = notifications.find(n => n._id === notificationId);

    try {
      // Optimistic update
      setNotifications(prev => prev.filter(n => n._id !== notificationId));
      if (toDelete && !toDelete.isRead) {
        setUnreadCount(prev => Math.max(0, prev - 1));
      }

      await notificationsAPI.delete(notificationId);
    } catch (error) {
      console.error('deleteNotification error:', error);
      fetchNotifications(1, true);
    }
  }, [notifications, fetchNotifications]);

  // ── Add local notification (for optimistic updates) ───────────────────────
  const addLocalNotification = useCallback((notification) => {
    const newNotif = {
      _id:       `local_${Date.now()}`,
      isRead:    false,
      createdAt: new Date(),
      ...notification
    };
    setNotifications(prev => [newNotif, ...prev]);
    setUnreadCount(prev => prev + 1);
  }, []);

  // ── Context Value ─────────────────────────────────────────────────────────
  const value = {
    // State
    notifications,
    unreadCount,
    loading,
    hasMore,

    // Actions
    fetchNotifications,
    loadMore,
    markRead,
    markAllRead,
    deleteNotification,
    addLocalNotification
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function useNotificationContext() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotificationContext must be used within NotificationProvider');
  }
  return context;
}

export default NotificationContext;