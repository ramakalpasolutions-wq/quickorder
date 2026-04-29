'use client';

/**
 * Socket.io Context
 * Manages real-time WebSocket connection
 * Provides socket instance and connection status to all components
 */

import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { io } from 'socket.io-client';

// ─── Context Creation ─────────────────────────────────────────────────────────
const SocketContext = createContext(null);

// ─── Provider Component ───────────────────────────────────────────────────────
export function SocketProvider({ children, userId = null }) {
  // ── State ──────────────────────────────────────────────────────────────────
  const [socket,      setSocket]      = useState(null);
  const [connected,   setConnected]   = useState(false);
  const [connecting,  setConnecting]  = useState(false);

  // Use ref to avoid stale closures in event handlers
  const socketRef = useRef(null);

  // ── Initialize Socket ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!userId) return; // Don't connect if not logged in

    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3000';

    setConnecting(true);

    const newSocket = io(socketUrl, {
      // Auth data sent on connection
      auth: { userId },

      // Reconnection settings
      reconnection:        true,
      reconnectionAttempts: 5,
      reconnectionDelay:   1000,
      reconnectionDelayMax: 5000,

      // Transport options
      transports: ['websocket', 'polling'],

      // Timeout
      timeout: 20000
    });

    // ── Socket Event Handlers ───────────────────────────────────────────────

    newSocket.on('connect', () => {
      console.log('🔌 Socket connected:', newSocket.id);
      setConnected(true);
      setConnecting(false);

      // Join user's personal room for targeted events
      newSocket.emit('join:user', userId);
    });

    newSocket.on('disconnect', (reason) => {
      console.log('🔌 Socket disconnected:', reason);
      setConnected(false);

      if (reason === 'io server disconnect') {
        // Server disconnected us - try to reconnect
        newSocket.connect();
      }
    });

    newSocket.on('connect_error', (error) => {
      console.error('🔌 Socket connection error:', error.message);
      setConnecting(false);
      setConnected(false);
    });

    newSocket.on('reconnect', (attemptNumber) => {
      console.log(`🔌 Socket reconnected after ${attemptNumber} attempts`);
      setConnected(true);
      // Re-join rooms after reconnection
      newSocket.emit('join:user', userId);
    });

    newSocket.on('reconnect_failed', () => {
      console.error('🔌 Socket reconnection failed');
      setConnecting(false);
    });

    socketRef.current = newSocket;
    setSocket(newSocket);

    // ── Cleanup on unmount ─────────────────────────────────────────────────
    return () => {
      if (newSocket) {
        newSocket.off('connect');
        newSocket.off('disconnect');
        newSocket.off('connect_error');
        newSocket.off('reconnect');
        newSocket.off('reconnect_failed');
        newSocket.disconnect();
        socketRef.current = null;
        setSocket(null);
        setConnected(false);
      }
    };
  }, [userId]); // Re-connect when userId changes

  // ── Join a room ───────────────────────────────────────────────────────────
  const joinRoom = useCallback((room) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('join', room);
    }
  }, []);

  // ── Leave a room ──────────────────────────────────────────────────────────
  const leaveRoom = useCallback((room) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('leave', room);
    }
  }, []);

  // ── Emit event ────────────────────────────────────────────────────────────
  const emit = useCallback((event, data) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit(event, data);
      return true;
    }
    console.warn('Socket not connected - cannot emit:', event);
    return false;
  }, []);

  // ── Subscribe to event ────────────────────────────────────────────────────
  const on = useCallback((event, handler) => {
    if (socketRef.current) {
      socketRef.current.on(event, handler);
    }
  }, []);

  // ── Unsubscribe from event ────────────────────────────────────────────────
  const off = useCallback((event, handler) => {
    if (socketRef.current) {
      socketRef.current.off(event, handler);
    }
  }, []);

  // ── Context Value ─────────────────────────────────────────────────────────
  const value = {
    socket,
    connected,
    connecting,
    joinRoom,
    leaveRoom,
    emit,
    on,
    off
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function useSocketContext() {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocketContext must be used within SocketProvider');
  }
  return context;
}

export default SocketContext;