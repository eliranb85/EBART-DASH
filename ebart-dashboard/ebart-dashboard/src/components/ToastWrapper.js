import { ToastContainer } from 'react-toastify';
import { useDarkMode } from '../contexts/DarkModeContext';
import { useNotifications } from '../contexts/NotificationContext';

function ToastWrapper() {
  const { isDarkMode } = useDarkMode();
  const { settings } = useNotifications();

  return (
    <ToastContainer
      position={settings.position || 'top-left'}
      rtl
      theme={isDarkMode ? 'dark' : 'light'}
    />
  );
}

export default ToastWrapper;
