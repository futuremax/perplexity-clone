import { useEffect, useRef, useState } from 'react';
import { ask, fetchModels } from './api.js';
import Sidebar from './components/Sidebar.jsx';
import SearchBar from './components/SearchBar.jsx';
import MessageView from './components/MessageView.jsx';
import ModelPicker from './components/ModelPicker.jsx';

const STORAGE_KEY = 'lumen.threads.v1';

const SugIcon = ({ d }) => (
  <svg className="sug-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const SUGGESTIONS = [
  {
    icon: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-3.5-3.5',
    title: 'Recherchieren',
    desc: 'Aktuelle Fakten und Neuigkeiten aus dem Web',
    query: 'Was sind die wichtigsten Entwicklungen in der KI-Forschung?',
  },
  {
    icon: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5',
    title: 'Akademisch',
    desc: 'Paper, Studien und wissenschaftliche Quellen',
    query: 'Fasse die wichtigsten aktuellen Studien zur Wirkung von Kaffee auf die Gesundheit zusammen',
  },
  {
    icon: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
    title: 'Schreiben',
    desc: 'Texte entwerfen, überarbeiten und verbessern',
    query: 'Schreibe eine höfliche E-Mail, um ein Meeting um einen Tag zu verschieben',
  },
  {
    icon: 'M23 7l-7 5 7 5V7zM14 5H3a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2z',
    title: 'Video',
    desc: 'Erklärvideos und Tutorials zu Themen finden',
    query: 'Die besten YouTube-Videos, um React von Grund auf zu lernen',
  },
];

export default function App() {
  const [threads, setThreads] = useState(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [activeId, setActiveId] = useState(null);
  const [focus, setFocus] = useState('all');
  const [models, setModels] = useState([]);
  const [model, setModel] = useState(() => localStorage.getItem('lumen.model') || 'openai/gpt-4o-mini');
  const [theme, setTheme] = useState(() => localStorage.getItem('lumen.theme') || 'light');
  const [busy, setBusy] = useState(false);
  const [seed, setSeed] = useState(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('lumen.theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('lumen.model', model);
  }, [model]);

  useEffect(() => {
    fetchModels().then(setModels);
  }, []);

  useEffect(() => {
    const clean = threads.map((t) => ({
      ...t,
      messages: (t.messages || []).map((m) => ({ ...m, streaming: false })),
    }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  }, [threads]);

  const activeThread = threads.find((t) => t.id === activeId) || null;

  function updateMessage(threadId, msgId, patch) {
    setThreads((prev) =>
      prev.map((t) =>
        t.id !== threadId
          ? t
          : { ...t, messages: t.messages.map((m) => (m.id !== msgId ? m : { ...m, ...patch })) },
      ),
    );
  }

  async function runAsk(query, threadId, baseHistory) {
    const assistantId = `a${Date.now()}${Math.random().toString(36).slice(2, 7)}`;
    setThreads((prev) =>
      prev.map((t) =>
        t.id !== threadId
          ? t
          : {
              ...t,
              messages: [
                ...t.messages,
                { id: assistantId, role: 'assistant', content: '', sources: [], related: [], streaming: true, error: null },
              ],
            },
      ),
    );

    setBusy(true);
    try {
      await ask({
        query,
        history: baseHistory,
        focus,
        model,
        onDelta: (text) =>
          setThreads((prev) =>
            prev.map((t) =>
              t.id !== threadId
                ? t
                : {
                    ...t,
                    messages: t.messages.map((m) =>
                      m.id !== assistantId ? m : { ...m, content: m.content + text },
                    ),
                  },
            ),
          ),
        onSources: (sources) => updateMessage(threadId, assistantId, { sources }),
        onRelated: (related) => updateMessage(threadId, assistantId, { related }),
        onError: (message) => updateMessage(threadId, assistantId, { error: message, streaming: false }),
        onDone: () => updateMessage(threadId, assistantId, { streaming: false }),
      });
      updateMessage(threadId, assistantId, { streaming: false });
    } catch (err) {
      updateMessage(threadId, assistantId, { error: err.message, streaming: false });
    } finally {
      setBusy(false);
    }
  }

  function submit(query) {
    if (!query.trim() || busy) return;
    setSeed(null);

    let threadId = activeId;
    if (!threadId || !threads.some((t) => t.id === threadId)) {
      threadId = `t${Date.now()}`;
      const userMsg = { id: `u${Date.now()}`, role: 'user', content: query };
      const thread = { id: threadId, title: query.slice(0, 60), createdAt: Date.now(), messages: [userMsg] };
      setThreads((prev) => [thread, ...prev]);
      setActiveId(threadId);
      runAsk(query, threadId, []);
    } else {
      const userMsg = { id: `u${Date.now()}`, role: 'user', content: query };
      const thread = threads.find((t) => t.id === threadId);
      const history = (thread?.messages || []).map((m) => ({ role: m.role, content: m.content }));
      setThreads((prev) =>
        prev.map((t) => (t.id === threadId ? { ...t, messages: [...t.messages, userMsg] } : t)),
      );
      runAsk(query, threadId, history);
    }
  }

  function newThread() {
    setActiveId(null);
    setSeed(null);
  }

  function deleteThread(id) {
    setThreads((prev) => prev.filter((t) => t.id !== id));
    if (activeId === id) setActiveId(null);
  }

  return (
    <div className="app">
      <Sidebar
        threads={threads}
        activeId={activeId}
        onSelect={setActiveId}
        onNew={newThread}
        onDelete={deleteThread}
        theme={theme}
        onToggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      />
      <main className="main">
        {!activeThread ? (
          <div className="home">
            <div className="home-inner">
              <div className="home-wordmark">lumen</div>
              <SearchBar onSubmit={submit} focus={focus} setFocus={setFocus} busy={busy} autoFocus seed={seed} />
              <div className="suggestion-grid">
                {SUGGESTIONS.map((s) => (
                  <button key={s.title} className="suggestion-card" onClick={() => submit(s.query)}>
                    <SugIcon d={s.icon} />
                    <span className="sug-text">
                      <span className="sug-title">{s.title}</span>
                      <span className="sug-desc">{s.desc}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <ThreadView
            thread={activeThread}
            models={models}
            model={model}
            setModel={setModel}
            focus={focus}
            setFocus={setFocus}
            busy={busy}
            onSubmit={submit}
            onRelated={submit}
            onNewThread={newThread}
          />
        )}
      </main>
    </div>
  );
}

function ThreadView({ thread, models, model, setModel, focus, setFocus, busy, onSubmit, onRelated, onNewThread }) {
  const scrollRef = useRef(null);
  const stickRef = useRef(true);
  const last = thread.messages[thread.messages.length - 1];

  const scrollToBottom = () => {
    const el = scrollRef.current;
    if (el && stickRef.current) el.scrollTop = el.scrollHeight;
  };

  useEffect(scrollToBottom, [thread.messages.length]);
  useEffect(scrollToBottom, [last?.content]);

  return (
    <div className="thread-view">
      <header className="topbar">
        <ModelPicker models={models} model={model} setModel={setModel} />
        <div className="topbar-spacer" />
        <button className="ghost-btn" onClick={onNewThread}>
          Neuer Thread
        </button>
      </header>
      <div
        className="messages"
        ref={scrollRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 140;
        }}
      >
        <div className="messages-inner">
          {thread.messages.map((m) => (
            <MessageView key={m.id} message={m} onRelated={onRelated} />
          ))}
        </div>
      </div>
      <div className="followup">
        <SearchBar compact onSubmit={onSubmit} focus={focus} setFocus={setFocus} busy={busy} />
      </div>
    </div>
  );
}
