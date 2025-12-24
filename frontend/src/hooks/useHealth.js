import { useState, useEffect } from 'react';

export const useHealth = (url) => {
  const [s, setS] = useState({ type: 'checking', message: 'Verifying...' });
  useEffect(() => {
    const c = new AbortController();
    const check = async () => {
      try {
        const r = await fetch(`/api/health?url=${encodeURIComponent(url)}`, { signal: c.signal });
        setS(r.ok || [401, 403].includes(r.status) ? { type: 'online', message: 'OK' } :
             r.status === 503 ? { type: 'warning', message: '503 Unavailable' } :
             { type: 'offline', message: `Status: ${r.status}` });
      } catch (e) { if (e.name !== 'AbortError') setS({ type: 'offline', message: 'Connection Error' }); }
    };
    const t = setTimeout(check, Math.random() * 500);
    return () => { clearTimeout(t); c.abort(); };
  }, [url]);
  return s;
};
