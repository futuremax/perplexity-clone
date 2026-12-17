import { useEffect, useRef, useState } from 'react';

export const FOCUS_MODES = [
  { id: 'all', label: 'Alles', icon: '🌐' },
  { id: 'academic', label: 'Akademisch', icon: '🎓' },
  { id: 'writing', label: 'Schreiben', icon: '✍' },
  { id: 'video', label: 'Video', icon: '▶' },
  { id: 'social', label: 'Sozial', icon: '💬' },
];

export default function SearchBar({ onSubmit, focus, setFocus, busy, compact, autoFocus, seed }) {
  const [value, setValue] = useState('');
  const [focusOpen, setFocusOpen] = useState(false);
  const taRef = useRef(null);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (autoFocus) taRef.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    if (seed != null) {
      setValue(seed);
      taRef.current?.focus();
    }
  }, [seed]);

  useEffect(() => {
    const el = taRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 160) + 'px';
  }, [value]);

  useEffect(() => {
    if (!focusOpen) return undefined;
    const close = (e) => {
      if (!wrapRef.current?.contains(e.target)) setFocusOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [focusOpen]);

  function submit() {
    const q = value.trim();
    if (!q || busy) return;
    onSubmit(q);
    setValue('');
  }

  const current = FOCUS_MODES.find((f) => f.id === focus) || FOCUS_MODES[0];

  return (
    <div className={`searchbar ${compact ? 'compact' : ''}`} ref={wrapRef}>
      <div className="focus-wrap">
        <button type="button" className="focus-btn" onClick={() => setFocusOpen((o) => !o)}>
          <span>{current.icon}</span>
          <span>{current.label}</span>
          <span className="chev">▾</span>
        </button>
        {focusOpen && (
          <div className="focus-menu">
            {FOCUS_MODES.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`focus-item ${f.id === focus ? 'selected' : ''}`}
                onClick={() => {
                  setFocus(f.id);
                  setFocusOpen(false);
                }}
              >
                <span>{f.icon}</span>
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>
      <textarea
        ref={taRef}
        rows={1}
        value={value}
        placeholder="Stelle eine Frage oder suche etwas …"
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            submit();
          }
        }}
      />
      <button
        type="button"
        className={`submit-btn ${busy ? 'busy' : ''}`}
        onClick={submit}
        disabled={busy || !value.trim()}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 19V5M5 12l7-7 7 7" />
        </svg>
      </button>
    </div>
  );
}
