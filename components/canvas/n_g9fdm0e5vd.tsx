import BuilderScreen from "@/components/builder-app/Screen";
import "@/components/canvas/n_gs807u5a19/caps.css";
import "@/components/canvas/n_g9fdm0e5vd/login.css";

// The "Tagline, caps & tracked" opening that becomes the log-in screen:
// once the logo has landed it glides to the top, then the Log in button surfaces near the bottom.
export default function Screen() {
  return (
    <div className="splash-caps-take caps-login">
      <BuilderScreen route="/splash?hold&tagline" heading="Log in to OriginKit" />
      <div className="caps-login__layer">
        <div className="caps-login__about">
          <p className="caps-login__welcome">Welcome to OriginKit</p>
          <p className="caps-login__line">Good to see you. Log in and let&apos;s create something.</p>
        </div>
        <a className="caps-login__btn" href="/login-split">Log in</a>
      </div>
    </div>
  );
}
