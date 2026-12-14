import { useState } from 'react';
import { getApiV2Url } from '../../config/appUrls';

const field = 'h-11 w-full border border-hair bg-white px-3 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand';

/* Shown when search finds nothing: the shopper says what they wanted and leaves their
   name and number (POST /api/v2/product-requests); the team sees it in Admin →
   Customer requests. */
const SearchRequestForm = ({ term }) => {
  // follows the search box until the shopper types in this field themselves
  const [edited, setWhat] = useState(null);
  const what = edited ?? term;
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [state, setState] = useState('idle'); // idle | sending | done
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (what.trim().length < 2) { setError('Tell us what you are looking for.'); return; }
    if (name.trim().length < 2) { setError('Enter your name.'); return; }
    if (!/^[6-9]\d{9}$/.test(mobile)) { setError('Enter a valid 10-digit mobile number.'); return; }
    setError('');
    setState('sending');
    try {
      const res = await fetch(`${getApiV2Url()}/product-requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ what: what.trim().slice(0, 300), name: name.trim().slice(0, 50), mobile }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message);
      setState('done');
    } catch (err) {
      setError(err.message || 'Could not send. Check your connection and try again.');
      setState('idle');
    }
  };

  if (state === 'done') {
    return <p role="status" className="mx-4 mt-4 border border-hair bg-white p-4 text-sm font-semibold">Got it. Our team will contact you on {mobile}.</p>;
  }
  return (
    <form onSubmit={submit} noValidate className="mx-4 mt-4 space-y-3 border border-hair bg-white p-4">
      <p className="text-sm font-bold">Looking for something else?</p>
      <label className="block text-xs text-muted">What are you looking for?
        <input name="what" value={what} onChange={(e) => setWhat(e.target.value)} autoComplete="off" className={`${field} mt-1 text-ink`} />
      </label>
      <label className="block text-xs text-muted">Your name
        <input name="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={50} className={`${field} mt-1 text-ink`} />
      </label>
      <label className="block text-xs text-muted">Mobile number
        <input name="mobile" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10} value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))} className={`${field} mt-1 text-ink`} />
      </label>
      {error && <p role="alert" className="text-xs font-semibold text-brand">{error}</p>}
      <button type="submit" disabled={state === 'sending'} className="gl-press h-11 w-full bg-brand text-sm font-bold text-white hover:bg-brandHi disabled:opacity-60">
        {state === 'sending' ? 'Sending…' : 'Send request'}
      </button>
    </form>
  );
};

export default SearchRequestForm;
