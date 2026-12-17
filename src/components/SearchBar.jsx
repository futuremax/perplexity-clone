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
  const taRef = useRef(null);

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

  function submit() {
    const q = value.trim();
    if (!q || busy) return;
    onSubmit(q);
    setValue('');
  }

  return (
    <div className={`search-shell ${compact ? 'compact' : ''}`}>
      <textarea
        ref={taRef}
        rows={1}
        value={value}
        placeholder="Stelle eine beliebige Frage …"
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            submit();
          }
        }}
      />
      <div className="search-controls">
        <div className="mode-chips">
          {FOCUS_MODES.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`mode-chip ${f.id === focus ? 'active' : ''}`}
              onClick={() => setFocus(f.id)}
            >
              <span className="mode-icon">{f.icon}</span>
              {f.label}
            </button>
          ))}
        </div>
        <div className="search-actions">
          <button type="button" className="ghost-attach" title="Anhänge: bald verfügbar" disabled>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="m21.4 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
            </svg>
          </button>
          <button type="button" className="submit-btn" onClick={submit} disabled={busy || !value.trim()}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 19V5M5 12l7-7 7 7" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
