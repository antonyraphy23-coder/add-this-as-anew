// New-user home (port of index.html + home-hybrid/): sidebar, flame panel, prompt tray. Layout CSS lives in Sidebar.css.
import StatusBar from '../../components/StatusBar/StatusBar.jsx';
import { useEffect } from 'react';
import TabBar from '../../components/TabBar/TabBar.jsx';
import Sidebar, { PromptTray, callPrompt, isMac } from '../../components/Sidebar/Sidebar.jsx';
import FlameBackground from '../../components/FlameBackground/FlameBackground.jsx';
import { SettingsHost, UsageChip } from '../../components/Settings/Settings.jsx';
import { GitHubImportHost } from '../../components/GitHubImport/GitHubImport.jsx';

export default function HomePage() {
  // ⌘K / Ctrl+K from anywhere: a new user has nothing to search yet, so it focuses the prompt.
  // Capture phase so other key handlers can't swallow it first.
  useEffect(() => {
    const h = e => { if ((isMac ? e.metaKey : e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); callPrompt(); } };
    window.addEventListener('keydown', h, true);
    return () => window.removeEventListener('keydown', h, true);
  }, []);

  return (
    <div className="page page-home has-tabs" data-ext-variant="page" data-new-user="">
      <TabBar />
      <Sidebar onNewProject={callPrompt} newUser />
      <main className="main">
        <FlameBackground />
        <h1>What are you launching today?</h1>
        <UsageChip />
        <PromptTray newUser />
      </main>
      <StatusBar />
      <SettingsHost />
      <GitHubImportHost />
    </div>
  );
}
