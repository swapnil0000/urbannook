import { getApiV2Url } from '../config/appUrls';

/* Records what was searched, once per finished word: "zo" → "zoro" is one
   search. The pending text is sent when the shopper types something different or
   leaves the search. Fire and forget: it never disturbs the shopper. */
const send = (term, results) => {
  fetch(`${getApiV2Url()}/search-terms`, {
    method: 'POST', keepalive: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ term, results }),
  }).catch(() => {});
};

export const createSearchLog = (deliver = send) => {
  let pending = null;
  const sent = new Set(); // once per opening of the search
  const flush = () => {
    if (pending && !sent.has(pending.term)) { sent.add(pending.term); deliver(pending.term, pending.results); }
    pending = null;
  };
  return {
    note(text, results) {
      const term = String(text || '').trim().toLowerCase();
      // still the same search while letters are being added or removed
      if (pending && term && !(term.startsWith(pending.term) || pending.term.startsWith(term))) flush();
      if (!term) return flush();
      if (term.length >= 2 && (!pending || term.length >= pending.term.length)) pending = { term, results };
      return undefined;
    },
    flush,
  };
};
