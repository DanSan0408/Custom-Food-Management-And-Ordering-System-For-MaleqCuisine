import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import Header from '../components/Header';
import { landingDefaults } from '../config/landingDefaults';
import {
  buildDefaultStoryCanvas,
  sanitizeBrandTokens,
  sanitizeCanvasDoc
} from '../config/canvasDefaults';
import BrandStyleInjector from '../components/canvas/BrandStyleInjector';
import CanvasPageRenderer from '../components/canvas/CanvasPageRenderer';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001';

export function StoryExperience({
  landing = landingDefaults,
  chaptersInput = null,
  menuItems = [],
  branches = [],
  slideshowImages = [],
  editable = false
}) {
  const brandTokens = sanitizeBrandTokens(landing?.brandTokens);
  const storyCanvas = landing?.storyCanvas?.sections?.length
    ? sanitizeCanvasDoc(landing.storyCanvas)
    : buildDefaultStoryCanvas(landing, chaptersInput);

  return (
    <BrandStyleInjector brandTokens={brandTokens} className="w-full flex flex-col">
      <CanvasPageRenderer
        canvasDoc={storyCanvas}
        brandTokens={brandTokens}
        menuItems={menuItems}
        branches={branches}
        slideshowImages={slideshowImages}
        showCartTray={!editable}
      />
    </BrandStyleInjector>
  );
}

export default function CompanyStoryPage() {
  const [chapters, setChapters] = useState([]);
  const [landing, setLanding] = useState(landingDefaults);
  const [menuItems, setMenuItems] = useState([]);
  const [branches, setBranches] = useState([]);
  const [slideshowImages, setSlideshowImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const loadStory = useCallback(async () => {
    try {
      const [configRes, menuRes, branchesRes] = await Promise.all([
        axios.get(`${API_BASE}/api/dashboard/config`),
        axios.get(`${API_BASE}/api/orders/menu`).catch(() => ({ data: { items: [] } })),
        axios.get(`${API_BASE}/api/orders/branches`).catch(() => ({ data: { branches: [] } }))
      ]);

      const full = Array.isArray(configRes.data?.fullStory)
        ? configRes.data.fullStory
        : [configRes.data?.fullStory].filter(Boolean);
      setChapters(full);
      setLanding({ ...landingDefaults, ...(configRes.data?.landing || {}) });
      setSlideshowImages(configRes.data?.slideshow || []);
      setMenuItems(menuRes.data?.items || []);
      setBranches(branchesRes.data?.branches || []);
      setLoadError(false);
    } catch (err) {
      setLoadError(true);
      console.error('Failed to load the story:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      await loadStory();
    };
    init();
  }, [loadStory]);

  return (
    <div className="min-h-screen bg-[#FBF7F0] text-[#261E18] flex flex-col">
      <Header />

      <main className="w-full flex-1">
        {loading ? (
          <div className="max-w-4xl mx-auto py-24 px-4 text-center space-y-3">
            <div className="h-8 w-8 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="muted text-sm">Loading kitchen story...</p>
          </div>
        ) : loadError ? (
          <div className="max-w-md mx-auto py-20 px-4 text-center">
            <div className="card p-8">
              <h2 style={{ fontSize: '20px' }}>Could not load story</h2>
              <p className="muted text-sm my-3">
                Could not reach the server. Retry syncing to load the latest story.
              </p>
              <button type="button" onClick={loadStory} className="btn accent">
                Retry sync
              </button>
            </div>
          </div>
        ) : (
          <StoryExperience
            landing={landing}
            chaptersInput={chapters}
            menuItems={menuItems}
            branches={branches}
            slideshowImages={slideshowImages}
          />
        )}
      </main>
    </div>
  );
}
