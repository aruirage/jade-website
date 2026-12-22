import { useEffect, useState } from 'react';
import { LANDING_IMAGE } from '../config/assets';
import { LoadingScene } from '../scenes/LoadingScene';
import { LandingScene } from '../scenes/LandingScene';
import type { AppState } from './state';

export function App() {
  const [state, setState] = useState<AppState>('loading');
  const [failed, setFailed] = useState(false);
  const [retries, setRetries] = useState(0);
  useEffect(() => {
    let live = true;
    setFailed(false);
    const startedAt = performance.now();
    const image = new Image(); image.src = LANDING_IMAGE;
    image.decode().then(() => {
      const remainingLoadingTime = Math.max(0, 1400 - (performance.now() - startedAt));
      window.setTimeout(() => { if (live) setState('reveal'); }, remainingLoadingTime);
    }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [retries]);
  useEffect(() => {
    if (state !== 'reveal') return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setState('ready'), reduced ? 1 : 1000);
    return () => window.clearTimeout(timer);
  }, [state]);
  const enter = () => {
    if (state !== 'ready') return;
    setState('entering');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(() => setState('landing'), reduced ? 1 : 1500);
  };
  if (state === 'landing') return <LandingScene />;
  return <LoadingScene state={state} failed={failed} onEnter={enter} onRetry={() => {setState('loading'); setRetries((x) => x + 1);}} />;
}
