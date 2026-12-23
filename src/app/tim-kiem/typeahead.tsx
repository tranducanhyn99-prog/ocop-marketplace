'use client';
import { useEffect, useState } from 'react';
export function Typeahead({ query, group }: { query: string; group: string }) {
  const [q, set] = useState(query),
    [suggest, show] = useState<string[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      if (q.trim().length < 2) return;
      try {
        const params = new URLSearchParams(window.location.search);
        params.set('q', q);
        params.set('group', group);
        params.delete('page');
        const response = await fetch('/api/tim-kiem?' + params, { signal: controller.signal });
        if (response.ok) {
          const data = await response.json();
          show([...data.items, ...data.suggestions].slice(0, 6).map((x) => x.name));
        }
      } catch {
        /* Keep regular form search available offline. */
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, group]);
  return (
    <label>
      Từ khóa
      <input
        name="q"
        list="matches"
        value={q}
        maxLength={120}
        onChange={(e) => {
          set(e.target.value);
          show([]);
        }}
      />
      <datalist id="matches">
        {suggest.map((name, i) => (
          <option key={i} value={name} />
        ))}
      </datalist>
    </label>
  );
}
