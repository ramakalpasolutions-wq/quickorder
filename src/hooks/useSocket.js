'use client';

/**
 * useSocket Hook
 * Subscribe to socket events with automatic cleanup
 * Prevents memory leaks from stale subscriptions
 */

import { useEffect, useCallback } from 'react';
import { useSocketContext } from '../context/SocketContext.js';

/**
 * Subscribe to a socket event
 * Automatically removes listener on component unmount
 *
 * @param {string} event - Socket event name
 * @param {Function} handler - Event handler function
 * @param {Array} deps - Dependencies for handler recreation
 */
export function useSocketEvent(event, handler, deps = []) {
  const { socket, connected } = useSocketContext();

  useEffect(() => {
    if (!socket || !connected) return;

    socket.on(event, handler);

    return () => {
      socket.off(event, handler);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, connected, event, ...deps]);
}

/**
 * Main useSocket hook
 * Returns socket instance and utilities
 */
export function useSocket() {
  return useSocketContext();
}

/**
 * Join and leave a socket room
 * Automatically leaves room on unmount
 */
export function useSocketRoom(room) {
  const { socket, connected, joinRoom, leaveRoom } = useSocketContext();

  useEffect(() => {
    if (!socket || !connected || !room) return;

    joinRoom(room);

    return () => {
      leaveRoom(room);
    };
  }, [socket, connected, room, joinRoom, leaveRoom]);
}

/**
 * Track order in real-time via socket
 */
export function useOrderTracking(orderId, onUpdate) {
  const { socket, connected } = useSocketContext();

  useEffect(() => {
    if (!socket || !connected || !orderId) return;

    const room = `order:${orderId}`;

    // Join order's tracking room
    socket.emit('join', room);

    // Listen for status updates
    const handleStatusUpdate = (data) => {
      if (onUpdate) onUpdate(data);
    };

    socket.on('order:status_update', handleStatusUpdate);
    socket.on('order:location_update', handleStatusUpdate);

    return () => {
      socket.emit('leave', room);
      socket.off('order:status_update', handleStatusUpdate);
      socket.off('order:location_update', handleStatusUpdate);
    };
  }, [socket, connected, orderId, onUpdate]);
}

export default useSocket;