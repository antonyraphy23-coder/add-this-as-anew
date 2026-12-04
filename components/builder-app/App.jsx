import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import SplashPage from './pages/splash/SplashPage.jsx';
import LoginPage from './pages/login/LoginPage.jsx';
import LoginSplitPage from './pages/login-split/LoginSplitPage.jsx';
import HomePage from './pages/home/HomePage.jsx';
import HomeProjectsPage from './pages/home-projects/HomeProjectsPage.jsx';
import DraftNewPage from './pages/draft-new/DraftNewPage.jsx';
import DraftPage from './pages/draft/DraftPage.jsx';
import SettingsPage from './pages/settings/SettingsPage.jsx';
import PluginsSkillsPage from './pages/plugins-skills/PluginsSkillsPage.jsx';
import DraftCanvasPage from './pages/draft-canvas/DraftCanvasPage.jsx';
import DraftAnalyticsPage from './pages/draft-analytics/DraftAnalyticsPage.jsx';
import DraftDataPage from './pages/draft-data/DraftDataPage.jsx';

const StatesPage = lazy(() => import('./pages/states/StatesPage.jsx'));   // developer handoff boards, loaded on demand

// One route per screen. Each page lives in its own folder under src/pages/.
export default function App() {
  return (
    <Routes>
      <Route path="/splash" element={<SplashPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/login-split" element={<LoginSplitPage />} />
      <Route path="/" element={<HomePage />} />
      <Route path="/home-projects" element={<HomeProjectsPage />} />
      <Route path="/draft/new" element={<DraftNewPage />} />
      <Route path="/draft" element={<DraftPage />} />
      <Route path="/draft/analytics" element={<DraftAnalyticsPage />} />
      <Route path="/draft/data" element={<DraftDataPage />} />
      <Route path="/draft/canvas" element={<DraftCanvasPage />} />
      <Route path="/settings/:section?" element={<SettingsPage />} />
      <Route path="/plugins/:tab?" element={<PluginsSkillsPage />} />
      <Route path="/states/:board?" element={<Suspense fallback={null}><StatesPage /></Suspense>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
