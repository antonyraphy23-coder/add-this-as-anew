// <Prompt /> — the home prompt box: textarea, attached chips, and the bar
// (Attach with its menu, Components, model button + picker, Voice, Send). Root: <div className="prompt" id="prompt">.
// Two states: empty → the round white button is Voice (nothing to send yet);
// typing → Voice drops to a plain icon and the white button becomes Send.
// The page provides placement (the .prompt-tray wrapper on the homes).
import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowUp, Grid2x2Plus, Mic } from 'lucide-react';
import AttachMenu, { AttachChips } from '../AttachMenu/AttachMenu.jsx';
import ModelPicker from '../ModelPicker/ModelPicker.jsx';
import './Prompt.css';

export default function Prompt() {
  const [attached, setAttached] = useState([]);   // { kind: 'file'|'github'|'figma'|'skill'|'plugin', label }
  const [text, setText] = useState('');
  const typing = text.trim().length > 0;
  const box = useRef(null);
  useLayoutEffect(() => {   // grow with the text (writing area 52px → ~8 lines), then scroll
    const t = box.current; if (!t) return;
    t.style.height = 'auto'; t.style.height = `${Math.min(Math.max(t.scrollHeight, 52), 196)}px`;
  }, [text]);
  return (
    <div className={`prompt${typing ? ' is-typing' : ''}`} id="prompt">
      <textarea ref={box} id="prompt-input" aria-label="Describe what to build" rows={1} value={text} onChange={e => setText(e.target.value)}
        placeholder="What it makes, who it's for, the tone, and what visitors should do next" />
      <AttachChips attached={attached} onRemove={i => setAttached(attached.filter((_, k) => k !== i))} />
      <div className="bar">
        <AttachMenu attached={attached} onAdd={a => setAttached(list => [...list, a])} />
        <button className="btn icon" aria-label="Components" title="Add a component"><Grid2x2Plus /></button>
        <span className="spacer" />
        <ModelPicker />
        {/* ponytail: Send and Voice are visual only until the agent connection exists */}
        {typing ? <>
          <button className="btn icon" aria-label="Voice"><Mic /></button>
          <button className="btn icon send" aria-label="Send"><ArrowUp /></button>
        </> : <button className="btn icon send is-voice" aria-label="Voice"><Mic /></button>}
      </div>
    </div>
  );
}
