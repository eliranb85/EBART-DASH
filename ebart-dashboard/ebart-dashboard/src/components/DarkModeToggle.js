import React from 'react';
import { useDarkMode } from '../contexts/DarkModeContext';
import './DarkModeToggle.css';

const DarkModeToggle = () => {
  const { isDarkMode, toggleDarkMode } = useDarkMode();

  return (
    <div className="dark-mode-toggle-container">
      <label className="dark-mode-switch" title={isDarkMode ? 'מעבר למצב בהיר' : 'מעבר למצב כהה'}>
        <input
          type="checkbox"
          checked={isDarkMode}
          onChange={toggleDarkMode}
          className="dark-mode-checkbox"
        />
        <span className="dark-mode-slider">
          <span className="dark-mode-icon">🌙</span>
          <span className="dark-mode-icon">☀️</span>
        </span>
      </label>
    </div>
  );
};

export default DarkModeToggle;

