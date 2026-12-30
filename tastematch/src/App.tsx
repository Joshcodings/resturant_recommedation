import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { parsePlanDeepLink } from '@/lib/whatsappShare';
import { getPlaceSlug } from '@/lib/routes';
import { trackEvent } from '@/lib/analytics';
import InstallPromptBanner from '@/components/common/InstallPromptBanner';
import { ThemeProvider, useTheme } from '@/context/ThemeContext';
import { RestaurantProvider } from '@/context/RestaurantContext';
import { CurrencyProvider } from '@/context/CurrencyContext';
import { ShortlistProvider, useShortlist } from '@/context/ShortlistContext';
import { DataSaverProvider, useDataSaver } from '@/context/DataSaverContext';
import { CommunityProvider } from '@/context/CommunityContext';
import { OwnerProvider } from '@/context/OwnerContext';
import { LanguageProvider, useLanguage } from '@/context/LanguageContext';
import { LocationProvider } from '@/context/LocationContext';
import CurrencySelector from '@/components/currency/CurrencySelector';
import LanguageSelector from '@/components/language/LanguageSelector';
import DiscoverView from '@/views/DiscoverView';
import GroupView from '@/views/GroupView';
import InsightsView from '@/views/InsightsView';
import StyleguideView from '@/views/StyleguideView';
import ClaimView from '@/views/ClaimView';
import TakedownView from '@/views/TakedownView';
import PrivacyView from '@/views/PrivacyView';
import AboutModal from '@/components/modals/AboutModal';
import ShortlistDrawer from '@/components/modals/ShortlistDrawer';
import { Sun, Moon, Heart, Info, Search, Users, BarChart3, Zap, AlertTriangle } from 'lucide-react';
import type { RestaurantParsed } from '@/types/restaurant';
import './index.css';

// ─── Top Bar ─────────────────────────────────────────────────────────────────

interface TopBarProps {
  onOpenAbout: () => void;
  onOpenShortlist: () => void;
}

