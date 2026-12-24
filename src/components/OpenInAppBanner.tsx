import { useEffect, useState } from 'react';
import { isAppleMobileBrowser, isNative } from '../utils/platform';
import { createAppOpenUrl, readLocationView } from '../utils/viewState';

const DISMISS_KEY = 'atlas-open-app';

export function OpenInAppBanner() {
  const [dismissed, setDismissed] = useState(() => {
    try { return sessionStorage.getItem(DISMISS_KEY) === '1'; } catch { return false; }
  });
  const [href, setHref] = useState(() => window.location.href);

  useEffect(() => {
    const update = () => setHref(window.location.href);
    window.addEventListener('hashchange', update);
    window.addEventListener('popstate', update);
    return () => {
      window.removeEventListener('hashchange', update);
      window.removeEventListener('popstate', update);
    };
  }, []);

  if (dismissed || isNative || import.meta.env.MODE === 'ios' || !isAppleMobileBrowser()) return null;

  const shared = !!readLocationView(href);
  const dismiss = () => {
    try { sessionStorage.setItem(DISMISS_KEY, '1'); } catch { /* Keep the banner closed for this view. */ }
    setDismissed(true);
  };

  return (
    <div data-testid="open-in-app-banner" className="fixed inset-x-0 z-40 px-3"
      style={{ top: 'calc(max(0.5rem, env(safe-area-inset-top)) + 3.35rem)' }}>
      <div className="mx-auto max-w-xl rounded-xl border border-sky-700/70 bg-slate-950/95 px-3 py-2 shadow-lg">
        <p className="text-xs text-slate-200">
          {shared ? 'Open this shared view in the app.' : 'Open the installed app.'}
        </p>
        <div className="mt-2 flex items-center gap-2">
          <a href={createAppOpenUrl(href)}
            className="rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white">
            Open in Daylight Atlas
          </a>
          <button type="button" onClick={dismiss} aria-label="Dismiss app banner"
            className="rounded-lg px-2 py-2 text-xs text-slate-300">
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
