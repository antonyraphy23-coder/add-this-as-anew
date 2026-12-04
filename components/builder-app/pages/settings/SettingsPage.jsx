// /settings — the Settings window (Usage) open over Home; /settings/account opens it on Account.
// Closing the window goes back to /home-projects. The window itself is the shared <SettingsHost /> (components/Settings); this page only opens it on load.
import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import HomeProjectsPage from '../home-projects/HomeProjectsPage.jsx';
import { emit, on } from '../../lib/bus.js';
import { withTheme } from '../../lib/theme.js';

export default function SettingsPage() {
  const { section = 'usage' } = useParams();
  const navigate = useNavigate();
  useEffect(() => { emit('settings:open', section); }, [section]);   // SettingsHost (inside Home) is already listening
  useEffect(() => on('settings:closed', () => navigate(withTheme('/home-projects'), { replace: true })), [navigate]);   // closing lands on Home
  return <HomeProjectsPage />;
}
