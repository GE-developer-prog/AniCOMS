import { useEffect, useState } from 'react';
import { useToast } from '../context/AppProviders.jsx';
import { LogoMark } from './Logo.jsx';

const isIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone;
const isAndroid = () => /android/i.test(navigator.userAgent);

/**
 * "Install AniCOMS" — Android/desktop get the native install prompt;
 * iPhone/iPad (Safari has no install prompt) get step-by-step
 * Add to Home Screen instructions in an AniCOMS-styled sheet.
 */
export default function InstallApp({ className = '' }) {
  const [promptEvent, setPromptEvent] = useState(null);
  const [showHelp, setShowHelp] = useState(false);
  const [justDownloaded, setJustDownloaded] = useState(false);
  const toast = useToast();
  const ios = typeof navigator !== 'undefined' && isIOS();
  const android = typeof navigator !== 'undefined' && isAndroid();
  const standalone = typeof window !== 'undefined' && isStandalone();

  useEffect(() => {
    const onPrompt = (event) => {
      event.preventDefault();
      setPromptEvent(event);
    };
    const onInstalled = () => {
      setPromptEvent(null);
      setJustDownloaded(true);
      setShowHelp(false);
      toast.success('AniCOMS downloaded', 'Find it on your home screen — it works offline too.');
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, [toast]);

  // Already downloaded (Android install or iPhone Add to Home Screen):
  // no Download button inside the app, ever.
  if (standalone || justDownloaded) return null;

  return (
    <>
      <button
        type="button"
        onClick={async () => {
          if (!promptEvent) {
            // No native prompt (iPhone Safari, or Android/desktop before the
            // browser offers it): show step-by-step shortcut instructions.
            setShowHelp(true);
            return;
          }
          promptEvent.prompt();
          const choice = await promptEvent.userChoice.catch(() => null);
          if (choice?.outcome === 'accepted') setPromptEvent(null);
        }}
        className={`bg-brand-gradient btn-shine inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-white shadow-glow-blue transition hover:scale-[1.03] active:scale-95 ${className}`}
      >
        <i className="fa-solid fa-download" aria-hidden="true" />
        Download AniCOMS
      </button>

      {showHelp && (
        <div
          className="fixed inset-0 z-[135] grid place-items-end bg-ink/70 backdrop-blur-md animate-fade-in sm:place-items-center sm:p-4"
          role="presentation"
          onClick={() => setShowHelp(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Add AniCOMS to your home screen"
            className="ring-gradient w-full max-w-md rounded-t-[28px] p-6 shadow-card animate-pop-in sm:rounded-[28px]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start gap-4">
              <LogoMark className="logo-float h-14 w-14 shrink-0" />
              <div>
                <h2 className="font-display text-lg font-bold">Add AniCOMS to your Home Screen</h2>
                <p className="mt-1 text-sm text-muted">
                  {ios
                    ? 'On iPhone it takes 10 seconds — then AniCOMS opens like a real app, full screen, with the AC icon.'
                    : android
                      ? 'On Android it takes 10 seconds — then AniCOMS sits on your home screen like a real app, with the AC icon.'
                      : 'Download AniCOMS as a desktop app — it opens in its own window, full screen, with the AC icon.'}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close instructions"
                onClick={() => setShowHelp(false)}
                className="glass ml-auto grid h-9 w-9 shrink-0 place-items-center rounded-full"
              >
                <i className="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>

            <ol className="mt-5 grid gap-3 text-sm">
              {(ios
                ? [
                    ['fa-brands fa-safari', 'Open AniCOMS in Safari', 'Add to Home Screen only works from Safari on iPhone — not Chrome or in-app browsers.'],
                    ['fa-solid fa-arrow-up-from-bracket', 'Tap the Share button', 'The square with an arrow pointing up, at the bottom of Safari.'],
                    ['fa-solid fa-square-plus', 'Tap “Add to Home Screen”', 'Scroll down in the share menu until you see it, then tap it.'],
                    ['fa-solid fa-check', 'Tap “Add”', 'Keep the name AniCOMS (or rename it), tap Add in the top-right — done.'],
                  ]
                : android
                  ? [
                      ['fa-brands fa-chrome', 'Open AniCOMS in Chrome', 'Downloading works best from Chrome on Android.'],
                      ['fa-solid fa-ellipsis-vertical', 'Tap the ⋮ menu', 'Top-right corner of Chrome.'],
                      ['fa-solid fa-square-plus', 'Tap “Add to Home screen” / “Install app”', 'Whichever your Chrome shows — both create the AniCOMS shortcut.'],
                      ['fa-solid fa-check', 'Tap “Install” / “Add”', 'The AC icon lands on your home screen — tap it any time to open AniCOMS like an app.'],
                    ]
                  : [
                      ['fa-solid fa-download', 'Click the download icon', 'In Chrome/Edge, look for the download/install icon at the right end of the address bar.'],
                      ['fa-solid fa-ellipsis-vertical', 'Or open the browser menu', 'Choose “Install AniCOMS” or “Save and share → Install page as app”.'],
                      ['fa-solid fa-check', 'Click “Install”', 'AniCOMS gets a desktop/taskbar shortcut and opens in its own window.'],
                    ]
              ).map(([icon, title, body], index) => (
                <li key={title} className="glass flex gap-3.5 rounded-2xl p-3.5">
                  <span className="bg-brand-gradient btn-shine grid h-9 w-9 shrink-0 place-items-center rounded-xl text-sm text-white">
                    <i className={icon} aria-hidden="true" />
                  </span>
                  <span>
                    <span className="font-bold">
                      {index + 1}. {title}
                    </span>
                    <span className="mt-0.5 block leading-relaxed text-muted">{body}</span>
                  </span>
                </li>
              ))}
            </ol>

            <button
              type="button"
              onClick={() => setShowHelp(false)}
              className="bg-brand-gradient btn-shine mt-5 w-full rounded-full py-3 text-sm font-bold text-white shadow-glow-blue transition hover:scale-[1.01] active:scale-95"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
