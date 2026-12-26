import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import SEOHead from '../../component/SEOHead';
import { track } from '../../utils/analytics';
import { getSupportWhatsAppUrl, onSupportWhatsAppClick, WA_SOURCE } from '../../utils/contactHelper';

// ── Event facts (the page hides any line that is empty) ─────────────────────────────────────────────────
const EVENT = {
  id: 'gurgaon_31dec',
  date: '31 December',
  time: '5:30 PM to 12:00 midnight',
  city: 'Gurgaon',
  region: 'Haryana',
  venue: 'Carlton Estate-1, Gurgaon',
  mapsUrl: 'https://maps.app.goo.gl/BZVvBVvbR7ktR56A6',
  offer: 'Flat 10% off on everything, at the stall only.',
  startISO: '2026-12-31T17:30:00+05:30',
  endISO: '2027-01-01T00:00:00+05:30',
};
const SITE = 'https://www.urbannook.in';
const IMG = (n) => `/assets/gurgaon/${n}.webp`;
const MESSAGE = 'Hi Urban Nook, I will visit your stall in Gurgaon on 31 Dec. Can you tell me more?';

// What we bring. "From" prices are the live starting prices on 27 Dec 2026; update them when prices change.
const LOOT = [
  { rarity: 'Legendary', color: '#F3C33B', name: 'Brake caliper lamps', blurb: 'Porsche, Lamborghini and BMW discs that glow red like hot brakes. Yes, they are lamps.', price: 'from ₹1,999', img: 'brake-caliper-lamps-glow', alt: 'Porsche, Lamborghini and BMW brake caliper lamps glowing red on the UrbanNook table', to: '/product/019da690-729b-7428-8ae1-0273f030d2a8/LMPBCLBMWS' },
  { rarity: 'Epic', color: '#B388FF', name: 'Anime katanas', blurb: 'Wooden and LED katanas, from Zoro to Ichigo. Hold one before you pick one.', price: 'from ₹1,299', img: 'katana-and-pen-stands', alt: 'UrbanNook team member holding an anime katana at the canopy', to: '/category/anime-katana' },
  { rarity: 'Rare', color: '#4FC3F7', name: 'Puffer jacket pen stands', blurb: 'Tiny puffer jackets that hold your pens. Pick your colour, your desk will thank you.', price: '₹299', img: 'puffer-jacket-pen-stands', alt: 'Colourful puffer jacket shaped pen stands on the UrbanNook table', to: '/category/decor' },
  { rarity: 'Common', color: '#E63329', name: 'Posters and 3D flips', blurb: 'Car and anime posters, plus 3D lenticular ones that change as you tilt them.', price: 'from ₹79', img: 'brake-caliper-lamps-posters', alt: 'Car posters and keychains laid out next to the brake caliper lamps', to: '/category/decor' },
];

const PHOTOS = [
  { img: 'canopy-lehariya-front', cap: 'Base camp', alt: 'UrbanNook canopy under green and yellow lehariya fabric with the Your Desk Needs Aesthetics banner and desk decor on the table', tilt: '-rotate-2' },
  { img: 'canopy-red-team', cap: 'The crew', alt: 'UrbanNook team at a red canopy with the Your Desk Needs Aesthetics banner, brake caliper lamps and pen stands', tilt: 'rotate-1' },
  { img: 'canopy-red-visitors', cap: 'Crowd gathers', alt: 'Visitors stopping at the UrbanNook red canopy to look at the lamps and pen stands', tilt: 'rotate-2' },
];

const CLASSES = ['Katana Wielder', 'Lamp Lord', 'Desk Wizard', 'Poster Hunter'];

const FAQ = [
  { q: 'Where is the UrbanNook canopy in Gurgaon?', a: `We are at ${EVENT.venue} on ${EVENT.date}, from ${EVENT.time}. Tap "Get directions" on this page to open the map.` },
  { q: 'What will I find at the canopy?', a: 'Our 3D-printed desk decor, brake caliper lamps, wooden and LED anime katanas, puffer jacket pen stands, posters and more. You can see and hold everything before you buy.' },
  { q: 'Is there an offer at the stall?', a: `${EVENT.offer} It is not valid online.` },
  { q: 'Can I buy things on the spot?', a: 'Yes. Pick what you like and pay at the stall, then take it home the same night.' },
  { q: 'I cannot make it. Can I still order?', a: 'Yes. The whole range is on urbannook.in and is delivered across India.' },
  { q: 'Can I ask about a product before I come?', a: 'Message us on WhatsApp from this page and we will tell you what we are bringing.' },
];

