export default function Sidebar({ threads, activeId, onSelect, onNew, onDelete, theme, onToggleTheme }) {
  return (
    <aside className="sidebar">
      <div className="logo">
        <span className="logo-dot" /> Lumen
      </div>
      <button className="btn-new" onClick={onNew}>
        + Neuer Thread
      </button>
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
      <button className="theme-toggle" onClick={onToggleTheme}>
        {theme === 'dark' ? '☀ Hell' : '☾ Dunkel'}
      </button>
    </aside>
  );
}