function TopBar({ onOpenAbout, onOpenShortlist }: TopBarProps) {
  const { theme, toggleTheme } = useTheme();
  const { shortlist } = useShortlist();
  const { isDataSaver, toggleDataSaver, dataSavedKB } = useDataSaver();
  const { t } = useLanguage();

  const location = useLocation();

  return (
    <header
      className="top-bar-header"
      style={{
        height: 64,
        position: 'sticky',
        top: 0,
        zIndex: 30,
        background: 'var(--surface)',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        gap: 20,
      }}
    >
      {/* Wordmark: lowercase Space Grotesk 600 with glowing lime dot */}
      <NavLink
        to="/"
        className="tm-brand-link"
        style={{
          textDecoration: 'none',
          fontFamily: "'Space Grotesk', system-ui, sans-serif",
          fontWeight: 700,
          fontSize: 20,
          color: 'var(--text)',
          letterSpacing: '-0.03em',
          display: 'flex',
          alignItems: 'center',
          gap: 9,
          userSelect: 'none',
        }}
      >
        <span className="tm-brand-dot" aria-hidden="true" />
        <span>tastematch</span>
      </NavLink>

      {/* Nav tabs: Discover, Group, Insights, About */}
      <nav className="desktop-nav" aria-label="Main navigation">
        {[
          { to: '/', label: t('nav_discover'), isDiscover: true },
          { to: '/group', label: t('nav_group') },
          { to: '/insights', label: t('nav_insights') },
        ].map(({ to, label, isDiscover }) => {
          const isActuallyActive = isDiscover
            ? location.pathname === '/' || location.pathname.startsWith('/ng') || location.pathname.startsWith('/place')
            : location.pathname.startsWith(to);

          return (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={`tm-nav-link${isActuallyActive ? ' is-active' : ''}`}
              style={{
                padding: '7px 14px',
                borderRadius: 999,
                fontSize: 13.5,
                fontWeight: isActuallyActive ? 600 : 500,
                fontFamily: 'Inter, sans-serif',
                color: isActuallyActive ? 'var(--accent-ink)' : 'var(--text-muted)',
                background: isActuallyActive ? 'var(--accent)' : 'transparent',
                boxShadow: isActuallyActive ? '0 2px 10px var(--accent-glow)' : 'none',
                textDecoration: 'none',
              }}
            >
              {label}
            </NavLink>
          );
        })}

        {/* About tab triggers honesty modal */}
        <button
          onClick={onOpenAbout}
          className="tm-nav-link"
          style={{
            padding: '7px 14px',
            borderRadius: 999,
            fontSize: 13.5,
            fontWeight: 500,
            fontFamily: 'Inter, sans-serif',
            color: 'var(--text-muted)',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          {t('nav_about')}
        </button>
      </nav>

      {/* Right Action Icons: Shortlist & Theme */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {/* Shortlist button */}
        <button
          onClick={onOpenShortlist}
          className="tm-icon-btn"
          aria-label={`Open shortlist (${shortlist.length} saved)`}
          title={`Shortlist (${shortlist.length})`}
          style={{
            height: 38,
            padding: '0 12px',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            background: shortlist.length > 0 ? 'var(--accent-soft)' : 'var(--surface-2)',
            border: shortlist.length > 0 ? '1px solid var(--accent-deep)' : '1px solid var(--border)',
            borderRadius: 10,
            color: shortlist.length > 0 ? 'var(--accent-deep)' : 'var(--text-muted)',
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 600,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <Heart size={15} strokeWidth={1.75} fill={shortlist.length > 0 ? 'var(--accent)' : 'none'} />
          <span>{shortlist.length}</span>
        </button>

        {/* Data Saver Mode Toggle (Feature 7) */}
        <button
          onClick={toggleDataSaver}
          className="tm-icon-btn"
          aria-label={`Data Saver is ${isDataSaver ? 'ON' : 'OFF'}`}
          title={isDataSaver ? `Data Saver ON: ~${dataSavedKB} KB saved this session` : 'Enable Data Saver: suppresses map tiles, saves mobile data'}
          style={{
            height: 38,
            padding: '0 12px',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            background: isDataSaver ? 'rgba(16, 185, 129, 0.14)' : 'var(--surface-2)',
            border: isDataSaver ? '1px solid #10b981' : '1px solid var(--border)',
            borderRadius: 10,
            color: isDataSaver ? '#10b981' : 'var(--text-muted)',
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          <Zap size={14} strokeWidth={2} fill={isDataSaver ? '#10b981' : 'none'} />
          <span>{isDataSaver ? `Data Saver (~${dataSavedKB} KB)` : 'Data Saver'}</span>
        </button>

        {/* Language selector (Feature 12) */}
        <LanguageSelector />

        {/* Currency selector (left of theme toggle per amendment 5) */}
        <CurrencySelector />


        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="tm-icon-btn"
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          style={{
            width: 38,
            height: 38,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--surface-2)',
            border: '1px solid var(--border)',
            borderRadius: 10,
            color: 'var(--text-muted)',
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          {theme === 'dark' ? <Sun size={17} strokeWidth={1.6} /> : <Moon size={17} strokeWidth={1.6} />}
        </button>
      </div>
    </header>
  );
}

// ─── Footer ──────────────────────────────────────────────────────────────────

function Footer({ onOpenAbout }: { onOpenAbout: () => void }) {
  return (
    <footer
      style={{
        borderTop: '1px solid var(--border)',
        background: 'var(--surface)',
        padding: '32px 24px',
        color: 'var(--text-muted)',
        fontSize: 13,
        fontFamily: 'Inter, sans-serif',
        lineHeight: '20px',
      }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: 20,
        }}
      >
        <div style={{ maxWidth: 640 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text)', fontWeight: 600, marginBottom: 4 }}>
            <span>TasteMatch</span>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 400 }}>· University Data Science Project</span>
          </div>
          <p style={{ margin: 0, fontSize: 12 }}>
            Data source: Public Zomato dataset (Kaggle). This is an older snapshot with no explicit date; restaurants may have closed.
            Approx. 90% of records are from the Delhi NCR region.
          </p>
          <p style={{ margin: '6px 0 0', fontSize: 11 }}>
            Restaurant location data © OpenStreetMap contributors, available under the Open Database License (ODbL).
            Nigeria data retrieved 2026-10-07. OpenStreetMap is community-mapped, so many places are missing or out of date.
          </p>
          <p style={{ margin: '6px 0 0', fontSize: 11 }}>
            Prices come from an older dataset snapshot and are converted at today's indicative exchange rates, so treat amounts as rough estimates. Current menu prices are likely higher. Rates are not for financial use.{' '}
            <a href="https://www.exchangerate-api.com" target="_blank" rel="noreferrer" style={{ color: 'var(--text-muted)', textDecoration: 'underline' }}>
              Rates by ExchangeRate-API
            </a>
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <NavLink
            to="/claim"
            style={{
              color: 'var(--accent-deep)',
              fontSize: 13,
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            Claim Restaurant
          </NavLink>
          <NavLink
            to="/takedown"
            style={{
              color: 'var(--text-muted)',
              fontSize: 13,
              textDecoration: 'underline',
            }}
          >
            Takedown / Correction
          </NavLink>
          <NavLink
            to="/privacy"
            style={{
              color: 'var(--text-muted)',
              fontSize: 13,
              textDecoration: 'underline',
            }}
          >
            Privacy & NDPA
          </NavLink>
          <button
            onClick={onOpenAbout}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              color: 'var(--text)',
              fontSize: 13,
              cursor: 'pointer',
              textDecoration: 'underline',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <Info size={14} strokeWidth={1.5} />
            <span>Honesty & Methodology</span>
          </button>
        </div>
      </div>
    </footer>
  );
}

// ─── App Shell ────────────────────────────────────────────────────────────────

function AppShell() {
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isShortlistOpen, setIsShortlistOpen] = useState(false);
  const { isDraft, currentLanguage, disclaimer, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const rawHash = typeof window !== 'undefined' ? window.location.hash : '';
    if (rawHash.startsWith('#/')) {
      const cleanRoute = rawHash.slice(1);
      navigate(cleanRoute, { replace: true });
      return;
    }
    const rawSearch = typeof window !== 'undefined' ? window.location.search : '';
    const parsed = parsePlanDeepLink(rawHash) || parsePlanDeepLink(rawSearch);
    if (parsed) {
      if ((parsed.type === 'crawl' || (parsed.stops && parsed.stops.length > 1)) && location.pathname !== '/group') {
        const query = rawHash.includes('?') ? rawHash.split('?')[1] : (rawSearch.replace(/^\?/, '') || '');
        navigate(`/group?${query}`);
      }
    }
  }, [location, navigate]);

  useEffect(() => {
    trackEvent({
      type: 'page_view',
      path: location.pathname,
      title: document.title,
    });
  }, [location.pathname]);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'transparent' }}>
      {isDraft && (
        <div
          data-testid="language-draft-banner"
          style={{
            background: 'rgba(234, 179, 8, 0.12)',
            borderBottom: '1px solid rgba(234, 179, 8, 0.35)',
            color: 'var(--text)',
            fontSize: 12,
            padding: '7px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            fontFamily: 'Inter, sans-serif',
            textAlign: 'center',
          }}
        >
          <AlertTriangle size={14} style={{ color: '#d97706', flexShrink: 0 }} />
          <span>
            <strong>{currentLanguage.label} ({currentLanguage.nativeLabel})</strong>: {t('draft_disclaimer_notice')}{' '}
            <strong style={{ color: '#b45309' }}>{disclaimer}</strong>.
          </span>
        </div>
      )}

      <TopBar
        onOpenAbout={() => setIsAboutOpen(true)}
        onOpenShortlist={() => setIsShortlistOpen(true)}
      />
      <InstallPromptBanner />

      <main style={{ flex: 1 }}>
        <Routes>
          <Route path="/" element={<DiscoverView />} />
          <Route path="/ng/:citySlug" element={<DiscoverView />} />
          <Route path="/ng/:citySlug/:cuisineSlug" element={<DiscoverView />} />
          <Route path="/place/:placeSlug" element={<DiscoverView />} />
          <Route path="/claim" element={<ClaimView />} />
          <Route path="/claim/:placeSlug" element={<ClaimView />} />
          <Route path="/takedown" element={<TakedownView />} />
          <Route path="/privacy" element={<PrivacyView />} />
          <Route path="/group" element={<GroupView />} />
          <Route path="/insights" element={<InsightsView />} />
          <Route
            path="/about"
            element={
              <div style={{ padding: '64px 24px', maxWidth: 680, margin: '0 auto' }}>
                <AboutModal open={true} onClose={() => navigate('/')} />
              </div>
            }
          />
          {/* Hidden dev route — not in nav (amendment 8) */}
          <Route path="/styleguide" element={<StyleguideView />} />
          <Route path="*" element={<DiscoverView />} />
        </Routes>
      </main>

      <Footer onOpenAbout={() => setIsAboutOpen(true)} />

      {/* Mobile Bottom Navigation Bar (below 768px) */}
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            isActive || location.pathname.startsWith('/ng') || location.pathname.startsWith('/place') ? 'active' : ''
          }
        >
          <Search size={18} strokeWidth={2} />
          <span>{t('nav_discover')}</span>
        </NavLink>
        <NavLink to="/group" className={({ isActive }) => (isActive ? 'active' : '')}>
          <Users size={18} strokeWidth={2} />
          <span>{t('nav_group')}</span>
        </NavLink>
        <NavLink to="/insights" className={({ isActive }) => (isActive ? 'active' : '')}>
          <BarChart3 size={18} strokeWidth={2} />
          <span>{t('nav_insights')}</span>
        </NavLink>
        <button onClick={() => setIsAboutOpen(true)} type="button">
          <Info size={18} strokeWidth={2} />
          <span>{t('nav_about')}</span>
        </button>
      </nav>

      {/* Global Modals */}
      <AboutModal open={isAboutOpen} onClose={() => setIsAboutOpen(false)} />
      <ShortlistDrawer
        open={isShortlistOpen}
        onClose={() => setIsShortlistOpen(false)}
        onSelectRestaurant={(r: RestaurantParsed) => {
          navigate(`/place/${getPlaceSlug(r)}`);
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <ThemeProvider>
        <DataSaverProvider>
          <CommunityProvider>
            <OwnerProvider>
              <RestaurantProvider>
                <LocationProvider>
                  <CurrencyProvider>
                    <ShortlistProvider>
                      <BrowserRouter>
                        <AppShell />
                      </BrowserRouter>
                    </ShortlistProvider>
                  </CurrencyProvider>
                </LocationProvider>
              </RestaurantProvider>
            </OwnerProvider>
          </CommunityProvider>
        </DataSaverProvider>
      </ThemeProvider>
    </LanguageProvider>
  );
}

