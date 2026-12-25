import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import SEOHead from '../../component/SEOHead';
import { track } from '../../utils/analytics';
import { getSupportWhatsAppUrl, onSupportWhatsAppClick, WA_SOURCE } from '../../utils/contactHelper';

// ── Fill these in (the page hides any line that is empty) ───────────────────────────────────────────────
const EVENT = {
  date: '31 December',
  time: '5:30 PM to 12:00 midnight',
  city: 'Gurgaon',
  venue: 'Carlton Estate-1, Gurgaon',
  mapsUrl: 'https://maps.app.goo.gl/BZVvBVvbR7ktR56A6',
  offer: 'Flat 10% off on everything, at the stall only.',
};

const MESSAGE = 'Hi Urban Nook, I will visit your stall in Gurgaon on 31 Dec. Can you tell me more?';

const Row = ({ icon, children }) => (
  <li className="flex items-start gap-3">
    <i className={`fa-solid ${icon} mt-0.5 w-5 text-center text-brand`} aria-hidden="true" />
    <span>{children}</span>
  </li>
);

/** /gurgaon: where to find our canopy on 31 Dec (QR code on the poster points here). */
const GurgaonStallPage = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
    track('stall_page_view', { event: 'gurgaon_31dec' });
  }, []);
  const click = (action) => track('stall_click', { event: 'gurgaon_31dec', action });
  return (
    <div className="font-inter min-h-screen bg-paper text-ink">
      <SEOHead
        title="UrbanNook stall in Gurgaon, 31 Dec"
        url="/gurgaon"
        description="Meet UrbanNook at our canopy in Gurgaon on 31 December, 5:30 PM to midnight: 3D-printed lamps, anime katanas and decor, available at the stall."
      />
      <section className="bg-[#8f1b27] text-[#fde0c4]">
        <div className="mx-auto max-w-[900px] px-5 pb-8 pt-14 md:pb-12 md:pt-16">
          <p className="gl-lbl text-[11px] text-star">New Year&apos;s Eve · {EVENT.city}</p>
          <h1 className="mt-1 text-[34px] font-extrabold leading-[1.05] tracking-tight md:text-5xl">Meet us in {EVENT.city}</h1>
          <p className="mt-3 max-w-md text-[14px] leading-snug text-[#fde0c4]/85">Our canopy is open on {EVENT.date}. Come see the lamps and katanas in person and take them home the same night.</p>
        </div>
      </section>

      <section className="mx-auto max-w-[900px] px-5 py-8">
        <ul className="space-y-4 text-[15px]">
          <Row icon="fa-calendar-day"><b>{EVENT.date}</b></Row>
          <Row icon="fa-clock"><b>{EVENT.time}</b></Row>
          <Row icon="fa-location-dot"><b>{EVENT.venue || `${EVENT.city} (exact spot coming soon)`}</b></Row>
          {EVENT.offer && <Row icon="fa-tag"><b>Stall offer:</b> {EVENT.offer}</Row>}
          <Row icon="fa-bag-shopping">Everything you see is available at the stall. Pay on the spot.</Row>
        </ul>

        <div className="mt-8 flex flex-wrap gap-3">
          {EVENT.mapsUrl && (
            <a href={EVENT.mapsUrl} target="_blank" onClick={() => click('directions')} rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 bg-brand px-5 text-sm font-bold text-white hover:bg-brandHi">
              <i className="fa-solid fa-diamond-turn-right" aria-hidden="true" /> Get directions
            </a>
          )}
          <a
            href={getSupportWhatsAppUrl(MESSAGE, WA_SOURCE.STALL)}
            onClick={(e) => { click('whatsapp'); onSupportWhatsAppClick(MESSAGE, WA_SOURCE.STALL)(e); }}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 bg-[#25D366] px-5 text-sm font-bold text-white hover:bg-[#1ebe5b]"
          >
            <i className="fa-brands fa-whatsapp" aria-hidden="true" /> Chat with us
          </a>
          <Link to="/products" onClick={() => click('shop_online')} className="inline-flex min-h-11 items-center gap-2 border border-ink px-5 text-sm font-bold hover:bg-ink hover:text-paper">
            Can&apos;t come? Shop online
          </Link>
        </div>
      </section>
    </div>
  );
};

export default GurgaonStallPage;
