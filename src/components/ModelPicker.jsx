import { useEffect, useRef, useState } from 'react';

export default function ModelPicker({ models, model, setModel }) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const current = models.find((m) => m.id === model);
  const query = filter.toLowerCase();
  const list = models
    .filter((m) => !query || `${m.id} ${m.name}`.toLowerCase().includes(query))
    .slice(0, 60);

  function useCustom() {
    const id = filter.trim();
    if (!id.includes('/')) return;
    setModel(id);
    setOpen(false);
    setFilter('');
  }

  return (
    <div className="model-picker" ref={ref}>
      <button className="model-btn" onClick={() => setOpen((o) => !o)}>
        <span className="model-current">{current?.name || model}</span>
        <span className="chev">▾</span>
      </button>
      {open && (
        <div className="model-menu">
          <input
            autoFocus
            placeholder="Modell filtern oder ID eingeben …"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') useCustom();
            }}
          />
          <div className="model-list">
            {list.map((m) => (
              <button
                key={m.id}
                className={`model-item ${m.id === model ? 'selected' : ''}`}
                onClick={() => {
                  setModel(m.id);
                  setOpen(false);
                  setFilter('');
                }}
              >
                <span className="model-name">{m.name}</span>
                <span className="model-id">{m.id}</span>
              </button>
            ))}
            {list.length === 0 && <div className="thread-empty">Keine Treffer</div>}
          </div>
          {filter.includes('/') && (
            <button className="model-custom" onClick={useCustom}>
              „{filter.trim()}“ verwenden
            </button>
          )}
        </div>
      )}
    </div>
  );
}
