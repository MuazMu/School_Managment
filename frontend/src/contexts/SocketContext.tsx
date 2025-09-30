import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import io, { Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';

interface SocketContextType {
  socket: Socket | null;
  connected: boolean;
  subscribe: (channel: string, handler: (data: any) => void) => void;
  unsubscribe: (channel: string) => void;
  emit: (event: string, data?: any) => void;
  on: (event: string, handler: (data: any) => void) => void;
  off: (event: string, handler?: (data: any) => void) => void;
}

const SocketContext = createContext<SocketContextType>({
  socket: null,
  connected: false,
  subscribe: () => {},
  unsubscribe: () => {},
  emit: () => {},
  on: () => {},
  off: () => {}
});

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within SocketProvider');
  }
  return context;
};

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const { user, token } = useAuth();

  useEffect(() => {
    if (user && token) {
      // Connect to WebSocket server
      const socketInstance = io(process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000', {
        auth: {
          token
        },
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000
      });

      // Connection events
      socketInstance.on('connect', () => {
        console.log('Connected to WebSocket server');
        setConnected(true);
      });

      socketInstance.on('disconnect', () => {
        console.log('Disconnected from WebSocket server');
        setConnected(false);
      });

      socketInstance.on('connect_error', (error) => {
        console.error('WebSocket connection error:', error);
        setConnected(false);
      });

      // System events
      socketInstance.on('system:metrics', (data) => {
        console.log('System metrics:', data);
      });

      socketInstance.on('system:alerts', (alerts) => {
        console.log('System alerts:', alerts);
        // Handle system alerts (show notifications, etc.)
      });

      // User events
      socketInstance.on('user:status', (data) => {
        console.log('User status update:', data);
      });

      // Notification events
      socketInstance.on('notification:received', (notification) => {
        console.log('New notification:', notification);
        // Handle notification (show toast, update badge, etc.)
      });

      // Permission changes
      socketInstance.on('permission:changed', (data) => {
        console.log('Permissions changed:', data);
        // Might need to refresh user data or redirect
      });

      // Account status changes
      socketInstance.on('account:status-changed', (data) => {
        console.log('Account status changed:', data);
        if (data.status === 'suspended' || data.status === 'deleted') {
          // Force logout
          window.location.href = '/login';
        }
      });

      setSocket(socketInstance);

      return () => {
        socketInstance.disconnect();
        setSocket(null);
      };
    }
  }, [user, token]);

  const subscribe = useCallback((channel: string, handler: (data: any) => void) => {
    if (socket) {
      socket.emit(`subscribe:${channel}`);
      socket.on(channel, handler);
    }
  }, [socket]);

  const unsubscribe = useCallback((channel: string) => {
    if (socket) {
      socket.emit(`unsubscribe:${channel}`);
      socket.off(channel);
    }
  }, [socket]);

  const emit = useCallback((event: string, data?: any) => {
    if (socket && connected) {
      socket.emit(event, data);
    }
  }, [socket, connected]);

  const on = useCallback((event: string, handler: (data: any) => void) => {
    if (socket) {
      socket.on(event, handler);
    }
  }, [socket]);

  const off = useCallback((event: string, handler?: (data: any) => void) => {
    if (socket) {
      if (handler) {
        socket.off(event, handler);
      } else {
        socket.off(event);
      }
    }
  }, [socket]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        connected,
        subscribe,
        unsubscribe,
        emit,
        on,
        off
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};