import { Link } from 'react-router-dom';
import { useNewYearSale } from '../../../utils/newYearSale';
import './newyear.css';

// What the sale gives, in plain words. Keep in step with the live promotions (admin -> Promotions).
const OFFERS = [
  { icon: 'fa-gift', tag: 'FREE', title: 'Free poster set', text: 'On every order of ₹999 or more. Pick 6 × A6, 4 × A5 or 3 × A4 posters.' },
  { icon: 'fa-bolt', tag: 'FREE STAND', title: 'LED katana + stand', text: 'Buy 1: Single or Double desk stand FREE, wall mounts 50% OFF. Buy 2 or 3: more stands and wall mounts FREE.', to: '/products' },
  { icon: 'fa-tag', tag: '50% OFF', title: 'Wooden katana + stand', text: 'Stand 50% OFF with 1 katana, a stand FREE with 2, any stand FREE with 3.', to: '/products' },
  { icon: 'fa-star', tag: '₹100 OFF', title: 'Kunai with your katana', text: 'Add a kunai to any katana: 15cm just ₹149, big 22cm just ₹449.', to: '/products' },
  { icon: 'fa-truck-fast', tag: 'FREE DELIVERY', title: 'Free delivery', text: 'On LED katanas, figures and 3D posters. Prepaid orders of ₹1,499+ ship free too.' },
  { icon: 'fa-fire', tag: 'COMBOS', title: 'Lamps, gaming & more', text: '2 lamps 10% OFF · GTA 6 controller + desk stand ₹1,049 · 2 posters for ₹999.', to: '/products' },
];
const STARS = [['4%', '12%', '0s'], ['12%', '78%', '.8s'], ['26%', '30%', '1.4s'], ['41%', '8%', '.4s'], ['57%', '84%', '1.9s'], ['70%', '18%', '1s'], ['82%', '72%', '.2s'], ['93%', '34%', '1.6s']];

const Card = ({ o, i }) => {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-star/15 text-star ring-1 ring-star/40"><i className={`fa-solid ${o.icon} text-[16px]`} aria-hidden="true" /></span>
        <span className="rounded-sm bg-star px-2 py-0.5 font-archivo text-[10.5px] font-extrabold uppercase tracking-wider text-ink">{o.tag}</span>
      </div>
      <h3 className="mt-3 font-archivo text-[17px] font-extrabold leading-snug text-paper">{o.title}</h3>
      <p className="mt-1 text-[13px] leading-relaxed text-paper/75">{o.text}</p>
    </>
  );
  const cls = 'ny-card block h-full rounded-lg border border-star/25 bg-white/[0.05] p-4 backdrop-blur-sm transition-colors hover:border-star/60 hover:bg-white/[0.09]';
  return o.to
    ? <Link to={o.to} className={cls} style={{ animationDelay: `${i * 70}ms` }}>{body}</Link>
    : <div className={cls} style={{ animationDelay: `${i * 70}ms` }}>{body}</div>;
};

/** Home-page section while the New Year sale is on: every offer, one card each, nothing to decode. */
const NewYearOffers = () => {
  const { live } = useNewYearSale();
  if (!live) return null;
  return (
    <section className="ny-night relative overflow-hidden" aria-label="New Year sale offers">
      {STARS.map(([left, top, delay]) => <span key={left} className="ny-star" style={{ left, top, animationDelay: delay }} aria-hidden="true" />)}
      <div className="relative mx-auto max-w-[1280px] px-5 py-9 md:py-12">
        <p className="text-center font-archivo text-[11px] font-extrabold uppercase tracking-[0.3em] text-star">Back by popular demand · Till 4 Jan</p>
        <h2 className="ny-gold-text mt-1 text-center font-archivo text-[30px] font-black uppercase leading-none tracking-tight md:text-[44px]">New Year Sale</h2>
        <p className="mx-auto mt-2 max-w-[520px] text-center text-[13.5px] leading-relaxed text-paper/75">You asked, we brought it back: free stands, free posters and big combo savings. Offers apply on their own in your cart.</p>
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {OFFERS.map((o, i) => <Card key={o.title} o={o} i={i} />)}
        </div>
        <div className="mt-6 text-center">
          <Link to="/offers" className="inline-flex h-11 items-center justify-center bg-star px-7 text-[13px] font-extrabold uppercase tracking-wider text-ink transition-colors hover:bg-paper">See all offers →</Link>
        </div>
      </div>
    </section>
  );
};

export default NewYearOffers;
