import { useCallback, useEffect, useRef, useState, useContext } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import { OrderContext } from '../context/orderContextValue';
import { landingDefaults } from '../config/landingDefaults';
import MalaysianCoastArt from './MalaysianCoastArt';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const LEGACY_HERO_COPY = new Set([
  'welcome to maleq cuisine',
  'good food',
  'great moments',
  'good food great moments',
  'pull up a chair bring your appetite and find something delicious to share',
  'order your way',
  'explore the menu',
  'made for sharing ✳ made for you'
]);

const resolveHeroCopy = (value, fallback) => {
  const normalized = String(value || '').trim().toLowerCase().replace(/\p{P}/gu, ' ').replace(/\s+/g, ' ');
  return normalized && !LEGACY_HERO_COPY.has(normalized) ? value : fallback;
};

// Helper function to construct full image URL
const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  if (path.startsWith('/uploads/')) return `${API_BASE}${path}`;
  return path;
};

// 1. Editorial hero with configurable promotional photography
function Slideshow({ images, editable = false, initialMode = 'fill', onModeChange, content = landingDefaults }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [imageMode, setImageMode] = useState(initialMode);
  const [playing, setPlaying] = useState(() => content.autoplay !== false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const slides = images && images.length > 0 ? images : [
    {
      id: 'default-1',
      image_url: null,
      alt_text: 'Maleq Cuisine Signature Malaysian Feasts',
      banner_theme: 'amber'
    }
  ];

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPreference = () => setReducedMotion(mediaQuery.matches);
    syncPreference();
    mediaQuery.addEventListener?.('change', syncPreference);
    return () => mediaQuery.removeEventListener?.('change', syncPreference);
  }, []);

  useEffect(() => {
    if (slides.length < 2 || !playing || reducedMotion) return undefined;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, (content.slideSeconds || 5) * 1000);
    return () => clearInterval(interval);
  }, [slides.length, playing, reducedMotion, content.slideSeconds]);

  const handlePrev = (e) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = (e) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % slides.length);
  };

  return (
    <section className="maleq-landing-hero" aria-label="Featured promotions">
      <div className="maleq-hero-frame">
        <div className="maleq-hero-stage group">
          {slides.map((slide, index) => {
            const isActive = index === currentIndex % slides.length;
            return (
              <div
                key={slide.id || index}
                className={`maleq-hero-slide absolute inset-0 transition-opacity duration-700 ease-in-out ${
                  isActive ? 'is-active opacity-100 z-10' : 'opacity-0 pointer-events-none z-0'
                }`}
                aria-hidden={!isActive}
              >
                {slide.image_url ? (
                  <img
                    src={getImageUrl(slide.image_url)}
                    alt={slide.alt_text || 'Promotional Banner'}
                    className="maleq-hero-image w-full h-full object-cover transition-transform duration-1000 group-hover:scale-102"
                    style={{ objectFit: imageMode === 'fit' ? 'contain' : 'cover' }}
                  />
                ) : (
                  /* Decorative fallback artwork when no promotion image is configured */
                  <div className="w-full h-full relative overflow-hidden bg-gradient-to-r from-[#153b43] via-[#236267] to-[#d17b52]">
                    <MalaysianCoastArt className="maleq-coast-art" />
                  </div>
                )}
              </div>
            );
          })}

          <div className="maleq-hero-shade" aria-hidden="true" />

          {/* Left Arrow Button */}
          {slides.length > 1 && (
            <button
              type="button"
              onClick={handlePrev}
              className="maleq-hero-arrow maleq-hero-arrow-prev"
              aria-label="Previous slide"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}

          {/* Right Arrow Button */}
          {slides.length > 1 && (
            <button
              type="button"
              onClick={handleNext}
              className="maleq-hero-arrow maleq-hero-arrow-next"
              aria-label="Next slide"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          )}

          {/* Bottom Pill Indicators & Controls */}
          {slides.length > 1 && (
            <div className="maleq-hero-controls" aria-label="Promotion slideshow controls">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setCurrentIndex(idx); }}
                  className={`maleq-hero-indicator ${idx === currentIndex % slides.length ? 'is-active' : ''}`}
                  aria-label={`Jump to slide ${idx + 1}`}
                  aria-current={idx === currentIndex % slides.length ? 'true' : undefined}
                />
              ))}
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setPlaying(!playing); }}
                className="maleq-hero-play"
                aria-label={playing ? 'Pause' : 'Play'}
                aria-pressed={playing}
              >
                {playing ? '⏸' : '▶'}
              </button>
            </div>
          )}

          {/* Admin Edit Controls if in Designer */}
          {editable && (
            <div className="maleq-slide-edit">
              <button onClick={(e) => { e.stopPropagation(); setImageMode('fit'); onModeChange?.('fit'); }} className="px-3 py-1 bg-white text-slate-800 rounded text-xs font-bold shadow">Fit</button>
              <button onClick={(e) => { e.stopPropagation(); setImageMode('fill'); onModeChange?.('fill'); }} className="px-3 py-1 bg-white text-slate-800 rounded text-xs font-bold shadow">Fill</button>
            </div>
          )}
        </div>

      </div>
    </section>
  );
}

