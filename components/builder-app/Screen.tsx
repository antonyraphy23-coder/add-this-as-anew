"use client";

// One screen of the OriginKit builder app (ported from the originkit-builder repo), shown at its own route.
// The app reads the URL and storage as it loads, so it runs in the browser only; navigation inside it stays in
// its own memory router, so clicking through the screens works in a page or a Canvas frame alike.
import dynamic from "next/dynamic";
import ScreenHeading from "./ScreenHeading";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/theme-dark.css";

const Host = dynamic(() => import("./Host"), {
  ssr: false,
  loading: () => <div className="builder-screen" />,
});

// heading: the page's main heading, in the server's HTML until the screen draws one of its own (ScreenHeading).
export default function BuilderScreen({ route, heading }: { route: string; heading?: string }) {
  return (
    <>
      {heading && <ScreenHeading>{heading}</ScreenHeading>}
      <div className="builder-screen">
        <Host route={route} />
      </div>
    </>
  );
}
