// /plugins — the Plugins & skills page open on Plugins; /plugins/skills opens it on Skills.
// The page itself is the shared <PluginsSkillsNav /> in the sidebar; this only opens it on load, so "Back to app" lands on Home.
import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import HomeProjectsPage from '../home-projects/HomeProjectsPage.jsx';
import { manage } from '../../components/PluginsSkills/store.js';

export default function PluginsSkillsPage() {
  const { tab } = useParams();
  useEffect(() => { manage(tab === 'skills' ? 'skills' : 'plugins'); }, [tab]);   // PluginsSkillsNav (inside Home) is already listening
  return <HomeProjectsPage />;
}
