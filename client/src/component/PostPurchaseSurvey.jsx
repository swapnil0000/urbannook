import { useState } from 'react';
import { getApiUrl } from '../config/appUrls';
import { trackPostPurchaseSurvey, trackPostPurchaseSurveySkipped } from '../utils/analytics';

/**
 * Optional card on the order-confirmed page: "where did you hear about us" + birthday.
 *
 * Both parts are optional and the birthday is only sent with the shopper's own tick. Saved to
 * POST /order-survey/:orderId (own collection `ordersurveys`). Analytics get the age group, never the birthday.
 * Keys must match SURVEY_SOURCES in server/src/utils/orderSurvey.util.js.
 */
const SOURCES = [
  ['instagram', 'Instagram'],
  ['facebook', 'Facebook'],
  ['youtube', 'YouTube'],
  ['google', 'Google search'],
  ['friend', 'Friend or family'],
  ['whatsapp', 'WhatsApp'],
  ['other', 'Other'],
];

const flagKey = (orderId) => `un_survey_${orderId}`;
const wasHandled = (orderId) => {
  try { return !!localStorage.getItem(flagKey(orderId)); } catch { return false; }
};
const markHandled = (orderId, v) => {
  try { localStorage.setItem(flagKey(orderId), v); } catch { /* storage blocked: card may show again, harmless */ }
};

const todayISO = () => new Date().toISOString().slice(0, 10);

export default function PostPurchaseSurvey({ orderId, className = '' }) {
  const [hidden, setHidden] = useState(() => wasHandled(orderId));
  const [source, setSource] = useState('');
  const [other, setOther] = useState('');
  const [dob, setDob] = useState('');
  const [consent, setConsent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  if (!orderId || hidden) return null;

  const skip = () => {
    trackPostPurchaseSurveySkipped({ orderId });
    markHandled(orderId, 'skipped');
    setHidden(true);
  };

  const submit = async () => {
    if (!source && !dob) { setError('Pick an option or add your birthday'); return; }
    if (dob && !consent) { setError('Please tick the box to share your birthday'); return; }
    setError('');
    setSaving(true);
    try {
      const res = await fetch(`${getApiUrl()}/order-survey/${encodeURIComponent(orderId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: source || undefined,
          sourceOther: source === 'other' ? other.trim() : undefined,
          dob: dob || undefined,
          marketingConsent: !!dob && consent,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.message || 'Could not save. Please try again.');
      trackPostPurchaseSurvey({ orderId, source, hasBirthday: !!dob, ageGroup: json?.data?.ageGroup });
      markHandled(orderId, 'done');
      setDone(true);
    } catch (e) {
      setError(e?.message || 'Could not save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (done) {
    return (
      <div className={`rounded-2xl border border-hair bg-white p-4 text-center ${className}`} role="status">
        <p className="text-sm font-bold text-ink">Thank you!</p>
        <p className="mt-0.5 text-xs text-muted">{dob ? "We'll remember your birthday." : 'This helps us a lot.'}</p>
      </div>
    );
  }

  return (
    <div className={`rounded-2xl border border-hair bg-white p-4 text-left ${className}`}>
      <p className="text-sm font-bold text-ink">Two quick questions <span className="font-medium text-muted">(optional)</span></p>

      <p className="mt-3 text-xs font-semibold text-ink">How did you hear about Urban Nook?</p>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="How did you hear about us">
        {SOURCES.map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => { setSource(source === key ? '' : key); setError(''); }}
            aria-pressed={source === key}
            className={`h-9 px-3.5 rounded-full border text-xs font-semibold transition-colors ${source === key ? 'border-ink bg-ink text-white' : 'border-hair bg-white text-ink hover:border-ink'}`}
          >
            {label}
          </button>
        ))}
      </div>
      {source === 'other' && (
        <input
          type="text"
          value={other}
          maxLength={60}
          onChange={(e) => setOther(e.target.value)}
          placeholder="Tell us where"
          aria-label="Where did you hear about us"
          className="mt-2 w-full h-10 px-3 rounded-xl border border-hair text-sm text-ink outline-none focus:border-brand"
        />
      )}

      <p className="mt-4 text-xs font-semibold text-ink">When is your birthday?</p>
      <input
        type="date"
        value={dob}
        min="1935-01-01"
        max={todayISO()}
        onChange={(e) => { setDob(e.target.value); setError(''); }}
        aria-label="Birthday"
        className="mt-2 w-full h-10 px-3 rounded-xl border border-hair text-sm text-ink outline-none focus:border-brand"
      />
      {dob && (
        <label className="mt-2 flex items-start gap-2 text-[11.5px] leading-snug text-muted">
          <input type="checkbox" checked={consent} onChange={(e) => { setConsent(e.target.checked); setError(''); }} className="mt-0.5" />
          <span>Send me a birthday wish and offers. We use your birthday only for this, and you can ask us to delete it any time.</span>
        </label>
      )}

      {error && <p className="mt-2 text-xs font-semibold text-brand" role="alert">{error}</p>}

      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={submit}
          disabled={saving}
          className="flex-1 h-10 rounded-xl bg-ink text-white text-xs font-bold uppercase tracking-widest disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Submit'}
        </button>
        <button type="button" onClick={skip} className="h-10 px-4 rounded-xl border border-hair text-xs font-bold text-muted hover:bg-surface">
          Skip
        </button>
      </div>
    </div>
  );
}
