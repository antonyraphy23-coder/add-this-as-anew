"use client";

import { type ComponentType, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

// OriginKit Builder manages this file: a Canvas design's props (its Controls panel), live. The canvas route draws a
// design with the props saved on its node in originkit-canvas.json; while a control moves, the builder posts
// `{ type: "design-props", design, props, final }` to the design's frame, which this draws at once (a client
// component), or fetches again once the change is saved (a server component, drawn on the server). Its background
// likewise: `{ type: "design-backdrop", design, backdrop }`, once saved, is painted at once and the route fetched again.
// Only for the builder's preview: an export and a publish leave it out with the canvas route.

type Props = Record<string, unknown>;

type DesignPropsMessage = { readonly type: "design-props"; readonly design: string; readonly props: Props; readonly final?: boolean };

const readMessage = (event: MessageEvent, id: string): DesignPropsMessage | undefined => {
  if (event.source !== window.parent) return undefined;
  const data = event.data as Partial<DesignPropsMessage> | null;
  if (data === null || typeof data !== "object" || data.type !== "design-props" || data.design !== id) return undefined;
  return typeof data.props === "object" && data.props !== null && !Array.isArray(data.props) ? (data as DesignPropsMessage) : undefined;
};

/** A client design drawn with its saved props, then with the builder's as they change. */
export function LiveDesign({ id, component: Design, initial }: { readonly id: string; readonly component: ComponentType<Props>; readonly initial: Props }) {
  const [props, setProps] = useState(initial);
  const saved = JSON.stringify(initial);
  const last = useRef(saved);
  useEffect(() => {
    if (last.current === saved) return;
    last.current = saved;
    setProps(JSON.parse(saved) as Props);
  }, [saved]);
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const message = readMessage(event, id);
      if (message !== undefined) setProps(message.props);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [id]);
  return <Design {...props} />;
}

/** A server design: drawn again (the route fetched anew) once a change to its props is saved. */
export function RefreshOnProps({ id }: { readonly id: string }) {
  const router = useRouter();
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (readMessage(event, id)?.final === true) router.refresh();
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [id, router]);
  return null;
}

type BackdropMessage = { readonly type: "design-backdrop"; readonly design: string; readonly backdrop: "site" | "dark" | "light" };

const readBackdrop = (event: MessageEvent, id: string): BackdropMessage | undefined => {
  if (event.source !== window.parent) return undefined;
  const data = event.data as Partial<BackdropMessage> | null;
  if (data === null || typeof data !== "object" || data.type !== "design-backdrop" || data.design !== id) return undefined;
  return data.backdrop === "site" || data.backdrop === "dark" || data.backdrop === "light" ? (data as BackdropMessage) : undefined;
};

/** A design's background (the route paints it from data-canvas-backdrop on its <main>), changed without a reload. */
export function BackdropFollower({ id }: { readonly id: string }) {
  const router = useRouter();
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const message = readBackdrop(event, id);
      if (message === undefined) return;
      // At once, then the route as the file has it now (the same value), so React's own copy agrees.
      document.querySelector(`main[data-canvas-backdrop]`)?.setAttribute("data-canvas-backdrop", message.backdrop);
      router.refresh();
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [id, router]);
  return null;
}
