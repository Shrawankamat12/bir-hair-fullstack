import { Routes, Route, useLocation } from 'react-router-dom';
import { Suspense, lazy, useEffect } from 'react';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Toast from './components/Toast';
import CompareTray from './components/CompareTray';
import WhatsAppQuickContact from './components/WhatsAppQuickContact';
import SEO, { SITE_URL } from './components/SEO';
import { useStore } from './context/StoreContext';

import Home from './pages/Home';

const Shop = lazy(() => import('./pages/Shop'));
const ProductDetail = lazy(() => import('./pages/ProductDetail'));
const Cart = lazy(() => import('./pages/Cart'));
const Checkout = lazy(() => import('./pages/Checkout'));
const OrderConfirmation = lazy(() => import('./pages/OrderConfirmation'));

const Login = lazy(() => import('./pages/Login'));
const Account = lazy(() => import('./pages/Account'));
const OrderDetail = lazy(() => import('./pages/OrderDetail'));

const Wishlist = lazy(() => import('./pages/Wishlist'));
const Search = lazy(() => import('./pages/Search'));
const About = lazy(() => import('./pages/About'));
const Factory = lazy(() => import('./pages/Factory'));
const BlogList = lazy(() => import('./pages/BlogList'));
const BlogDetail = lazy(() => import('./pages/BlogDetail'));
const Contact = lazy(() => import('./pages/Contact'));
const FAQ = lazy(() => import('./pages/FAQ'));
const Wholesale = lazy(() => import('./pages/Wholesale'));
const Dropshipping = lazy(() => import('./pages/Dropshipping'));
const AdditionalBusinessPage = lazy(() => import('./pages/AdditionalBusinessPage'));
const Policy = lazy(() => import('./pages/Policy'));
const NotFound = lazy(() => import('./pages/NotFound'));


/* ============================================================
   SCROLL TO TOP
============================================================ */

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}


/* ============================================================
   LOADING FALLBACK
============================================================ */

function RouteFallback() {
  return (
    <div
      style={{
        minHeight: '60vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <span
        className="brand-mark"
        style={{ '--bm-size': '46px' }}
      >
        <span className="brand-mark-ring" />
        <span className="brand-mark-letter">B</span>
      </span>
    </div>
  );
}

const PAGE_META = {
  '/': ['B.I.R Hair India Factory | Premium Indian Remy Hair', 'Shop factory-direct Indian Remy hair extensions, wigs, closures and raw hair bundles from Delhi.'],
  '/shop': ['Shop Premium Indian Human Hair | B.I.R Hair', 'Explore human hair extensions, bundles, wigs and closures from B.I.R Hair India Factory.'],
  '/about': ['About B.I.R Hair India Factory', 'Learn about B.I.R Hair India Factory, our Delhi team, and our hair manufacturing and export operations.'],
  '/contact': ['Contact B.I.R Hair India Factory', 'Contact B.I.R Hair for product support, orders, wholesale and export enquiries.'],
  '/wholesale': ['Wholesale Hair Extensions | B.I.R Hair', 'Explore wholesale human hair products and contact B.I.R Hair about bulk orders and export support.'],
  '/journal': ['Hair Care Journal | B.I.R Hair', 'Read hair care guidance, product education and company updates from B.I.R Hair India Factory.'],
  '/factory': ['Our Factory | B.I.R Hair India Factory', 'Discover how B.I.R Hair prepares and quality-checks human hair products in Delhi, India.'],
  '/faq': ['Frequently Asked Questions | B.I.R Hair', 'Find answers about B.I.R Hair products, orders, shipping, returns and wholesale enquiries.'],
};

function DefaultSEO() {
  const { pathname } = useLocation();
  const { settings } = useStore();
  const isDynamic = /^\/(?:product\/|journal\/|category\/)/.test(pathname) || pathname === '/shop';
  const meta = PAGE_META[pathname] || ['B.I.R Hair India Factory', 'Explore premium human hair products and services from B.I.R Hair India Factory.'];
  const noindex = settings.seoNoIndex === true || /^\/(?:cart|checkout|login|reset-password|account|wishlist|search|order-confirmation)(?:\/|$)/.test(pathname);

  return (
    <SEO
      title={pathname === '/' ? (settings.seoTitle || meta[0]) : meta[0]}
      description={pathname === '/' ? (settings.seoDescription || meta[1]) : meta[1]}
      keywords={settings.seoKeywords}
      image={settings.seoShareImage}
      canonical={`${(settings.seoCanonicalBase || SITE_URL).replace(/\/+$/, '')}${pathname}`}
      siteUrl={settings.seoCanonicalBase}
      noindex={noindex}
      suppress={isDynamic}
    />
  );
}


/* ============================================================
   APP
============================================================ */

export default function App() {
  return (
    <>
      <ScrollToTop />
      <DefaultSEO />

      <Navbar />

      <main>
        <Suspense fallback={<RouteFallback />}>
          <Routes>

            {/* HOME */}
            <Route
              path="/"
              element={<Home />}
            />

            {/* SHOP */}
            <Route
              path="/shop"
              element={<Shop />}
            />

            <Route
              path="/category/:slug"
              element={<Shop />}
            />

            <Route
              path="/product/:id"
              element={<ProductDetail />}
            />

            {/* CART */}
            <Route
              path="/cart"
              element={<Cart />}
            />

            {/* CHECKOUT */}
            <Route
              path="/checkout"
              element={<Checkout />}
            />

            <Route
              path="/order-confirmation"
              element={<OrderConfirmation />}
            />

            {/* AUTH
                Login.jsx handles:
                - Login
                - Register
                - Forgot Password
                - Reset Password (via ?token= in URL)
                - Google Login
                - Facebook Login
            */}
            <Route
              path="/login"
              element={<Login />}
            />

            <Route
              path="/reset-password"
              element={<Login />}
            />

            {/* ACCOUNT */}
            <Route
              path="/account"
              element={<Account />}
            />

            <Route
              path="/account/orders/:id"
              element={<OrderDetail />}
            />

            {/* CUSTOMER */}
            <Route
              path="/wishlist"
              element={<Wishlist />}
            />

            <Route
              path="/search"
              element={<Search />}
            />

            {/* COMPANY */}
            <Route
              path="/about"
              element={<About />}
            />

            <Route
              path="/factory"
              element={<Factory />}
            />

            <Route
              path="/journal"
              element={<BlogList />}
            />

            <Route
              path="/journal/:id"
              element={<BlogDetail />}
            />

            <Route
              path="/contact"
              element={<Contact />}
            />

            <Route
              path="/faq"
              element={<FAQ />}
            />

            <Route
              path="/wholesale"
              element={<Wholesale />}
            />

            <Route
              path="/export"
              element={<Dropshipping />}
            />

            <Route
              path="/dropshipping"
              element={<Dropshipping />}
            />

            <Route
              path="/:slug"
              element={<AdditionalBusinessPage />}
            />

            {/* POLICY */}
            <Route
              path="/policy/:type"
              element={<Policy />}
            />

            {/* 404 */}
            <Route
              path="*"
              element={<NotFound />}
            />

          </Routes>
        </Suspense>
      </main>

      <Footer />

      <Toast />

      <CompareTray />
      <WhatsAppQuickContact />
    </>
  );
}