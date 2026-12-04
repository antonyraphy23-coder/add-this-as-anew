import { useNavigate } from 'react-router-dom';
import FlameBackground, { ignite } from '../../components/FlameBackground/FlameBackground.jsx';
import ThemeSwitch from '../../components/ThemeSwitch/ThemeSwitch.jsx';
import { withTheme } from '../../lib/theme.js';
import './login.css';

export default function LoginPage() {
  const navigate = useNavigate();
  const logIn = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return navigate(withTheme('/login-split'));
    ignite();
    setTimeout(() => navigate(withTheme('/login-split'), { viewTransition: true }), 380);
  };

  return (
    <div className="page page-login">
      <main className="panel">
        <FlameBackground />

        <div className="brand"><img src="/assets/logo.svg" alt="" />OriginKit</div>

        <div className="intro">
          <h1>Launch something bold</h1>
          <p>Design and ship websites by chatting with AI</p>
        </div>

        <div className="actions">
          <button className="btn primary" onClick={logIn}>Log in</button>
          <button className="btn secondary">Sign up</button>
          <p className="legal">By continuing, you agree to our <a href="#">Terms and Conditions</a> and <a href="#">Privacy Policy</a></p>
        </div>
      </main>
      <ThemeSwitch />
    </div>
  );
}
