// onError handler for <img>. A single failed request (aborted lazy load, flaky network,
// service-worker hiccup) used to swap the photo for the logo permanently. Retry the
// real image once (cache-busted, after a short pause), and only then show the logo.
const LOGO = '/assets/logo.webp';

export const imageFallback = (event) => {
  const img = event.currentTarget;
  if (!img || img.src.endsWith(LOGO)) return;
  if (!img.dataset.retried && /^https?:/.test(img.src)) {
    img.dataset.retried = '1';
    const url = img.src;
    setTimeout(() => {
      img.src = `${url}${url.includes('?') ? '&' : '?'}r=1`;
    }, 800);
    return;
  }
  img.src = LOGO;
};
