/*
 * Christmas decoration never competes with the page itself: everything it fetches (effect scripts, the tree and
 * garland pictures, the Christmas box's code) starts only after the browser has finished loading the page and has
 * a quiet moment. On a slow phone connection this keeps the photos and the first screen first.
 * Things the shopper triggers by tapping (Santa's flight, confetti) do not wait for this.
 */
let ready;
export const afterPageLoad = () => {
  if (typeof window === 'undefined') return Promise.resolve();
  if (!ready) {
    ready = new Promise((resolve) => {
      // After `load` the page's main picture is often still on its way (it is placed once the data arrives), so
      // also wait until the browser has painted its largest element and nothing bigger has come for 1.5 s.
      // Never longer than 8 s after load, and without the browser's paint reports it is 1.5 s.
      const settle = () => {
        let finished = false;
        let quiet;
        let observer;
        const finish = () => {
          if (finished) return;
          finished = true;
          clearTimeout(quiet);
          observer?.disconnect();
          const go = () => setTimeout(resolve, 600);
          if ('requestIdleCallback' in window) window.requestIdleCallback(go, { timeout: 3000 }); else go();
        };
        const arm = () => { clearTimeout(quiet); quiet = setTimeout(finish, 1500); };
        if (typeof PerformanceObserver !== 'undefined' && PerformanceObserver.supportedEntryTypes?.includes('largest-contentful-paint')) {
          try {
            observer = new PerformanceObserver(arm);
            observer.observe({ type: 'largest-contentful-paint', buffered: true });
          } catch { arm(); }
        } else arm();
        setTimeout(finish, 8000);
      };
      if (document.readyState === 'complete') settle(); else window.addEventListener('load', settle, { once: true });
    });
  }
  return ready;
};
