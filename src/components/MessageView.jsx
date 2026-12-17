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

function renderAnswer(text, sources) {
  const html = marked.parse(text || '', { breaks: true });
  const withCites = html.replace(/\[(\d{1,2})\]/g, (match, n) => {
    const s = sources?.[Number(n) - 1];
    if (!s) return match;
    return `<a class="cite" href="${escapeAttr(s.url)}" target="_blank" rel="noreferrer" title="${escapeAttr(s.title || s.url)}">${n}</a>`;
  });
  return DOMPurify.sanitize(withCites, { ADD_ATTR: ['target'] });
}

export default function MessageView({ message, onRelated }) {
  const { role, content, sources = [], related = [], streaming, error } = message;

  if (role === 'user') {
    return <div className="msg-user">{content}</div>;
  }

  const searching = streaming && !content && sources.length === 0 && !error;

  return (
    <div className="msg-assistant">
      {sources.length > 0 && (
        <div className="sources-block">
          <div className="sources-label">Quellen</div>
          <div className="source-chips">
            {sources.map((s, i) => (
              <a key={s.url} className="source-chip" href={s.url} target="_blank" rel="noreferrer" title={s.title || s.url}>
                <span className="chip-num">{i + 1}</span>
                <img
                  className="chip-fav"
                  src={`https://www.google.com/s2/favicons?domain=${hostOf(s.url)}&sz=32`}
                  alt=""
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
                <span className="chip-host">{hostOf(s.url)}</span>
              </a>
            ))}
          </div>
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

      {content && <div className="answer" dangerouslySetInnerHTML={{ __html: renderAnswer(content, sources) }} />}

      {content && !streaming && (
        <div className="answer-actions">
          <button onClick={() => navigator.clipboard?.writeText(content)}>Kopieren</button>
        </div>
      )}

      {error && <div className="error-box">⚠ {error}</div>}

      {related.length > 0 && !streaming && (
        <div className="related">
          <div className="sources-label">Verwandte Fragen</div>
          <div className="related-chips">
            {related.map((q) => (
              <button key={q} className="related-chip" onClick={() => onRelated(q)}>
                {q}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
