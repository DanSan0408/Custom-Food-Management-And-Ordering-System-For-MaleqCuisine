import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { landingDefaults } from '../config/landingDefaults';
import {
  buildDefaultHomeCanvas,
  sanitizeBrandTokens,
  sanitizeCanvasDoc
} from '../config/canvasDefaults';
import BrandStyleInjector from './canvas/BrandStyleInjector';
import CanvasPageRenderer from './canvas/CanvasPageRenderer';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001';

export default function DashboardSections({
  previewLanding = null,
  previewStory = null,
  editable = false
}) {
  const [config, setConfig] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(!previewLanding);

  useEffect(() => {
    let active = true;
    const loadStorefront = async () => {
      try {
        const [configRes, menuRes, branchesRes] = await Promise.all([
          axios.get(`${API_BASE}/api/dashboard/config`),
          axios.get(`${API_BASE}/api/orders/menu`).catch(() => ({ data: { items: [] } })),
          axios.get(`${API_BASE}/api/orders/branches`).catch(() => ({ data: { branches: [] } }))
        ]);
        if (!active) return;
        setConfig(configRes.data);
        setMenuItems(menuRes.data?.items || []);
        setBranches(branchesRes.data?.branches || []);
      } catch (err) {
        console.error('Failed to load storefront configuration:', err);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadStorefront();
    return () => {
      active = false;
    };
  }, []);

  const landing = {
    ...landingDefaults,
    ...(config?.landing || {}),
    ...(previewLanding || {})
  };
  const activeStory = previewStory || config?.story || null;
  const brandTokens = sanitizeBrandTokens(landing.brandTokens);
  const homeCanvas = landing.homeCanvas?.sections?.length
    ? sanitizeCanvasDoc(landing.homeCanvas)
    : buildDefaultHomeCanvas(landing, activeStory);

  if (loading && !previewLanding) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--accent)] border-t-transparent" />
        <p className="text-xs font-medium text-[var(--muted)]">Loading storefront...</p>
      </div>
    );
  }

  const hasEmbeddedFooter = (homeCanvas?.sections || []).some(
    (s) => s.visible !== false && (s.blocks || []).some((b) => b.type === 'store_footer')
  );

  return (
    <BrandStyleInjector brandTokens={brandTokens} className="w-full flex flex-col">
      <CanvasPageRenderer
        canvasDoc={homeCanvas}
        brandTokens={brandTokens}
        menuItems={menuItems}
        branches={branches}
        slideshowImages={config?.slideshow || []}
        showCartTray={!editable}
      />

      {!editable && !hasEmbeddedFooter && (
        <footer>
          <div className="logo" style={{ color: '#fff' }}>
            <i>
              <svg className="ic" style={{ fill: 'currentColor', stroke: 'none' }} viewBox="0 0 24 24">
                <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
              </svg>
            </i>
            <span>Maleq Cuisine</span>
          </div>
          <div>
            <Link to="/customer/order" className="text-white hover:text-[var(--accent)] mr-4">
              {landing.footerOrder || 'Order now'}
            </Link>
            <Link to="/customer/story" className="text-white hover:text-[var(--accent)] mr-4">
              {landing.footerStory || 'Our story'}
            </Link>
            <Link to="/track-order" className="text-white hover:text-[var(--accent)] mr-4">
              {landing.footerTrack || 'Track an order'}
            </Link>
            <Link to="/login" className="text-white hover:text-[var(--accent)]">
              Staff Portal
            </Link>
          </div>
        </footer>
      )}
    </BrandStyleInjector>
  );
}
