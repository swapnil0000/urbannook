import { useState, useEffect, useRef, Suspense, useMemo, lazy } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { useGetWishlistQuery } from '../../store/api/userApi';
import { useGetProductsQuery, useGetCategoriesQuery } from '../../store/api/productsApi';
import { logout as logoutAction } from '../../store/slices/authSlice';
import { setShowLoginModal, clearLoginCallback } from '../../store/slices/uiSlice';
import { useLogoutMutation } from '../../store/api/authApi';
import { useAuth, useUI } from '../../hooks/useRedux';
import { clearCsrfToken } from '../../store/api/apiSlice';
import { categoryPath, CATEGORY_LABEL, sortByCategoryPriority } from '../../utils/categoryUrl';
import { buildNavMenu } from '../../utils/navMenu';
import NavDropdown from './NavDropdown';
import MobileNavAccordion from './MobileNavAccordion';
import { useSiteCampaign } from '../../hooks/useSiteCampaign';
import { afterPageLoad } from '../festive/christmas/afterLoad';
import { SANTA_FACE } from '../festive/christmas/santaFace';

/* Labels the team already uses. Anything new falls back to the admin's own
   category name - better a plain "Decor" than an invented "Decors". */
const MAX_NAV_CATEGORIES = 4; // beyond this the bar wraps; "Shop All" covers the rest
// Order: CATEGORY_PRIORITY (utils/categoryUrl.js). Every category stays in the mobile drawer.

const SignupForm = lazy(() => import('./auth/SignupForm'));
const LoginForm = lazy(() => import('./auth/LoginForm'));
const CartDrawer = lazy(() => import('./CartDrawer'));
const SearchOverlay = lazy(() => import('./SearchOverlay'));
// (fetched after the page has loaded; the bar's place is held meanwhile so the page does not jump)
const SantaSearchBar = lazy(() => afterPageLoad().then(() => import('../festive/christmas/campaign/ChristmasCampaign')).then((m) => ({ default: m.SantaSearchBar })));

// Same size and look as the Christmas search bar, but ships with the header (the Santa picture is 3 KB), so the strip is
// never empty while the Christmas artwork (~400 KB) loads after the page. The real bar replaces it with no jump.
const SantaSearchFallback = ({ onSearch, onSanta }) => (
  <div className="border-b border-white/10 bg-ink pb-[10px] pt-1">
    <div className="mx-auto max-w-[520px]">
      <div className="mx-[13px] flex h-[46.2px] items-center rounded-[12px] border border-[#d9cfbd] bg-paper pl-[11.7px] pr-[4.5px] shadow-[0_1px_6px_rgba(0,0,0,0.25)]">
        <button type="button" onClick={onSearch} aria-label="Search products" aria-haspopup="dialog" className="flex h-full min-w-0 flex-1 items-center text-left outline-none">
          <svg viewBox="0 0 24 24" fill="none" stroke="#7a6f64" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-[22px] shrink-0" aria-hidden="true"><path d="m21 21-4.34-4.34" /><circle cx="11" cy="11" r="8" /></svg>
          <span className="ml-[8.8px] min-w-0 flex-1 truncate text-[16.4px] text-[#7a6f64]">Search ″Katana″</span>
        </button>
        <span className="h-[20px] w-px bg-[#d9cfbd]" />
        <button type="button" onClick={onSanta} className="ml-[10.5px] flex h-[37.6px] w-[102.5px] items-center rounded-[11px] border border-[#d9a9a3] bg-[#f7e8d3] pl-[1.5px] text-left">
          <img src={SANTA_FACE} alt="" className="h-[33.3px] w-[32.8px] rounded-[8px]" />
          <span className="ml-[4px] text-[12px] font-semibold leading-[13.8px] text-[#b3303f]">Santa<br />Offers</span>
        </button>
      </div>
    </div>
  </div>
);

