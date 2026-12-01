import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Header from '../components/Header';
import MalaysianCoastArt from '../components/MalaysianCoastArt';
import { OrderContext } from '../context/orderContextValue';
import { landingDefaults } from '../config/landingDefaults';
import food1 from '../assets/food1.jpg';
import food2 from '../assets/food2.jpeg';
import food3 from '../assets/food3.jpeg';
import food4 from '../assets/food4.jpeg';
import food5 from '../assets/food5.jpeg';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http') || path.startsWith('data:') || path.startsWith('blob:')) return path;
  if (path.startsWith('/uploads/')) return `${API_BASE}${path}`;
  return path;
};

const CHAPTER_PHOTOS = [food1, food5, food3, food2, food4];

const DEFAULT_CHAPTERS = [
  {
    id: 'heritage-1',
    title: 'Started at a single family stove',
    description:
      'Before Maleq Cuisine ever had a storefront, it lived in early-morning spice prep—pounding shallots, lemongrass, and dried chilies until the kitchen smelled like home.\nWe kept that same unhurried standard when we opened our doors to students and families.',
    pairedDish: { id: 1, name: 'Nasi Ayam Penyet Sambal Gesek', price: 13.9, category: 'Signature & Rice' },
    image_url: food1
  },
  {
    id: 'heritage-2',
    title: 'Three hours for one pot of sambal',
    description:
      'Real sambal cannot be rushed on high heat. Every batch simmers low so the natural sweetness of caramelized onions balances the warmth of bird’s eye chili.\nGuests can ask for mild, medium, or extra sambal—cooked fresh to their table.',
    pairedDish: { id: 5, name: 'Nasi Lemak Pandan Sambal Sotong', price: 15.9, category: 'Signature & Rice' },
    image_url: food5
  },
  {
    id: 'heritage-3',
    title: 'Built for campus lunches and family dinners',
    description:
      'Whether it is a quick lunch between lectures or a Sunday meal with parents and young kids, portions stay generous, prices stay honest, and every plate arrives piping hot.',
    pairedDish: { id: 3, name: 'Mee Goreng Mamak Special', price: 9.9, category: 'Noodles & Soups' },
    image_url: food3
  }
];

const HERITAGE_INGREDIENTS = [
  {
    id: 'serai',
    name: 'Serai & Kunyit Hidup',
    origin: 'Fresh Market Aromatic Base',
    role: 'Bruised lemongrass stalks and fresh turmeric root infuse our spiced fried chicken marinade and herbal soups with bright citrus warmth.',
    pair: 'Featured in Ayam Berempah & Sup Daging'
  },
  {
    id: 'cili',
    name: 'Cili Kering & Belacan',
    origin: 'Stone-Ground Chili Paste',
    role: 'Slow-simmered for three hours with shallots and toasted shrimp paste until deep crimson—rich umami without harsh heat.',
    pair: 'Featured in Sambal Gesek & Sambal Sotong'
  },
  {
    id: 'pandan',
    name: 'Santan Segar & Pandan',
    origin: 'Fragrant Coconut Infusion',
    role: 'Pressed coconut milk and knotted pandan leaves steamed gently into every batch of rice and brewed into our pulled milk tea.',
    pair: 'Featured in Nasi Lemak Pandan & Teh Tarik Kaw'
  }
];

const KITCHEN_HOURS_TIMELINE = [
  {
    time: '06:00',
    stage: 'Market Arrival',
    headline: 'Herbs, poultry, and coastal seafood checked by hand',
    detail: 'Fresh pandan, calamansi, and kampung chicken arrive before dawn. Spices are weighed and sorted for the morning grind.',
    statLabel: 'Prep Lead',
    statValue: '5 hrs before lunch',
    photo: food2
  },
  {
    time: '08:30',
    stage: 'Spice Simmer',
    headline: 'Copper pots steady on low flame',
    detail: 'Rempah paste is fried gently in batches until oil separates naturally—locking in deep roasted fragrance.',
    statLabel: 'Simmer Cycle',
    statValue: '180 minutes',
    photo: food5
  },
  {
    time: '11:30',
    stage: 'Campus Lunch',
    headline: 'First wok flames and dispatch trays',
    detail: 'Morning campus delivery slots pack out while dine-in tables fill with students and faculty staff.',
    statLabel: 'Service Pace',
    statValue: 'Cooked to order',
    photo: food1
  },
  {
    time: '18:30',
    stage: 'Family Table',
    headline: 'Shared platters and mild kids’ favourites',
    detail: 'Families gather for shared feast bundles, warm herbal soup, and freshly pulled Teh Tarik until 10:00 PM.',
    statLabel: 'Closing Hour',
    statValue: '10:00 PM daily',
    photo: food4
  }
];

