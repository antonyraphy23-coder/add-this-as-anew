"use client";

// How the server signs you in: a card that says what's picked, with the choices in a list under it.
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown, LockKeyhole } from "lucide-react";

export type SignIn = "none" | "key" | "bearer" | "oauth";
const WAYS: [SignIn, string, string, string][] = [
  ["none", "None", "No sign-in", "Only for servers that are open to anyone."],
  ["key", "API key", "API key", "Paste the key below."],
  ["bearer", "Bearer token", "Bearer token", "Paste the token below."],
  ["oauth", "OAuth", "OAuth", "Your browser opens to sign in after you add it."],
];

export default function SignInPicker({ value, onPick }: { value: SignIn; onPick: (v: SignIn) => void }) {
  const id = useId(), button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const now = WAYS.findIndex(([v]) => v === value), [, , title, about] = WAYS[now];
  const show = () => { setAt(now); setOpen(true); };
  const pick = (i: number) => { onPick(WAYS[i][0]); setOpen(false); };

  const key = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey) return;
    if (e.key === "Escape" && open) {
      // closes the list only, not the dialog around it
      e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); setOpen(false);
    } else if (e.key === "Tab") setOpen(false);
    else if (["ArrowDown", "ArrowUp", "Home", "End", "Enter", " "].includes(e.key)) {
      e.preventDefault();
      if (!open) show();
      else if (e.key === "Enter" || e.key === " ") pick(at);
      else setAt(e.key === "Home" ? 0 : e.key === "End" ? WAYS.length - 1 : Math.min(WAYS.length - 1, Math.max(0, at + (e.key === "ArrowDown" ? 1 : -1))));
    }
  };

  return (
    <div className="mcn-field">
      <div className="mcn-label"><b id={`${id}-label`}>Sign-in</b></div>
      <div className="mcn-pick">
        <button ref={button} type="button" role="combobox" className="mcn-card" aria-haspopup="listbox" aria-expanded={open} aria-controls={`${id}-list`}
          aria-labelledby={`${id}-label ${id}-now`} aria-describedby={`${id}-about`} aria-activedescendant={open ? `${id}-${at}` : undefined}
          onClick={() => { button.current?.focus(); if (open) setOpen(false); else show(); }} onBlur={() => setOpen(false)} onKeyDown={key}>
          <LockKeyhole aria-hidden="true" />
          <span><strong id={`${id}-now`}>{title}</strong><small id={`${id}-about`}>{about}</small></span>
          <ChevronDown aria-hidden="true" />
        </button>
        <ul id={`${id}-list`} role="listbox" aria-labelledby={`${id}-label`} className="mcn-list" hidden={!open}>
          {WAYS.map(([v, label], i) => (
            <li key={v} id={`${id}-${i}`} role="option" aria-selected={v === value} className={i === at ? "mcn-at" : undefined}
              onPointerMove={() => setAt(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(i)}>
              {label}{v === value && <Check aria-hidden="true" />}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