/* Dark sticky header with the animated URBANNOOK wordmark.
   Cart open/close lives in Redux (uiSlice.showCartModal) so the PDP / bottom-nav
   can open this same drawer instance via useUI().openCart(). */
const NewHeader = () => {
  const location = useLocation();
  const { can, themeKey } = useSiteCampaign();
  const santaSearch = location.pathname === '/' && themeKey === 'christmas' && can('headerAccent');
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { items: cartItems, totalQuantity } = useSelector((state) => state.cart);
  const { isAuthenticated, user: authUser } = useAuth();
  const { showLoginModal, loginCallback } = useSelector((state) => state.ui);
  const { showCartModal: showCart, openCart, closeCart } = useUI();
  // The drawer fetches offers, coupons and promotions on mount: mount it on first open (code preloaded when idle).
  const [cartUsed, setCartUsed] = useState(false);
  useEffect(() => { if (showCart) setCartUsed(true); }, [showCart]);
  useEffect(() => {
    const warm = () => { import('./CartDrawer'); import('./SearchOverlay'); };
    if (typeof window.requestIdleCallback === 'function') { const id = window.requestIdleCallback(warm, { timeout: 4000 }); return () => window.cancelIdleCallback?.(id); }
    const t = setTimeout(warm, 3000); return () => clearTimeout(t);
  }, []);
  const wishlistItems = useSelector((state) => state.wishlist.items);

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [openMobileMenu, setOpenMobileMenu] = useState(null); // one accordion open at a time
  const [showLogin, setShowLogin] = useState(false);
  const [showSignup, setShowSignup] = useState(false);
  const [user, setUser] = useState(null);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const ddRef = useRef(null);
  const headerRef = useRef(null);
  const [menuTop, setMenuTop] = useState(64);

  const wishlistCount = wishlistItems?.length;
  useGetWishlistQuery(undefined, { skip: !isAuthenticated, refetchOnMountOrArgChange: false });
  const [logoutAPI, { isLoading: isLoggingOut }] = useLogoutMutation();

  /* The nav used to hard-code Lamps + Pen Stands, which between them cover one
     product each - while Anime, the largest part of the catalogue, had no way
     in at all. There is no categories endpoint (products/categories 404s), so
     the categories are read off the catalogue itself, the same way the shop
     page derives its filter chips. Same query args as the home page, so on
     that page this is a cache hit rather than a second request. */
  const { data: prodRes } = useGetProductsQuery({ page: 1, limit: 24 });

  const categories = useMemo(() => {
    const list = prodRes?.data?.products || prodRes?.data?.listofPublishedProducts || [];
    const seen = [];
    list.forEach((p) => {
      const c = p?.productCategory;
      if (c && !seen.includes(c)) seen.push(c);
    });
    return sortByCategoryPriority(seen);
  }, [prodRes]);

  // Desktop dropdown per category (series/collections + its products), built
  // from data already on the page: the products list above and GET /categories.
  const { data: pagesRes } = useGetCategoriesQuery();
  const categoryLinks = useMemo(() => {
    const list = prodRes?.data?.products || prodRes?.data?.listofPublishedProducts || [];
    return categories.map((c) => ({
      name: CATEGORY_LABEL[c] || c,
      path: categoryPath(c),
      key: `cat-${c}`,
      menu: buildNavMenu(c, list, pagesRes?.data || []),
    }));
  }, [categories, prodRes, pagesRes]);

  // "3D Posters" takes the place of the old Customize link (Customize is still reachable from the home page and
  // /customize). It points at the lenticular posters product page, found by name so no product id is hard-coded;
  // no such live product = no link.
  const postersLink = useMemo(() => {
    const list = prodRes?.data?.products || prodRes?.data?.listofPublishedProducts || [];
    const p = list.find((x) => /lenticular poster/i.test(x?.productName || ''));
    return p ? { name: '3D Posters', path: `/products/${p.productId}`, key: 'posters' } : null;
  }, [prodRes]);

  const navLinks = useMemo(() => [
    { name: 'Shop All', path: '/products', key: 'products' },
    // Offers right after Shop All: with 10+ live offers it is a main way in.
    { name: 'Offers', path: '/offers', key: 'offers' },
    ...categoryLinks.slice(0, MAX_NAV_CATEGORIES),
    ...(postersLink ? [postersLink] : []),
  ], [categoryLinks, postersLink]);

  /* The drawer has room to list every category, so it never hides one. */
  const mobileNavLinks = useMemo(() => [
    { name: 'Shop All', path: '/products', key: 'products' },
    { name: 'Offers', path: '/offers', key: 'offers' },
    ...categoryLinks,
    ...(postersLink ? [postersLink] : []),
  ], [categoryLinks, postersLink]);

  const activeRoute = useMemo(() => {
    const path = location.pathname;
    if (path === '/') return 'home';
    if (postersLink && path === postersLink.path) return 'posters';
    if (path.startsWith('/products') || path.startsWith('/product/')) return 'products';
    if (path === '/contact-us') return 'support';
    if (path === '/about-us') return 'about-us';
    if (path.startsWith('/customize')) return 'customize';
    if (path.startsWith('/offers')) return 'offers';
    return '';
  }, [location.pathname, postersLink]);

  useEffect(() => {
    const syncUser = () => {
      const storedUser = JSON.parse(localStorage.getItem('user') || 'null');
      if (isAuthenticated && authUser) setUser(authUser);
      else if (storedUser && localStorage.getItem('authToken')) setUser(storedUser);
      else setUser(null);
    };
    syncUser();
    window.addEventListener('storage', syncUser);
    return () => window.removeEventListener('storage', syncUser);
  }, [isAuthenticated, authUser]);

  useEffect(() => { setShowLogin(!!showLoginModal); }, [showLoginModal]);

  // open cart drawer from the mobile bottom-nav (GlMobileNav dispatches this event)
  useEffect(() => {
    const open = () => openCart();
    window.addEventListener('openCartDrawer', open);
    return () => window.removeEventListener('openCartDrawer', open);
  }, [openCart]);

  // The open mobile menu fills the screen below the header (whose position depends
  // on the announcement bar), over the bottom bar; the page behind does not scroll.
  useEffect(() => {
    if (!isMenuOpen) return undefined;
    const measure = () => setMenuTop(Math.max(0, Math.round(headerRef.current?.querySelector('[data-header-row]')?.getBoundingClientRect().bottom || 64)));
    measure();
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    window.addEventListener('resize', measure);
    return () => { document.body.style.overflow = overflow; window.removeEventListener('resize', measure); };
  }, [isMenuOpen]);

  // close menu/dropdown on route change
  useEffect(() => { setIsMenuOpen(false); setShowUserDropdown(false); setShowSearch(false); }, [location.pathname]);

  const handleLogout = async () => {
    try {
      await logoutAPI().unwrap();
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      setUser(null); setShowUserDropdown(false); setIsMenuOpen(false);
      dispatch(logoutAction()); clearCsrfToken();
      window.dispatchEvent(new Event('storage'));
      navigate('/');
    }
  };

  const handleMobileNav = (path) => { setIsMenuOpen(false); navigate(path); };

  const Icon = {
    search: <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>,
    user: <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>,
    heart: <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z" /></svg>,
    cart: <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M6 7h12l1 13H5L6 7z" /><path d="M9 7a3 3 0 0 1 6 0" /></svg>,
  };

  return (
    <>
      <header ref={headerRef} className="sticky top-0 z-50 bg-ink/95 backdrop-blur border-b border-white/10 font-inter text-paper">
        <div data-header-row className="max-w-[1280px] mx-auto px-5 h-16 flex items-center justify-between gap-4">
          {/* left */}
          <div className="flex items-center gap-2.5">
            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="lg:hidden w-9 h-9 grid place-items-center" aria-label="Menu">
              <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">{isMenuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 6h16M4 12h16M4 18h16" />}</svg>
            </button>
            <Link to="/" className="flex items-center shrink-0" aria-label="UrbanNook - home">
              <span className="un-wordmark font-archivo font-extrabold text-2xl md:text-3xl tracking-tight uppercase select-none">urbannook</span>
            </Link>
          </div>

          {/* center nav */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold">
            {navLinks.map((item) => (item.menu ? (
              <NavDropdown key={item.key} label={item.name} to={item.path} active={location.pathname === item.path} menu={item.menu} />
            ) : (
              <Link key={item.key} to={item.path} className={`flex items-center gap-1.5 transition-colors ${activeRoute === item.key ? 'text-brand' : 'text-paper/70 hover:text-brand'}`}>
                {item.name}
              </Link>
            )))}
          </nav>

          {/* right actions */}
          <div className="flex items-center gap-3 md:gap-4">
            {/* The Christmas search bar under the header does this job on the home page while the campaign is on; when it ends, this icon is back. */}
            {!(santaSearch && !isMenuOpen) && <button onClick={() => { setIsMenuOpen(false); setShowSearch(true); }} className="w-9 h-9 grid place-items-center hover:text-brand transition-colors" aria-label="Search products" aria-haspopup="dialog">{Icon.search}</button>}
            {user ? (
              <div className="relative hidden sm:block" ref={ddRef}>
                <button onClick={() => setShowUserDropdown((s) => !s)} className="flex items-center gap-2 pl-1 pr-2.5 py-1.5 rounded-full border border-white/20 hover:border-white/50 transition-colors">
                  <span className="w-7 h-7 rounded-full bg-brand text-white grid place-items-center text-xs font-bold">{user?.name?.charAt(0)?.toUpperCase() || 'U'}</span>
                  <span className="text-sm font-semibold max-w-[80px] truncate">{user?.name?.split(' ')[0]}</span>
                </button>
                {showUserDropdown && (
                  <div className="absolute right-0 mt-2 w-56 bg-white text-ink rounded-2xl shadow-xl border border-hair overflow-hidden z-50">
                    <div className="p-4 border-b border-hair"><p className="text-sm font-bold">{user.name}</p><p className="text-xs text-muted truncate">{user.email}</p></div>
                    <div className="p-2 text-sm">
                      <Link to="/profile" onClick={() => setShowUserDropdown(false)} className="block px-3 py-2.5 rounded-xl hover:bg-surface">Profile</Link>
                      <Link to="/orders" onClick={() => setShowUserDropdown(false)} className="block px-3 py-2.5 rounded-xl hover:bg-surface">My Orders</Link>
                      <Link to="/customer-support" onClick={() => setShowUserDropdown(false)} className="block px-3 py-2.5 rounded-xl hover:bg-surface">Support</Link>
                    </div>
                    <div className="p-2 border-t border-hair"><button onClick={handleLogout} disabled={isLoggingOut} className="w-full text-left px-3 py-2.5 text-sm text-sale rounded-xl hover:bg-surface disabled:opacity-50">{isLoggingOut ? 'Logging out…' : 'Logout'}</button></div>
                  </div>
                )}
              </div>
            ) : (
              <button onClick={() => setShowLogin(true)} className="w-9 h-9 grid place-items-center hover:text-brand transition-colors" aria-label="Account">{Icon.user}</button>
            )}

            {user && (
              <Link to="/wishlist" className="relative w-9 h-9 hidden sm:grid place-items-center hover:text-brand transition-colors" aria-label="Wishlist">
                {Icon.heart}
                {wishlistCount > 0 && <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-sale text-white text-[10px] font-bold grid place-items-center">{wishlistCount}</span>}
              </Link>
            )}

            <button onClick={openCart} className="relative w-9 h-9 grid place-items-center hover:text-brand transition-colors" aria-label="Cart">
              {Icon.cart}
              {totalQuantity > 0 && <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-sale text-white text-[10px] font-bold grid place-items-center">{totalQuantity}</span>}
            </button>
          </div>
        </div>

        {santaSearch && !isMenuOpen && (
          <Suspense fallback={<SantaSearchFallback onSearch={() => setShowSearch(true)} onSanta={() => navigate('/offers')} />}>
            <SantaSearchBar onSearch={() => setShowSearch(true)} onSanta={() => navigate('/offers')} />
          </Suspense>
        )}

        {/* mobile dropdown */}
        {isMenuOpen && (
          <div className="un-scroll lg:hidden border-t border-white/10 bg-ink text-paper px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain" style={{ height: `calc(100dvh - ${menuTop}px)` }}>
            <nav className="flex flex-col">
              {mobileNavLinks.map((item) => (item.menu ? (
                <MobileNavAccordion key={item.key} label={item.name} active={location.pathname === item.path} menu={item.menu} onNavigate={handleMobileNav} open={openMobileMenu === item.key} onToggle={() => setOpenMobileMenu((k) => (k === item.key ? null : item.key))} />
              ) : (
                <button key={item.key} onClick={() => handleMobileNav(item.path)} className={`text-left py-3 border-b border-white/10 font-semibold ${activeRoute === item.key ? 'text-brand' : 'text-paper'}`}>{item.name}</button>
              )))}
            </nav>
            {user ? (
              <div className="flex items-center justify-between py-4">
                <div className="flex items-center gap-2.5"><span className="w-9 h-9 rounded-full bg-brand text-white grid place-items-center font-bold">{user?.name?.charAt(0)?.toUpperCase() || 'U'}</span><span className="font-semibold">{user?.name?.split(' ')[0]}</span></div>
                <button onClick={handleLogout} disabled={isLoggingOut} className="text-sm text-sale font-semibold">Logout</button>
              </div>
            ) : (
              <button onClick={() => { setIsMenuOpen(false); setShowLogin(true); }} className="gl-press w-full mt-4 bg-brand text-white font-bold text-sm py-3 rounded-xl hover:bg-brandHi">Login / Sign up</button>
            )}
          </div>
        )}
      </header>

      {showSearch && (
        <Suspense fallback={null}>
          <SearchOverlay onClose={() => setShowSearch(false)} />
        </Suspense>
      )}

      {/* modals */}
      <Suspense fallback={<div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60"><div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin"></div></div>}>
        {showLogin && (
          <LoginForm
            onClose={() => { setShowLogin(false); dispatch(setShowLoginModal(false)); dispatch(clearLoginCallback()); }}
            onLoginSuccess={(u) => {
              setUser(u); setShowLogin(false); dispatch(setShowLoginModal(false));
              if (loginCallback && loginCallback.startsWith('navigate:')) navigate(loginCallback.replace('navigate:', ''));
              else if (loginCallback) window.dispatchEvent(new CustomEvent('loginSuccess', { detail: { callback: loginCallback } }));
              dispatch(clearLoginCallback());
            }}
            onSwitchToSignup={() => { setShowLogin(false); setShowSignup(true); dispatch(setShowLoginModal(false)); }}
          />
        )}
        {showSignup && (
          <SignupForm
            onClose={() => setShowSignup(false)}
            onSignupSuccess={(u) => {
              setUser(u); setShowSignup(false);
              if (loginCallback && loginCallback.startsWith('navigate:')) navigate(loginCallback.replace('navigate:', ''));
              dispatch(clearLoginCallback());
            }}
            onSwitchToLogin={() => { setShowSignup(false); setShowLogin(true); }}
          />
        )}

        {cartUsed && (
          <CartDrawer
            isOpen={showCart}
            onClose={closeCart}
            cartItems={cartItems}
          />
        )}
      </Suspense>
    </>
  );
};

export default NewHeader;
