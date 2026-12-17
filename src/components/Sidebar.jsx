const MarkIcon = () => (
  <svg
    className="brand-mark"
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
  >
    <path d="M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17" />
  </svg>
);

const NavIcon = ({ d }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const ICONS = {
  home: 'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z',
  compass: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.5 5.5-2.6 6-6 2.6 2.6-6z',
  library: 'M6 3h12v18l-6-4.5L6 21z',
  sun: 'M12 4V2m0 20v-2m8-8h2M2 12h2m13.7-5.7 1.4-1.4M4.9 19.1l1.4-1.4m0-11.4L4.9 4.9m14.2 14.2-1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
};

export default function Sidebar({ threads, activeId, onSelect, onNew, onDelete, theme, onToggleTheme }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <MarkIcon />
        lumen
      </div>

      <button className={`nav-item ${activeId == null ? 'active' : ''}`} onClick={onNew}>
        <NavIcon d={ICONS.home} />
        Start
      </button>
      <button className="nav-item" title="Bald verfügbar" disabled>
        <NavIcon d={ICONS.compass} />
        Entdecken
      </button>
      <button className="nav-item" title="Bald verfügbar" disabled>
        <NavIcon d={ICONS.library} />
        Bibliothek
      </button>

      <div className="section-label">Threads</div>
      <div className="thread-list">
        {threads.length === 0 && <div className="thread-empty">Noch keine Threads</div>}
        {threads.map((t) => (
          <div
            key={t.id}
            className={`thread-item ${t.id === activeId ? 'active' : ''}`}
            onClick={() => onSelect(t.id)}
          >
            <span className="thread-title">{t.title || 'Ohne Titel'}</span>
            <button
              className="thread-delete"
              title="Thread löschen"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(t.id);
              }}
            >
              ×
            </button>
          </div>
        ))}
      </div>

      <div className="sidebar-footer">
        <button className="theme-toggle" onClick={onToggleTheme}>
          <NavIcon d={theme === 'light' ? ICONS.moon : ICONS.sun} />
          {theme === 'light' ? 'Dunkles Design' : 'Helles Design'}
        </button>
      </div>
    </aside>
  );
}
