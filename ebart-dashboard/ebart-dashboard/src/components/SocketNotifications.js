import { useSocketNotifications } from '../hooks/useSocketNotifications';

/**
 * Component that connects to Socket.io for real-time notifications when enabled in settings.
 * Renders nothing - just handles the socket connection side effect.
 */
function SocketNotifications() {
  useSocketNotifications();
  return null;
}

export default SocketNotifications;
