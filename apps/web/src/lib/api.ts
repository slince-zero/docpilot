import { useEffect, useState } from 'react';

export interface HealthInfo {
  ok: boolean;
  provider?: string;
  model?: string;
  error?: string;
}

export interface DocumentInfo {
  id: string;
  title: string;
  source: string;
  chunks: number;
}

/** 简单的 GET 请求 Hook（只在挂载时请求一次） */
export function useJson<T>(url: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    let alive = true;
    fetch(url)
      .then(async (res) => {
        const body = (await res.json().catch(() => undefined)) as
          | (T & { error?: string })
          | undefined;
        if (!alive) return;
        if (body !== undefined) setData(body);
        if (!res.ok) setError(body?.error ?? `${res.status} ${res.statusText}`);
      })
      .catch((err: unknown) => {
        if (alive) setError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      alive = false;
    };
  }, [url]);

  return { data, error };
}
