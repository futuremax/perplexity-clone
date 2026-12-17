import { marked } from 'marked';
import DOMPurify from 'dompurify';

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function escapeAttr(s) {
  return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function renderAnswer(text, sources, streaming) {
  const html = marked.parse(text || '', { breaks: true });
  const withCites = html.replace(/\[(\d{1,2})\]/g, (match, n) => {
    const s = sources?.[Number(n) - 1];
    if (!s) return match;
    return `<a class="cite" href="${escapeAttr(s.url)}" target="_blank" rel="noreferrer" title="${escapeAttr(s.title || s.url)}">${n}</a>`;
  });
  const cursor = streaming ? '<span class="stream-cursor"></span>' : '';
  return DOMPurify.sanitize(withCites + cursor, { ADD_ATTR: ['target'] });
}

function truncateTitle(title, host) {
  const t = (title || '').replace(/\s+/g, ' ').trim();
  const fallback = host;
  if (t.length <= 60) return t || fallback;
  return t.slice(0, 57).trimEnd() + '…';
}

export default function MessageView({ message, onRelated }) {
  const { role, content, sources = [], related = [], streaming, error } = message;

  if (role === 'user') {
    return <h2 className="query-heading">{content}</h2>;
  }

  const searching = streaming && !content && sources.length === 0 && !error;

  return (
    <div className="msg-assistant">
      {sources.length > 0 && (
        <div className="sources-carousel">
          {sources.map((s, i) => {
            const host = hostOf(s.url);
            return (
              <a key={s.url} className="source-card" href={s.url} target="_blank" rel="noreferrer" title={s.title || s.url}>
                <span className="source-card-top">
                  <span className="source-num">{i + 1}</span>
                  <img
                    className="source-fav"
                    src={`https://www.google.com/s2/favicons?domain=${host}&sz=32`}
                    alt=""
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                  <span className="source-domain">{host}</span>
                </span>
                <span className="source-title">{truncateTitle(s.title, host)}</span>
              </a>
            );
          })}
        </div>
      )}

      {searching && (
        <div className="searching">
          Durchsuche das Web
          <span className="dots">
            <i>.</i>
            <i>.</i>
            <i>.</i>
          </span>
        </div>
      )}

      {content && (
        <div className="answer" dangerouslySetInnerHTML={{ __html: renderAnswer(content, sources, streaming) }} />
      )}

      {content && !streaming && (
        <div className="answer-actions">
          <button onClick={() => navigator.clipboard?.writeText(content)}>Kopieren</button>
        </div>
      )}

      {error && <div className="error-box">⚠ {error}</div>}

      {related.length > 0 && !streaming && (
        <div className="related">
          <div className="related-label">Verwandte</div>
          <div className="related-list">
            {related.map((q) => (
              <button key={q} className="related-item" onClick={() => onRelated(q)}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
                {q}
                <span className="related-arrow">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
