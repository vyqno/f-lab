import { useEffect, useState } from 'react';
export const STORAGE_KEY = 'f-lab-counter-v1';
export function parseSavedCount(raw) {
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === 'number' && Number.isSafeInteger(parsed) ? parsed : 0;
  } catch { return 0; }
}
export default function usePersistentCounter() {
  const [count, setCount] = useState(() => {
    try { return parseSavedCount(window.localStorage.getItem(STORAGE_KEY)); }
    catch { return 0; }
  });
  const [saved, setSaved] = useState(true);
  useEffect(() => {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(count)); setSaved(true); }
    catch { setSaved(false); }
  }, [count]);
  useEffect(() => {
    function sync(event) {
      if (event.key === STORAGE_KEY || event.key === null) setCount(parseSavedCount(event.newValue));
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  function change(delta) {
    setCount(previous => {
      const next = previous + delta;
      return Number.isSafeInteger(next) ? next : previous;
    });
  }
  return { count, saved, change, reset: () => setCount(0) };
}