const pad = (n) => String(n).padStart(2, '0');
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Seconds-level countdown; phase is before | live | ended. Starts after mount so server and client markup match. */
const useCountdown = (startMs, endMs) => {
  const [now, setNow] = useState(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, 1000);
    return () => { clearTimeout(first); clearInterval(t); };
  }, []);
  if (now === null) return { phase: 'before', d: 0, h: 0, m: 0, s: 0, ready: false };
  if (now >= endMs) return { phase: 'ended', d: 0, h: 0, m: 0, s: 0, ready: true };
  const left = Math.max(0, startMs - now);
  const sec = Math.floor(left / 1000);
  return { phase: now >= startMs ? 'live' : 'before', d: Math.floor(sec / 86400), h: Math.floor((sec % 86400) / 3600), m: Math.floor((sec % 3600) / 60), s: sec % 60, ready: true };
};

const icsEscape = (s) => s.replace(/[,;]/g, (c) => `\\${c}`);
const downloadIcs = () => {
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//UrbanNook//Gurgaon Canopy//EN', 'BEGIN:VEVENT',
    'UID:gurgaon-31dec-2026@urbannook.in', 'DTSTAMP:20261227T000000Z',
    'DTSTART:20261231T120000Z', 'DTEND:20261231T183000Z',
    'SUMMARY:UrbanNook canopy in Gurgaon',
    `LOCATION:${icsEscape(EVENT.venue)}`,
    `DESCRIPTION:${icsEscape(`${EVENT.offer} ${SITE}/gurgaon`)}`,
    'END:VEVENT', 'END:VCALENDAR',
  ];
  const url = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: 'urbannook-gurgaon-31-dec.ics' });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const GCAL = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('UrbanNook canopy in Gurgaon')}&dates=20261231T120000Z/20261231T183000Z&location=${encodeURIComponent(EVENT.venue)}&details=${encodeURIComponent(`${EVENT.offer} ${SITE}/gurgaon`)}`;

const STYLES = `
.gc-halftone{background-image:radial-gradient(rgba(230,51,41,.42) 1.3px,transparent 1.6px);background-size:15px 15px;-webkit-mask-image:linear-gradient(180deg,#000 0%,transparent 85%);mask-image:linear-gradient(180deg,#000 0%,transparent 85%)}
.gc-stripes{background:repeating-linear-gradient(90deg,#b6e02a 0 22px,#f6b800 22px 44px);box-shadow:inset 0 -3px 0 rgba(230,51,41,.55)}
.gc-valance{height:18px;background:linear-gradient(135deg,#faf1e8 50%,transparent 50%) 0 0/24px 18px,linear-gradient(225deg,#faf1e8 50%,transparent 50%) 0 0/24px 18px;background-repeat:repeat-x}
.gc-outline{-webkit-text-stroke:2px #faf1e8;color:transparent}
.gc-burst{clip-path:polygon(50% 0,61% 14%,79% 6%,80% 24%,98% 27%,89% 43%,100% 57%,84% 66%,88% 85%,69% 82%,60% 98%,49% 86%,34% 97%,29% 79%,10% 82%,15% 63%,0 52%,14% 40%,7% 21%,26% 21%,32% 4%)}
.gc-ticker{display:flex;width:max-content;animation:gcTick 32s linear infinite}
@keyframes gcTick{to{transform:translateX(-50%)}}
.gc-pass{-webkit-mask:radial-gradient(circle 11px at 0 66%,transparent 98%,#000) left/51% 100% no-repeat,radial-gradient(circle 11px at 100% 66%,transparent 98%,#000) right/51% 100% no-repeat;mask:radial-gradient(circle 11px at 0 66%,transparent 98%,#000) left/51% 100% no-repeat,radial-gradient(circle 11px at 100% 66%,transparent 98%,#000) right/51% 100% no-repeat}
.gc-snap{scroll-snap-type:x mandatory;scrollbar-width:none}.gc-snap::-webkit-scrollbar{display:none}.gc-snap>*{scroll-snap-align:center}
.gc-faq summary{list-style:none;cursor:pointer}.gc-faq summary::-webkit-details-marker{display:none}.gc-faq[open] .gc-plus{transform:rotate(45deg)}
@keyframes gcPulse{0%,100%{box-shadow:0 0 0 0 rgba(230,51,41,.6)}50%{box-shadow:0 0 0 8px rgba(230,51,41,0)}}
.gc-live{animation:gcPulse 1.8s infinite}
@media (prefers-reduced-motion:reduce){.gc-ticker,.gc-live{animation:none}}
`;

const Tile = ({ v, l }) => (
  <div className="min-w-[64px] border-[3px] border-[#faf1e8] bg-[#141414] px-3 py-2 text-center shadow-[4px_4px_0_#E63329] md:min-w-[78px]">
    <div className="font-anton text-4xl leading-none tabular-nums text-[#faf1e8] md:text-5xl">{pad(v)}</div>
    <div className="gl-lbl mt-1 text-[9px] text-[#fde0c4]/80">{l}</div>
  </div>
);

const Pass = ({ name, cls }) => {
  const shown = (name.trim() || 'You').slice(0, 20);
  const h = hash(shown + cls);
  const bars = useMemo(() => Array.from({ length: 34 }, (_, i) => 1 + ((h >> (i % 24)) & 3) + (i % 5 === 0 ? 1 : 0)), [h]);
  return (
    <div className="mx-auto w-full max-w-[340px] -rotate-2 [filter:drop-shadow(8px_8px_0_#E63329)]"><div className="gc-pass relative bg-white text-[#141414]">
      <div className="flex items-center justify-between bg-[#141414] px-5 py-2 text-[#faf1e8]">
        <span className="gl-lbl text-[10px]">UrbanNook Con · Gurgaon</span>
        <span className="gl-lbl text-[10px] text-star">31.12</span>
      </div>
      <div className="px-5 pb-4 pt-4">
        <p className="gl-lbl text-[10px] text-muted">Visitor pass</p>
        <p className="font-anton mt-1 break-words text-[40px] uppercase leading-[1]">{shown}</p>
        <p className="mt-2 inline-block bg-[#E63329] px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white">Class: {cls}</p>
      </div>
      <div className="mx-4 border-t-2 border-dashed border-[#141414]/40" />
      <div className="flex items-end justify-between gap-3 px-5 pb-5 pt-4">
        <div className="flex h-12 items-end gap-[2px]" aria-hidden="true">
          {bars.map((w, i) => <span key={i} className="block h-full bg-[#141414]" style={{ width: w }} />)}
        </div>
        <div className="text-right">
          <p className="gl-lbl text-[9px] text-muted">Booth</p>
          <p className="font-anton text-2xl leading-none">NOOK-{String(h % 10000).padStart(4, '0')}</p>
        </div>
      </div>
    </div></div>
  );
};

/** /gurgaon: the "UrbanNook Con" landing page for our 31 Dec canopy (QR code on the poster points here). */
const GurgaonStallPage = () => {
  const [name, setName] = useState('');
  const [cls, setCls] = useState(CLASSES[0]);
  const cd = useCountdown(Date.parse(EVENT.startISO), Date.parse(EVENT.endISO));

  useEffect(() => {
    window.scrollTo(0, 0);
    track('stall_page_view', { event: EVENT.id });
  }, []);
  const click = (action, extra = {}) => track('stall_click', { event: EVENT.id, action, ...extra });

  const share = async () => {
    const who = name.trim();
    const text = `${who ? `${who} is` : 'I am'} visiting the UrbanNook canopy in Gurgaon on 31 Dec as a ${cls}! 3D-printed decor, glowing lamps and katanas. ${EVENT.offer}`;
    const url = `${SITE}/gurgaon?utm_source=badge&utm_medium=share&utm_campaign=gurgaon_canopy_dec26`;
    click('badge_share', { class: cls });
    if (navigator.share) {
      try { await navigator.share({ title: 'UrbanNook canopy, Gurgaon', text, url }); return; } catch { /* cancelled: fall through to WhatsApp */ }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, '_blank', 'noopener');
  };

  const structuredData = useMemo(() => [
    {
      '@context': 'https://schema.org',
      '@type': 'Event',
      name: "UrbanNook canopy in Gurgaon: New Year's Eve pop-up",
      description: `Meet UrbanNook at our canopy in Gurgaon on ${EVENT.date}. See and buy 3D-printed desk decor, brake caliper lamps, anime katanas and puffer jacket pen stands in person. ${EVENT.offer}`,
      startDate: EVENT.startISO,
      endDate: EVENT.endISO,
      eventStatus: 'https://schema.org/EventScheduled',
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      location: {
        '@type': 'Place',
        name: EVENT.venue,
        hasMap: EVENT.mapsUrl,
        address: { '@type': 'PostalAddress', streetAddress: 'Carlton Estate-1', addressLocality: EVENT.city, addressRegion: EVENT.region, addressCountry: 'IN' },
      },
      image: [`${SITE}/assets/gurgaon/og-gurgaon-canopy.jpg`, `${SITE}${IMG('canopy-lehariya-front')}`],
      organizer: { '@type': 'Organization', name: 'UrbanNook', url: SITE },
      url: `${SITE}/gurgaon`,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQ.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: 'Gurgaon canopy', item: `${SITE}/gurgaon` },
      ],
    },
  ], []);

  const ticker = `NEW YEAR'S EVE  ★  ${EVENT.venue.toUpperCase()}  ★  5:30 PM → MIDNIGHT  ★  ${EVENT.offer.toUpperCase()}  ★  `;

  return (
    <div className="font-inter min-h-screen overflow-x-hidden bg-[#141414] text-[#faf1e8]">
      <style>{STYLES}</style>
      <SEOHead
        title="UrbanNook in Gurgaon, 31 Dec: Lamps, Katanas, Desk Decor"
        description="Visit the UrbanNook canopy in Gurgaon on 31 December, 5:30 PM to midnight at Carlton Estate-1. Glowing brake caliper lamps, anime katanas, desk decor, 10% off at the stall."
        url="/gurgaon"
        image={`${SITE}/assets/gurgaon/og-gurgaon-canopy.jpg`}
        structuredData={structuredData}
      />

      {/* ── HERO ───────────────────────────────────────────────────────────── */}
      <header className="relative">
        <div className="gc-stripes h-6 md:h-8" aria-hidden="true" />
        <div className="gc-valance" aria-hidden="true" />
        <div className="gc-halftone pointer-events-none absolute inset-x-0 top-14 h-[560px]" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-[1080px] gap-10 px-5 pb-12 pt-10 md:grid-cols-[1.15fr_.85fr] md:items-center md:pb-16 md:pt-14">
          <div>
            <p className="gl-lbl inline-block bg-star px-2 py-1 text-[11px] text-[#141414]">UrbanNook Con · New Year&apos;s Eve edition</p>
            <h1 className="font-anton mt-4 uppercase leading-[.92] tracking-tight">
              <span className="block text-2xl text-[#fde0c4] md:text-3xl">UrbanNook canopy in</span>
              <span className="block text-[84px] text-[#E63329] md:text-[128px]">{EVENT.city}</span>
              <span className="gc-outline block text-[56px] md:text-[84px]">{EVENT.date}</span>
            </h1>
            <p className="mt-5 max-w-md text-[15px] leading-snug text-[#faf1e8]/85">
              3D-printed desk decor, brake caliper lamps that glow like hot brakes and anime katanas. Come see them live at {EVENT.venue}, and take your favourite home the same night.
            </p>

            <div className="mt-7" aria-live="polite">
              {cd.phase === 'before' && (
                <>
                  <p className="gl-lbl mb-2 text-[10px] text-[#fde0c4]">Doors open in</p>
                  <div className="flex gap-2.5">
                    <Tile v={cd.d} l="Days" /><Tile v={cd.h} l="Hours" /><Tile v={cd.m} l="Min" /><Tile v={cd.s} l="Sec" />
                  </div>
                </>
              )}
              {cd.phase === 'live' && (
                <p className="gc-live inline-flex items-center gap-2 bg-[#E63329] px-4 py-2 font-anton text-2xl uppercase tracking-wide">
                  <span className="h-2.5 w-2.5 rounded-full bg-white" /> We are live right now
                </p>
              )}
              {cd.phase === 'ended' && (
                <p className="border-[3px] border-[#faf1e8] px-4 py-2 text-sm">This canopy has wrapped up. The whole Nook is open online.</p>
              )}
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              {EVENT.mapsUrl && (
                <a href={EVENT.mapsUrl} target="_blank" rel="noopener noreferrer" onClick={() => click('directions')} className="inline-flex min-h-11 items-center gap-2 bg-[#E63329] px-5 text-sm font-extrabold uppercase tracking-wide text-white shadow-[4px_4px_0_#faf1e8] transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                  <i className="fa-solid fa-diamond-turn-right" aria-hidden="true" /> Get directions
                </a>
              )}
              <a
                href={getSupportWhatsAppUrl(MESSAGE, WA_SOURCE.STALL)}
                onClick={(e) => { click('whatsapp'); onSupportWhatsAppClick(MESSAGE, WA_SOURCE.STALL)(e); }}
                target="_blank" rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 bg-[#25D366] px-5 text-sm font-extrabold uppercase tracking-wide text-[#141414] shadow-[4px_4px_0_#faf1e8] transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <i className="fa-brands fa-whatsapp" aria-hidden="true" /> Chat with us
              </a>
            </div>
          </div>

          <figure className="relative mx-auto w-full max-w-[460px] rotate-2">
            <span className="absolute -top-3 left-1/2 z-10 h-6 w-24 -translate-x-1/2 -rotate-3 bg-star/80" aria-hidden="true" />
            <div className="bg-[#faf1e8] p-3 pb-12 shadow-[10px_10px_0_#E63329]">
              <img src={IMG('canopy-red-team')} alt="UrbanNook canopy with the Your Desk Needs Aesthetics banner, brake caliper lamps and pen stands on the table" width="1000" height="750" fetchpriority="high" decoding="async" className="aspect-[4/3] w-full object-cover" />
            </div>
            <figcaption className="font-anton absolute inset-x-0 bottom-3 text-center text-xl uppercase tracking-wide text-[#141414]">Our canopy, last time</figcaption>
            <div className="gc-burst font-anton absolute -right-5 -top-6 flex h-28 w-28 -rotate-12 flex-col items-center justify-center bg-star text-center leading-none text-[#141414] md:-right-10 md:h-32 md:w-32">
              <span className="text-3xl">10%</span><span className="text-sm">OFF</span><span className="gl-lbl mt-0.5 text-[8px]">at the stall</span>
            </div>
          </figure>
        </div>
      </header>

      {/* ── TICKER ─────────────────────────────────────────────────────────── */}
      <div className="overflow-hidden border-y-[3px] border-[#faf1e8] bg-[#E63329] py-2.5" aria-hidden="true">
        <div className="gc-ticker font-anton whitespace-pre text-lg uppercase tracking-wider">
          <span>{ticker.repeat(4)}</span><span>{ticker.repeat(4)}</span>
        </div>
      </div>

      {/* ── LOOT TABLE ─────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-[1080px] px-5 py-14 md:py-20" aria-labelledby="loot">
        <p className="gl-lbl text-[11px] text-star">Loot table</p>
        <h2 id="loot" className="font-anton mt-1 text-4xl uppercase leading-none md:text-6xl">What drops at the canopy</h2>
        <p className="mt-3 max-w-xl text-sm text-[#faf1e8]/75">Our usual lineup, ranked by rarity. Starting prices are online prices; the stall offer comes on top. Stock at the canopy can vary.</p>
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {LOOT.map((it) => (
            <li key={it.name}>
              <Link to={it.to} onClick={() => click('loot_card', { item: it.name })} className="group block h-full border-[3px] bg-[#1b1b1b] transition hover:-translate-y-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white" style={{ borderColor: it.color, boxShadow: `6px 6px 0 ${it.color}` }}>
                <div className="relative overflow-hidden">
                  <img src={IMG(it.img)} alt={it.alt} width="800" height="1000" loading="lazy" decoding="async" className="aspect-square w-full object-cover transition duration-500 group-hover:scale-105 sm:aspect-[4/5]" />
                  <span className="gl-lbl absolute left-0 top-3 px-2 py-1 text-[10px] text-[#141414]" style={{ background: it.color }}>{it.rarity}</span>
                </div>
                <div className="p-4">
                  <h3 className="font-anton text-2xl uppercase leading-tight">{it.name}</h3>
                  <p className="mt-1.5 text-[13px] leading-snug text-[#faf1e8]/75">{it.blurb}</p>
                  <p className="mt-3 flex items-center justify-between text-sm font-extrabold" style={{ color: it.color }}>{it.price}<span className="gl-lbl text-[10px] text-[#faf1e8]/70">See online →</span></p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ── VISITOR PASS ───────────────────────────────────────────────────── */}
      <section className="relative border-y-[3px] border-[#faf1e8] bg-[#fde0c4] text-[#141414]" aria-labelledby="pass">
        <div className="mx-auto grid max-w-[1080px] gap-10 px-5 py-14 md:grid-cols-2 md:items-center md:py-20">
          <div>
            <p className="gl-lbl text-[11px] text-[#E63329]">Side quest</p>
            <h2 id="pass" className="font-anton mt-1 text-4xl uppercase leading-none md:text-6xl">Make your visitor pass</h2>
            <p className="mt-3 max-w-md text-sm text-[#141414]/75">Pick your class, add your name and send the pass to the friend you are bringing. It is free and takes ten seconds.</p>
            <label className="mt-6 block">
              <span className="gl-lbl text-[10px]">Your name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} placeholder="e.g. Aarav" autoComplete="given-name" className="mt-1 block min-h-12 w-full border-[3px] border-[#141414] bg-white px-3 text-base font-semibold outline-none focus:border-[#E63329]" />
            </label>
            <fieldset className="mt-5">
              <legend className="gl-lbl text-[10px]">Your class</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {CLASSES.map((c) => (
                  <button key={c} type="button" onClick={() => setCls(c)} aria-pressed={cls === c} className={`min-h-11 border-[3px] border-[#141414] px-3.5 text-[13px] font-extrabold uppercase tracking-wide transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E63329] ${cls === c ? 'bg-[#141414] text-[#faf1e8] shadow-[3px_3px_0_#E63329]' : 'bg-white hover:bg-star/40'}`}>{c}</button>
                ))}
              </div>
            </fieldset>
            <button type="button" onClick={share} className="mt-6 inline-flex min-h-12 items-center gap-2 bg-[#25D366] px-6 text-sm font-extrabold uppercase tracking-wide text-[#141414] shadow-[4px_4px_0_#141414] transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141414]">
              <i className="fa-solid fa-share-nodes" aria-hidden="true" /> Share my pass
            </button>
          </div>
          <Pass name={name} cls={cls} />
        </div>
      </section>

      {/* ── PHOTO WALL ─────────────────────────────────────────────────────── */}
      <section className="py-14 md:py-20" aria-labelledby="wall">
        <div className="mx-auto max-w-[1080px] px-5">
          <p className="gl-lbl text-[11px] text-star">Photo wall</p>
          <h2 id="wall" className="font-anton mt-1 text-4xl uppercase leading-none md:text-6xl">From our last canopy</h2>
        </div>
        <ul className="gc-snap mt-8 flex gap-6 overflow-x-auto px-5 pb-8 md:justify-center md:overflow-visible">
          {PHOTOS.map((p) => (
            <li key={p.img} className={`w-[250px] shrink-0 ${p.tilt} md:w-[240px]`}>
              <figure className="bg-[#faf1e8] p-2.5 pb-10 text-[#141414] shadow-[6px_6px_0_#E63329]">
                <img src={IMG(p.img)} alt={p.alt} width="800" height="1066" loading="lazy" decoding="async" className="aspect-[3/4] w-full object-cover" />
                <figcaption className="font-anton mt-2 text-center text-lg uppercase">{p.cap}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </section>

      {/* ── MISSION BRIEFING ───────────────────────────────────────────────── */}
      <section className="mx-auto max-w-[1080px] px-5 pb-14 md:pb-20" aria-labelledby="brief">
        <p className="gl-lbl text-[11px] text-star">Mission briefing</p>
        <h2 id="brief" className="font-anton mt-1 text-4xl uppercase leading-none md:text-6xl">Be there</h2>
        <dl className="mt-8 grid gap-4 sm:grid-cols-2">
          {[
            ['When', `${EVENT.date}, ${EVENT.time}`, 'fa-clock'],
            ['Where', EVENT.venue || `${EVENT.city} (exact spot coming soon)`, 'fa-location-dot'],
            ['Stall offer', EVENT.offer, 'fa-tag'],
            ['How to buy', 'Pick what you like and pay on the spot. Take it home the same night.', 'fa-bag-shopping'],
          ].filter(([, v]) => v).map(([t, v, ic]) => (
            <div key={t} className="flex gap-4 border-[3px] border-[#faf1e8] p-4 shadow-[5px_5px_0_#E63329]">
              <i className={`fa-solid ${ic} mt-1 w-6 text-center text-xl text-star`} aria-hidden="true" />
              <div><dt className="gl-lbl text-[10px] text-[#fde0c4]">{t}</dt><dd className="mt-0.5 text-[15px] font-bold leading-snug">{v}</dd></div>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={() => { click('calendar_ics'); downloadIcs(); }} className="inline-flex min-h-11 items-center gap-2 border-[3px] border-[#faf1e8] px-5 text-sm font-extrabold uppercase tracking-wide transition hover:bg-[#faf1e8] hover:text-[#141414] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            <i className="fa-solid fa-calendar-plus" aria-hidden="true" /> Add to calendar
          </button>
          <a href={GCAL} target="_blank" rel="noopener noreferrer" onClick={() => click('calendar_google')} className="inline-flex min-h-11 items-center gap-2 border-[3px] border-[#faf1e8] px-5 text-sm font-extrabold uppercase tracking-wide transition hover:bg-[#faf1e8] hover:text-[#141414] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            <i className="fa-brands fa-google" aria-hidden="true" /> Google Calendar
          </a>
        </div>
      </section>

      {/* ── FAQ ────────────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-[780px] px-5 pb-14 md:pb-20" aria-labelledby="faq">
        <h2 id="faq" className="font-anton text-4xl uppercase leading-none md:text-5xl">Questions, answered</h2>
        <div className="mt-6 divide-y-2 divide-[#faf1e8]/20 border-y-2 border-[#faf1e8]/20">
          {FAQ.map(({ q, a }) => (
            <details key={q} className="gc-faq group py-4">
              <summary className="flex min-h-11 items-center justify-between gap-4 text-[15px] font-bold">
                {q}
                <span className="gc-plus font-anton shrink-0 text-2xl text-[#E63329] transition-transform" aria-hidden="true">+</span>
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-[#faf1e8]/80">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ── FINAL CTA ──────────────────────────────────────────────────────── */}
      <section className="border-t-[3px] border-[#faf1e8] bg-[#E63329] px-5 py-12 text-center">
        <h2 className="font-anton text-4xl uppercase leading-none md:text-5xl">Cannot make it?</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-white/90">The whole Nook is open online, delivered across India.</p>
        <Link to="/products" onClick={() => click('shop_online')} className="mt-5 inline-flex min-h-12 items-center gap-2 bg-[#141414] px-7 text-sm font-extrabold uppercase tracking-wide text-[#faf1e8] shadow-[4px_4px_0_#faf1e8] transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
          Shop UrbanNook online
        </Link>
      </section>
    </div>
  );
};

export default GurgaonStallPage;