// 2. Fulfillment options
function OrderMethodSelector({ content = landingDefaults }) {
  const navigate = useNavigate();
  const { setOrderType, setCurrentStep } = useContext(OrderContext);

  const handleSelectType = (type) => {
    setOrderType(type);
    setCurrentStep('order');
    navigate('/customer/order');
  };

  const methods = [
    {
      type: 'delivery',
      title: content.deliveryTitle || 'Delivery',
      description: content.deliveryDescription || 'Your favourites, brought to you.',
      icon: (
        <svg className="w-8 h-8 text-[#de4f02]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h2m-8 0a2 2 0 100 4 2 2 0 000-4zm10 0a2 2 0 100 4 2 2 0 000-4z" />
        </svg>
      )
    },
    {
      type: 'pickup',
      title: content.pickupTitle || 'Pickup',
      description: content.pickupDescription || 'Order ahead and collect when ready.',
      icon: (
        <svg className="w-8 h-8 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
        </svg>
      )
    },
    {
      type: 'dine_in',
      title: content.dineInTitle || 'Dine in',
      description: content.dineInDescription || 'Take a seat and make yourself at home.',
      icon: (
        <svg className="w-8 h-8 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
      )
    }
  ];

  return (
    <section className="maleq-order-section">
      <div className="maleq-order-inner">
        <div className="maleq-order-intro">
          <p className="maleq-section-kicker">
            {content.orderEyebrow || 'Your table, your way'}
          </p>
          <h2>
            {content.orderTitle || 'How will you'}<br /><em>{content.orderAccent || 'enjoy Maleq?'}</em>
          </h2>
          <p>
            {content.orderDescription || 'However you choose to join us, something delicious awaits.'}
          </p>
        </div>

        <div className="maleq-order-options">
          {methods.map((method, index) => (
            <button
              key={method.type}
              type="button"
              onClick={() => handleSelectType(method.type)}
              className="maleq-order-option"
            >
              <div className="maleq-order-option-main">
                <div className="maleq-order-option-icon">{method.icon}</div>
                <div>
                  <span className="maleq-option-number">{String(index + 1).padStart(2, '0')}</span>
                  <h3>{method.title}</h3>
                  <p>{method.description}</p>
                </div>
              </div>
              <span className="maleq-option-arrow" aria-hidden="true">↗</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

// 3. Menu discovery
function MenuDiscovery({ content = landingDefaults }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState('__all');
  const { setCurrentStep, addToCart } = useContext(OrderContext);
  const navigate = useNavigate();

  const fetchItems = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE}/api/orders/menu`);
      setItems(res.data.items || []);
      setError(false);
    } catch {
      setItems([]);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const categories = [
    { value: '__all', label: 'All dishes' },
    ...[...new Set(items.map(item => item.category).filter(Boolean))].map(value => ({ value, label: value }))
  ];

  const visible = (filter === '__all' ? items : items.filter(item => item.category === filter)).slice(0, 6);

  const handleQuickAdd = (e, item) => {
    e.stopPropagation();
    addToCart(item);
  };

  return (
    <section id="discover-menu" className="py-20 px-4 sm:px-6 lg:px-8 bg-white border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto">

        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
              <span className="text-xs font-black uppercase tracking-[0.25em] text-[#de4f02]">
              From the kitchen
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-black tracking-tight text-slate-900 mt-1">
              Hidangan dari Dapur Maleq
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/customer/order"
              onClick={() => setCurrentStep('type')}
              className="btn-base btn-primary text-xs py-2.5 px-5 rounded-2xl font-bold shadow-md"
            >
              <span>View Full Menu & Combos</span>
              <span>→</span>
            </Link>
          </div>
        </div>

        {/* Category Tabs (Texas Chicken Chunky Pills) */}
        {categories.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 no-scrollbar" role="group" aria-label="Filter menu highlights by category">
            {categories.map((category) => (
              <button
                key={category.value}
                onClick={() => setFilter(category.value)}
                className={`btn-base text-xs px-4 py-2.5 rounded-full font-bold whitespace-nowrap transition-colors duration-200 ${
                  filter === category.value
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
                aria-pressed={filter === category.value}
              >
                {category.label}
              </button>
            ))}
          </div>
        )}

        {/* Loading Skeletons */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="card p-0 overflow-hidden border border-slate-200 rounded-3xl">
                <div className="h-52 skeleton-shimmer" />
                <div className="p-5 space-y-3">
                  <div className="h-5 w-3/4 skeleton-shimmer rounded" />
                  <div className="h-4 w-1/2 skeleton-shimmer rounded" />
                  <div className="flex justify-between items-center pt-2">
                    <div className="h-6 w-16 skeleton-shimmer rounded" />
                    <div className="h-8 w-24 skeleton-shimmer rounded-full" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Menu Grid - Texas Chicken / DineSync Card Design */}
        {!loading && !error && items.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-[#f8f5ec] px-6 py-12 text-center" role="status">
            <p className="font-display text-xl text-slate-800">The menu is being prepared.</p>
            <p className="mt-1 text-sm text-slate-500">Visit the full order page to see the latest dishes.</p>
            <Link to="/customer/order" onClick={() => setCurrentStep('type')} className="mt-4 inline-flex font-bold text-[#a84c3b] hover:underline">Open menu <span className="ml-2" aria-hidden="true">↗</span></Link>
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-[#d9b09b] bg-[#fffaf2] px-6 py-10 text-center" role="alert">
            <p className="font-display text-xl text-slate-800">We could not load the menu.</p>
            <p className="mt-1 text-sm text-slate-500">Try again, or open the order page to browse.</p>
            <div className="mt-4 flex justify-center gap-4">
              <button type="button" onClick={fetchItems} className="font-bold text-[#a84c3b] hover:underline">Try again</button>
              <Link to="/customer/order" onClick={() => setCurrentStep('type')} className="font-bold text-[#a84c3b] hover:underline">Open menu <span aria-hidden="true">↗</span></Link>
            </div>
          </div>
        )}

        {!loading && !error && items.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {visible.map((item) => (
              <article
                key={item.id}
                className="card p-0 overflow-hidden bg-white border border-slate-200/90 rounded-[2rem] group flex flex-col justify-between hover:border-slate-300 transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-1.5 hover:shadow-xl shadow-xs"
              >
                <div>
                  <div className="relative h-56 bg-slate-100 overflow-hidden">
                    {item.image_url ? (
                      <img
                        src={getImageUrl(item.image_url)}
                        alt={item.name}
                        className="w-full h-full object-cover group-hover:scale-106 transition-transform duration-500 ease-out"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-orange-50/60 text-[#de4f02] font-display text-4xl">
                        🍗
                      </div>
                    )}
                    <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-white/95 backdrop-blur-md text-[10px] font-black uppercase tracking-wider text-slate-900 shadow-sm">
                      {item.category || 'Special'}
                    </span>
                  </div>

                  <div className="p-6">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-xl font-bold text-slate-900 group-hover:text-[#de4f02] transition-colors leading-snug">
                        {item.name}
                      </h3>
                      <span className="text-lg font-black text-[#de4f02] tabular-num whitespace-nowrap">
                        RM {Number(item.price).toFixed(2)}
                      </span>
                    </div>
                    {item.description && (
                      <p className="mt-2 text-xs text-slate-500 line-clamp-2 leading-relaxed font-medium">
                        {item.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="p-6 pt-0">
                  <div className="flex items-center gap-2 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      onClick={(e) => handleQuickAdd(e, item)}
                      className="btn-base btn-primary text-xs py-2.5 px-4 rounded-xl font-bold flex-1 shadow-sm"
                    >
                      + Add to Tray
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentStep('type');
                        navigate('/customer/order');
                      }}
                      className="btn-base btn-secondary text-xs py-2.5 px-3 rounded-xl font-bold"
                      aria-label={`Customize ${item.name}`}
                    >
                      Customize
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

      </div>
    </section>
  );
}

// 4. Company story / heritage
function CompanyStory({ story, onEdit, content = landingDefaults }) {
  const storyPanelRef = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(() => (
    typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  ));
  const [storyVisible, setStoryVisible] = useState(() => (
    typeof window === 'undefined' ||
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
    typeof window.IntersectionObserver !== 'function'
  ));

  useEffect(() => {
    const panel = storyPanelRef.current;
    if (!panel) return undefined;

    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let observer;
    const reveal = () => setStoryVisible(true);
    const handleMotionChange = (event) => {
      setReducedMotion(event.matches);
      if (event.matches) {
        reveal();
        observer?.disconnect();
      }
    };

    motionQuery?.addEventListener?.('change', handleMotionChange);
    if (motionQuery?.matches || typeof window.IntersectionObserver !== 'function') {
      reveal();
    } else {
      observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          reveal();
          observer.disconnect();
        }
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
      observer.observe(panel);
    }

    return () => {
      motionQuery?.removeEventListener?.('change', handleMotionChange);
      observer?.disconnect();
    };
  }, []);

  const revealStyle = {
    opacity: storyVisible ? 1 : 0,
    transform: storyVisible ? 'translateY(0)' : 'translateY(16px)',
    transition: reducedMotion ? 'none' : 'opacity 560ms cubic-bezier(.2,.7,.2,1), transform 560ms cubic-bezier(.2,.7,.2,1)'
  };

  return (
    <section ref={storyPanelRef} style={revealStyle} className="home-story-panel relative py-20 px-4 sm:px-6 lg:px-8 text-white overflow-hidden">
      <div className="home-story-batik" aria-hidden="true" />
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">

        <div className="lg:col-span-6 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-bold uppercase tracking-widest text-amber-300">
            {content.storyEyebrow || 'Cerita dapur Maleq'}
          </div>
          <h2 className="font-display text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            {story?.title || 'A story of place, people, and food.'}
          </h2>
          <div className="w-16 h-1 bg-[#de4f02] rounded-full" />
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed whitespace-pre-line font-medium">
            {story?.description || 'Explore the places, dishes, and inspirations behind Maleq Cuisine.'}
          </p>

          <div className="pt-2 flex items-center gap-3">
            <Link
              to="/customer/story"
              className="btn-base btn-primary text-xs sm:text-sm px-6 py-3 rounded-2xl shadow"
            >
              {content.storyButton || 'Explore our story'}
            </Link>
            {onEdit && (
              <button
                onClick={onEdit}
                className="btn-base text-xs px-4 py-2.5 rounded-2xl bg-white/10 text-white hover:bg-white/20"
              >
                ✏️ Edit Story
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="home-story-image relative rounded-3xl overflow-hidden shadow-2xl border-4 border-white/10 aspect-[4/3] bg-slate-800">
            {story?.image_url ? (
              <img
                src={getImageUrl(story.image_url)}
                alt={story.title || 'Our Kitchen'}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-slate-900/60">
                <MalaysianCoastArt className="home-story-coast-art" />
                <p className="relative z-10 font-display text-xl text-white font-bold">Cerita Dapur Maleq</p>
                <p className="relative z-10 text-xs text-slate-200 mt-1">Pesisir · Kampung · Dapur</p>
              </div>
            )}
          </div>
        </div>

      </div>
    </section>
  );
}

// 5. Main dashboard sections export
export default function DashboardSections({
  editable = false,
  onEditSlideshow,
  onEditStory
}) {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboardConfig = async () => {
      try {
        const res = await axios.get(`${API_BASE}/api/dashboard/config`);
        setConfig(res.data);
      } catch (err) {
        console.error('Failed to load dashboard config:', err);
      } finally {
        setLoading(false);
      }
    };
    loadDashboardConfig();
  }, []);

  const saveSlideshowMode = async (mode) => {
    if (!editable) return;
    const token = localStorage.getItem('accessToken') || localStorage.getItem('token');
    if (!token) return;

    try {
      await axios.put(
        `${API_BASE}/api/dashboard/slideshow-mode`,
        { mode },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setConfig((prev) => (prev ? { ...prev, slideshowMode: mode } : prev));
    } catch (err) {
      console.error('Failed to save slideshow mode:', err);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Loading Maleq Kitchen...</p>
      </div>
    );
  }

  const content = { ...landingDefaults, ...(config?.landing || {}) };

  return (
    <div className="w-full flex flex-col">
      {/* 1. Promotional photo slideshow */}
      <Slideshow
        key={config?.slideshowMode || 'fill'}
        images={config?.slideshow || []}
        content={content}
        editable={editable}
        initialMode={config?.slideshowMode || 'fill'}
        onModeChange={saveSlideshowMode}
      />

      {/* 2. Dining fulfillment selector */}
      {content.showOrderSection && <OrderMethodSelector content={content} />}

      {/* 3. Menu discovery section */}
      {content.showMenuSection && <MenuDiscovery content={content} />}

      {/* 4. Company story section */}
      {content.showStorySection && (
        <CompanyStory
          content={content}
          story={config?.story}
          onEdit={editable ? onEditStory : null}
        />
      )}

      {/* 5. Footer */}
      {!editable && (
        <footer className="bg-[#121c17] text-white py-14 px-4 sm:px-6 lg:px-8 border-t border-white/10">
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-5 space-y-3">
              <span className="font-display font-black text-3xl tracking-tight text-white">
                Maleq<span className="text-[#de4f02]">.</span>
              </span>
              <p className="text-slate-400 text-xs sm:text-sm leading-relaxed max-w-sm font-medium">
                {resolveHeroCopy(content.footerTagline, 'A taste of Malaysia, close to home.')}
              </p>
            </div>

            <div className="md:col-span-4 space-y-2">
              <p className="text-xs font-black uppercase tracking-widest text-[#de4f02]">Explore</p>
              <nav className="flex flex-col space-y-1.5 text-xs font-bold text-slate-300">
                <Link to="/customer/order" className="hover:text-amber-400 transition-colors">Order menu</Link>
                <Link to="/track-order" className="hover:text-amber-400 transition-colors">Track an order</Link>
                <Link to="/customer/story" className="hover:text-amber-400 transition-colors">Our story</Link>
                <Link to="/login" className="hover:text-amber-400 transition-colors">Sign in</Link>
              </nav>
            </div>
          </div>

          <div className="max-w-7xl mx-auto mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500 gap-3">
            <p>© {new Date().getFullYear()} Maleq Cuisine. All rights reserved.</p>
          </div>
        </footer>
      )}
    </div>
  );
}
