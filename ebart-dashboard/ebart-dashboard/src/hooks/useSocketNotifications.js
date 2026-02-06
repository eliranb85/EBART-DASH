import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { useNotifications } from '../contexts/NotificationContext';

const SOCKET_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export function useSocketNotifications() {
  const { settings, notify, notifySyncComplete, notifyNewArtwork, notifyUpcomingTask, notifyClientLinked } = useNotifications();
  const socketRef = useRef(null);

  useEffect(() => {
    if (!settings.realTime || !settings.enabled) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    });

    socketRef.current = socket;

    socket.on('notification', ({ event, data }) => {
      switch (event) {
        case 'syncComplete':
          if (settings.syncComplete) notifySyncComplete(data);
          break;
        case 'newArtwork':
          if (settings.newArtwork) notifyNewArtwork(data?.title);
          break;
        case 'upcomingTask':
          if (settings.upcomingTask) notifyUpcomingTask(data?.title, data?.dueDate);
          break;
        case 'clientLinked':
          if (settings.clientLinked) notifyClientLinked(data?.artworkTitle, data?.clientName);
          break;
        case 'backupComplete':
          notify('backup', `גיבוי הושלם: ${data?.count ?? 0} יצירות${data?.imagesUploaded != null ? `, ${data.imagesUploaded} תמונות` : ''} → GCS`, { variant: 'success' });
          break;
        default:
          break;
      }
    });

    socket.on('connect', () => {
      console.log('📡 Socket.io connected for real-time notifications');
    });

    socket.on('disconnect', (reason) => {
      console.log('📡 Socket.io disconnected:', reason);
    });

    socket.on('connect_error', (err) => {
      console.warn('📡 Socket.io connection error:', err.message);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [
    settings.realTime,
    notify,
    settings.enabled,
    settings.syncComplete,
    settings.newArtwork,
    settings.upcomingTask,
    settings.clientLinked,
    notifySyncComplete,
    notifyNewArtwork,
    notifyUpcomingTask,
    notifyClientLinked
  ]);
}
