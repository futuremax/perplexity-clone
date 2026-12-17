import express from 'express';
import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: '2mb' }));

const OPENROUTER = 'https://openrouter.ai/api/v1';
const DEFAULT_MODEL = process.env.DEFAULT_MODEL || 'openai/gpt-4o-mini';
const PORT = process.env.PORT || 8787;

const FALLBACK_MODELS = [
  { id: 'openai/gpt-4o-mini', name: 'GPT-4o mini' },
  { id: 'openai/gpt-4o', name: 'GPT-4o' },
  { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet' },
  { id: 'google/gemini-flash-1.5', name: 'Gemini Flash 1.5' },
  { id: 'meta-llama/llama-3.1-70b-instruct', name: 'Llama 3.1 70B' },
  { id: 'mistralai/mistral-large', name: 'Mistral Large' },
];

const FOCUS = {
  all: 'Prefer current web sources and answer factually and up to date.',
  academic: 'Prefer scholarly and academic sources such as journals, arXiv and university pages.',
  writing: 'Do not search the web. Write a well-structured, polished response in the language of the question. Do not add citations.',
  video: 'Prefer video platforms such as YouTube when citing sources.',
  social: 'Prefer community discussions on platforms such as Reddit, X and Stack Exchange.',
};

function systemPrompt(focus) {
  const f = FOCUS[focus] ?? FOCUS.all;
  return [
    'You are a precise AI answer engine in the style of a search assistant.',
    'Answer directly and concisely in the language of the question.',
    'Structure longer answers with short markdown headings and bullet lists.',
    'Cite sources inline with bracketed numbers like [1] that map to the search results in the order they were provided.',
    f,
  ].join(' ');
}

function openRouterHeaders() {
  return {
    Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
    'Content-Type': 'application/json',
    'HTTP-Referer': 'http://localhost:5173',
    'X-Title': 'Lumen Answer Engine',
  };
}

app.get('/api/models', async (_req, res) => {
  try {
    const r = await fetch(`${OPENROUTER}/models`);
    if (!r.ok) throw new Error(String(r.status));
    const data = await r.json();
    const models = (data.data || []).map((m) => ({ id: m.id, name: m.name }));
    res.json({ models });
  } catch {
    res.json({ models: FALLBACK_MODELS });
  }
});

app.post('/api/ask', async (req, res) => {
  const { query, history = [], focus = 'all', model } = req.body || {};
  if (!query || typeof query !== 'string') {
    return res.status(400).json({ error: 'query is required' });
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  const send = (event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

  const useWeb = focus !== 'writing';
  const chosenModel = (typeof model === 'string' && model.trim()) || DEFAULT_MODEL;

  const body = {
    model: chosenModel.replace(/:online$/, ''),
    stream: true,
    messages: [
      { role: 'system', content: systemPrompt(focus) },
      ...history
        .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
        .slice(-8)
        .map((m) => ({ role: m.role, content: m.content })),
      { role: 'user', content: query },
    ],
  };
  if (useWeb) body.plugins = [{ id: 'web', max_results: 8 }];

  try {
    const upstream = await fetch(`${OPENROUTER}/chat/completions`, {
      method: 'POST',
      headers: openRouterHeaders(),
      body: JSON.stringify(body),
    });

    if (!upstream.ok || !upstream.body) {
      const text = await upstream.text().catch(() => '');
      send('error', { message: `OpenRouter error ${upstream.status}: ${text.slice(0, 400)}` });
      return res.end();
    }

    const reader = upstream.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    let answer = '';
    const citations = [];
    const seenUrls = new Set();

    const collectAnnotations = (annotations) => {
      if (!Array.isArray(annotations)) return;
      for (const a of annotations) {
        const c = a?.url_citation;
        if (c?.url && !seenUrls.has(c.url)) {
          seenUrls.add(c.url);
          citations.push({ url: c.url, title: c.title || c.url, snippet: c.content || '' });
        }
      }
    };

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split('\n');
      buf = lines.pop();
      for (const line of lines) {
        const t = line.trim();
        if (!t.startsWith('data:')) continue;
        const payload = t.slice(5).trim();
        if (payload === '[DONE]') continue;
        try {
          const chunk = JSON.parse(payload);
          const delta = chunk.choices?.[0]?.delta ?? {};
          if (typeof delta.content === 'string' && delta.content) {
            answer += delta.content;
            send('delta', { text: delta.content });
          }
          const before = citations.length;
          collectAnnotations(delta.annotations);
          if (citations.length > before) send('sources', { sources: citations });
          if (Array.isArray(chunk.citations)) collectAnnotations(chunk.citations.map((u) => ({ url_citation: typeof u === 'string' ? { url: u } : u })));
        } catch {}
      }
    }

    if (citations.length) send('sources', { sources: citations });

    let related = [];
    if (answer) {
      try {
        const r = await fetch(`${OPENROUTER}/chat/completions`, {
          method: 'POST',
          headers: openRouterHeaders(),
          body: JSON.stringify({
            model: DEFAULT_MODEL,
            messages: [
              {
                role: 'system',
                content: 'Suggest exactly 3 short follow-up questions the user might ask next, in the language of the conversation. Reply with a JSON array of strings only.',
              },
              { role: 'user', content: `Question: ${query}\n\nAnswer: ${answer.slice(0, 2500)}` },
            ],
          }),
        });
        if (r.ok) {
          const data = await r.json();
          const raw = data.choices?.[0]?.message?.content || '[]';
          const cleaned = raw.replace(/```json|```/g, '').trim();
          const parsed = JSON.parse(cleaned.slice(cleaned.indexOf('['), cleaned.lastIndexOf(']') + 1));
          if (Array.isArray(parsed)) related = parsed.filter((q) => typeof q === 'string').slice(0, 3);
        }
      } catch {}
    }

    send('related', { related });
    send('done', { sources: citations, related });
    res.end();
  } catch (err) {
    send('error', { message: err?.message || 'Unknown server error' });
    res.end();
  }
});

const dist = path.join(__dirname, '..', 'dist');
app.use(express.static(dist));
app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));

app.listen(PORT, () => {
  console.log(`Lumen server listening on http://localhost:${PORT}`);
});
