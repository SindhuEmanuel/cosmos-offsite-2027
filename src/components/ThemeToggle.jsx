import { Moon, Sun } from 'lucide-react';
import { toggleTheme, useTheme } from '../lib/theme';

export default function ThemeToggle({ className = '' }) {
  const theme = useTheme();
  const light = theme === 'light';
  return (
    <button type="button" className={`theme-toggle ${className}`} onClick={toggleTheme}
      aria-label={light ? 'Switch to dark theme' : 'Switch to light theme'} title={light ? 'Dark theme' : 'Light theme'}>
      {light ? <Moon size={18} /> : <Sun size={18} />}
    </button>
  );
}
