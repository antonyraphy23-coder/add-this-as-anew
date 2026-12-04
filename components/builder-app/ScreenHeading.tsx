"use client";

// A page's main heading, visually hidden and in the server's HTML, for search engines and screen readers.
// The screens draw in the browser and some have an h1 of their own: this one steps aside while theirs is there.
import { useEffect, useRef, useState } from "react";

export default function ScreenHeading({ children }: { children: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const [needed, setNeeded] = useState(true);

  useEffect(() => {
    const check = () => {
      const others = Array.from(document.querySelectorAll("h1")).some((h) => h !== ref.current);
      setNeeded(!others);
    };
    check();
    const observer = new MutationObserver(check);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  return needed ? <h1 ref={ref} className="sr-only">{children}</h1> : null;
}
