export async function ask({ query, history, focus, model, onDelta, onSources, onRelated, onDone, onError, signal }) {
  const res = await fetch('/api/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, history, focus, model }),
    signal,
  });

  if (!res.ok || !res.body) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {}
    throw new Error(message);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const parts = buf.split('\n\n');
    buf = parts.pop();
    for (const part of parts) {
      let event = 'message';
      let data = '';
      for (const line of part.split('\n')) {
        if (line.startsWith('event:')) event = line.slice(6).trim();
        else if (line.startsWith('data:')) data += line.slice(5).trim();
      }
      if (!data) continue;
      let payload;
      try {
        payload = JSON.parse(data);
      } catch {
        continue;
      }
      if (event === 'delta') onDelta?.(payload.text);
      else if (event === 'sources') onSources?.(payload.sources);
      else if (event === 'related') onRelated?.(payload.related);
      else if (event === 'done') onDone?.(payload);
      else if (event === 'error') onError?.(payload.message);
    }
  }
}

export async function fetchModels() {
  try {
    const res = await fetch('/api/models');
    if (!res.ok) throw new Error(String(res.status));
    const data = await res.json();
    return Array.isArray(data.models) && data.models.length ? data.models : [];
  } catch {
    return [];
  }
}