export function StoryExperience({
  landing = landingDefaults,
  chaptersInput = null,
  editable = false,
  onSelectChapter
}) {
  const { addToCart, setCurrentStep } = useContext(OrderContext);
  const navigate = useNavigate();

  const [activeIngredientIdx, setActiveIngredientIdx] = useState(0);
  const [activeTimelineIdx, setActiveTimelineIdx] = useState(1);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [scrollRatio, setScrollRatio] = useState(0);
  const [toast, setToast] = useState('');

  const chapterRefs = useRef([]);

  const chapters =
    Array.isArray(chaptersInput) && chaptersInput.length > 0
      ? chaptersInput.map((ch, idx) => ({
          ...ch,
          pairedDish: DEFAULT_CHAPTERS[idx % DEFAULT_CHAPTERS.length].pairedDish
        }))
      : DEFAULT_CHAPTERS;

  useEffect(() => {
    if (editable) return;
    const supportsScrollTimeline =
      typeof CSS !== 'undefined' && CSS.supports('animation-timeline: scroll()');
    if (supportsScrollTimeline) return;

    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      if (max > 0) setScrollRatio(Math.min(1, Math.max(0, window.scrollY / max)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [editable]);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || chapters.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute('data-chapter-idx'));
            if (!Number.isNaN(idx)) setActiveChapterIdx(idx);
          }
        });
      },
      { rootMargin: '-35% 0px -45% 0px', threshold: 0.05 }
    );

    chapterRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [chapters.length]);

  const handleTasteDish = (dish) => {
    if (editable) return;
    addToCart(dish);
    setToast(`Added ${dish.name} to your order`);
    setTimeout(() => setToast(''), 2400);
  };

  const scrollToChapter = (idx) => {
    setActiveChapterIdx(idx);
    chapterRefs.current[idx]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const ingredient = HERITAGE_INGREDIENTS[activeIngredientIdx];
  const timelineStage = KITCHEN_HOURS_TIMELINE[activeTimelineIdx];

  return (
    <div className="w-full relative">
      {/* Top Scroll Reading Progress Bar */}
      {!editable && (
        <div
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 h-[3px] bg-[var(--accent)] z-50 story-scroll-bar"
          style={
            typeof CSS !== 'undefined' && CSS.supports('animation-timeline: scroll()')
              ? undefined
              : { transform: `scaleX(${scrollRatio})` }
          }
        />
      )}

      {/* Toast Feedback */}
      <div className={`toast ${toast ? 'show' : ''}`} role="status">
        {toast}
      </div>

      {/* 1. ATMOSPHERIC HERO */}
      <section className="hero relative">
        <div className="z-10">
          <h1>{landing.storyHeroTitle || 'A table for everyone.'}</h1>
          <p>
            {landing.storyHeroDescription ||
              'From village kitchens to campus halls, Maleq Cuisine brings the warmth of authentic Malaysian dishes and shared meals to everyday tables.'}
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              href="#story-chapters"
              onClick={(e) => {
                if (editable) e.preventDefault();
              }}
              className="btn accent lg"
            >
              Explore chapters ↓
            </a>
            <Link
              to="/customer/order"
              onClick={(e) => {
                if (editable) e.preventDefault();
              }}
              className="btn ghost-w lg"
            >
              Browse menu
            </Link>
          </div>
        </div>

        {/* Interactive Quote & Spice Craft Card */}
        <div className="bg-white text-[var(--text)] rounded-2xl border border-white/20 p-6 sm:p-7 shadow-2xl space-y-5 z-10">
          <div className="rounded-xl overflow-hidden h-44 bg-[#14110F] relative">
            <MalaysianCoastArt className="w-full h-full object-cover" />
          </div>

          <blockquote className="quote" style={{ fontSize: '20px' }}>
            “{landing.storyQuote || 'Generous portions, fair prices, and food prepared with patience and heritage recipes.'}”
          </blockquote>
          <p className="muted text-xs font-medium">
            {landing.storyQuoteAuthor || 'Maleq Cuisine Kitchen Philosophy'}
          </p>

          {/* Interactive Spice Notes */}
          <div className="pt-4 border-t border-[var(--rule)] space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {HERITAGE_INGREDIENTS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIngredientIdx(idx)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    activeIngredientIdx === idx
                      ? 'bg-[var(--accent)] text-white'
                      : 'bg-[var(--ground)] text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {item.name}
                </button>
              ))}
            </div>
            <div key={ingredient.id} className="p-3 rounded-xl bg-[var(--ground)] text-xs space-y-1 animate-fade-in-up">
              <div className="font-semibold text-[var(--ink)]">{ingredient.origin}</div>
              <p className="text-[var(--muted)] leading-relaxed">{ingredient.role}</p>
              <div className="text-[var(--accent)] font-medium pt-0.5">{ingredient.pair}</div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. STICKY CHAPTER NAVIGATION BAR */}
      <div
        id="story-chapters"
        className="sticky top-[62px] z-20 bg-white/95 backdrop-blur border-b border-[var(--rule)] px-[5vw] py-3"
      >
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4 overflow-x-auto">
          <span className="text-xs font-semibold text-[var(--ink)] whitespace-nowrap">Story Chapters</span>
          <div className="flex items-center gap-2">
            {chapters.map((ch, idx) => {
              const active = activeChapterIdx === idx;
              return (
                <button
                  key={ch.id || idx}
                  type="button"
                  onClick={() => scrollToChapter(idx)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                    active
                      ? 'bg-[var(--accent)] text-white shadow-xs'
                      : 'bg-[var(--ground)] text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {String(idx + 1).padStart(2, '0')} · {ch.title}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. SCROLLYTELLING CHAPTERS */}
      <div className="max-w-6xl mx-auto py-14 px-4 sm:px-6 space-y-14">
        {chapters.map((s, idx) => {
          const image = getImageUrl(s.image_url) || CHAPTER_PHOTOS[idx % CHAPTER_PHOTOS.length];
          const isReversed = idx % 2 === 1;

          return (
            <section
              key={s.id || idx}
              data-chapter-idx={idx}
              ref={(el) => {
                chapterRefs.current[idx] = el;
              }}
              onClick={editable ? () => onSelectChapter?.(s, idx) : undefined}
              className={`scroll-reveal card overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch transition-shadow hover:shadow-md ${
                editable ? 'cursor-pointer hover:outline hover:outline-2 hover:outline-[var(--accent)]' : ''
              }`}
            >
              {/* Photo Column */}
              <div className={`lg:col-span-6 relative min-h-[280px] sm:min-h-[340px] bg-[#14110F] group ${isReversed ? 'lg:order-2' : ''}`}>
                <img
                  src={image}
                  alt={s.title}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.src = CHAPTER_PHOTOS[idx % CHAPTER_PHOTOS.length];
                  }}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute bottom-4 left-4 px-3 py-1 rounded-full bg-[#14110F]/80 text-white text-xs font-semibold tabular-nums">
                  {String(idx + 1).padStart(2, '0')} / {String(chapters.length).padStart(2, '0')}
                </div>
              </div>

              {/* Copy & Interactive Taste Card */}
              <div className={`lg:col-span-6 p-7 sm:p-10 flex flex-col justify-between gap-6 bg-white ${isReversed ? 'lg:order-1' : ''}`}>
                <div>
                  <h2
                    style={{
                      fontFamily: 'var(--serif)',
                      fontSize: 'clamp(26px, 2.8vw, 34px)',
                      fontWeight: 500,
                      lineHeight: 1.15
                    }}
                    className="text-[var(--ink)] mb-4"
                  >
                    {s.title}
                  </h2>
                  <div className="text-[15px] text-[var(--text)] leading-relaxed space-y-3">
                    {String(s.description || '')
                      .split('\n')
                      .filter(Boolean)
                      .map((p, i) => (
                        <p key={i}>{p}</p>
                      ))}
                  </div>
                </div>

                {/* Interactive Paired Dish Bar */}
                {s.pairedDish && (
                  <div className="p-4 rounded-xl bg-[var(--ground)] border border-[var(--rule)] flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-[var(--accent)]">Taste this chapter</div>
                      <div className="text-sm font-semibold text-[var(--ink)] truncate">{s.pairedDish.name}</div>
                      <div className="text-xs text-[var(--muted)] tabular-nums">
                        RM {Number(s.pairedDish.price).toFixed(2)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleTasteDish(s.pairedDish);
                        }}
                        className="btn outline sm"
                      >
                        + Add
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (editable) return;
                          setCurrentStep('order');
                          navigate('/customer/order');
                        }}
                        className="btn accent sm"
                      >
                        Order
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* 4. INTERACTIVE KITCHEN DAY TIMELINE */}
      <section className="sec w">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2>A day inside Maleq’s kitchen</h2>
              <p className="lead" style={{ marginBottom: 0 }}>
                Select any hour to follow how fresh prep turns into dinner service.
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap" role="tablist" aria-label="Kitchen daily timeline">
              {KITCHEN_HOURS_TIMELINE.map((slot, idx) => {
                const active = activeTimelineIdx === idx;
                return (
                  <button
                    key={slot.time}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTimelineIdx(idx)}
                    className={`chip ${active ? 'on' : ''}`}
                  >
                    <span className="tabular-nums font-semibold mr-1.5">{slot.time}</span>
                    <span>{slot.stage}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            key={timelineStage.time}
            className="card overflow-hidden grid grid-cols-1 md:grid-cols-12 bg-white animate-fade-in-up"
          >
            <div className="md:col-span-5 h-64 md:h-auto bg-[#14110F]">
              <img
                src={timelineStage.photo}
                alt={timelineStage.headline}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="md:col-span-7 p-7 sm:p-10 flex flex-col justify-between gap-6">
              <div>
                <div className="text-xs font-semibold text-[var(--accent)] tabular-nums mb-2">
                  {timelineStage.time} · {timelineStage.stage}
                </div>
                <h3
                  style={{ fontFamily: 'var(--serif)', fontSize: '28px', fontWeight: 500 }}
                  className="text-[var(--ink)] mb-3"
                >
                  {timelineStage.headline}
                </h3>
                <p className="text-[15px] text-[var(--muted)] leading-relaxed">{timelineStage.detail}</p>
              </div>

              <div className="pt-4 border-t border-[var(--rule)] flex items-center justify-between">
                <div>
                  <div className="text-xs text-[var(--muted)]">{timelineStage.statLabel}</div>
                  <div className="text-base font-semibold text-[var(--ink)] tabular-nums">
                    {timelineStage.statValue}
                  </div>
                </div>
                <Link
                  to="/customer/order"
                  onClick={(e) => editable && e.preventDefault()}
                  className="btn accent"
                >
                  Order today’s batch →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. END-OF-STORY CONVERSION CTA */}
      <section className="max-w-4xl mx-auto py-16 px-4 text-center space-y-4">
        <h2 style={{ fontFamily: 'var(--serif)', fontSize: 'clamp(28px, 3vw, 40px)', fontWeight: 500 }}>
          Pull up a chair at our table
        </h2>
        <p className="muted text-base max-w-lg mx-auto">
          Order online for campus delivery, counter pickup, or dine-in at your table—cooked fresh when you place your ticket.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2 flex-wrap">
          <Link
            to="/customer/order"
            onClick={(e) => editable && e.preventDefault()}
            className="btn accent lg"
          >
            Explore full menu →
          </Link>
          <Link
            to="/customer/dashboard#reserve"
            onClick={(e) => editable && e.preventDefault()}
            className="btn outline lg"
          >
            Reserve a table
          </Link>
        </div>
      </section>
    </div>
  );
}

export default function CompanyStoryPage() {
  const [chapters, setChapters] = useState(null);
  const [landing, setLanding] = useState(landingDefaults);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const loadStory = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/dashboard/config`);
      const full = Array.isArray(res.data.fullStory)
        ? res.data.fullStory
        : [res.data.fullStory].filter(Boolean);
      setChapters(full);
      setLanding({ ...landingDefaults, ...(res.data.landing || {}) });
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
    <div className="min-h-screen bg-[var(--ground)] text-[var(--text)] flex flex-col">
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
                Showing our kitchen story archive—or retry syncing with the server.
              </p>
              <button type="button" onClick={loadStory} className="btn accent">
                Retry sync
              </button>
            </div>
          </div>
        ) : (
          <StoryExperience landing={landing} chaptersInput={chapters} />
        )}
      </main>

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
          <Link to="/customer/order">Menu</Link>
          <Link to="/customer/story">Our story</Link>
          <Link to="/track-order">Track order</Link>
          <Link to="/login">Sign in</Link>
        </div>
      </footer>
    </div>
  );
}
