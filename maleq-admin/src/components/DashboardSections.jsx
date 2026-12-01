import { useState, useEffect, useRef, useContext, useCallback } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import { OrderContext } from '../context/orderContextValue';
import { landingDefaults } from '../config/landingDefaults';
import MalaysianCoastArt from './MalaysianCoastArt';
import food1 from '../assets/food1.jpg';
import food2 from '../assets/food2.jpeg';
import food3 from '../assets/food3.jpeg';
import food4 from '../assets/food4.jpeg';
import food5 from '../assets/food5.jpeg';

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
  const normalized = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\p{P}/gu, ' ')
    .replace(/\s+/g, ' ');
  return normalized && !LEGACY_HERO_COPY.has(normalized) ? value : fallback;
};

const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http') || path.startsWith('data:') || path.startsWith('blob:')) return path;
  if (path.startsWith('/uploads/')) return `${API_BASE}${path}`;
  return path;
};

const FALLBACK_DISHES = [
  {
    id: 1,
    name: 'Nasi Lemak Ayam Berempah',
    category: 'Signature & Rice',
    price: 18.9,
    description: 'Crispy spiced chicken, slow-simmered sambal, toasted peanuts, and fragrant pandan coconut rice.',
    image_url: food1
  },
  {
    id: 2,
    name: 'Nasi Ayam Bakar Madu',
    category: 'Signature & Rice',
    price: 14.5,
    description: 'Char-grilled chicken thigh glazed with wild honey and lemongrass aromatics.',
    image_url: food2
  },
  {
    id: 3,
    name: 'Mee Goreng Mamak Special',
    category: 'Noodles & Soups',
    price: 9.9,
    description: 'Wok-charred yellow noodles tossed with house sambal, bean curd, and fresh calamansi.',
    image_url: food3
  },
  {
    id: 4,
    name: 'Kuey Teow Goreng Kerang',
    category: 'Noodles & Soups',
    price: 10.5,
    description: 'Flat rice noodles seared at high heat with garlic chives, bean sprouts, and dark soy.',
    image_url: food4
  },
  {
    id: 5,
    name: 'Nasi Lemak Sambal Sotong',
    category: 'Signature & Rice',
    price: 15.9,
    description: 'Tender squid braised in caramelized chili paste over warm steamed coconut rice.',
    image_url: food5
  },
  {
    id: 6,
    name: 'Teh Tarik Kaw Pandan',
    category: 'Drinks & Beverages',
    price: 4.5,
    description: 'Pulled Ceylon milk tea finished with fresh pandan leaf infusion.',
    image_url: food4
  }
];

const CRAFT_MOMENTS = [
  {
    id: 'market',
    time: '06:00',
    title: 'Morning Market Selection',
    detail: 'Fresh lemongrass, galangal, pandan leaves, and kampung chicken arrive before dawn for the day’s prep.',
    metric: '100% Fresh Daily',
    photo: food1
  },
  {
    id: 'sambal',
    time: '08:30',
    title: 'Slow-Simmered Sambal',
    detail: 'Dried chilies, shallots, and belacan are stone-ground and simmered gently for three hours until deep amber.',
    metric: '3-Hour Simmer',
    photo: food5
  },
  {
    id: 'wok',
    time: '11:30',
    title: 'Cooked to Order',
    detail: 'Every plate hits the wok or grill only when you order—crispy edges, warm rice, and adjustable spice.',
    metric: 'Custom Spice Level',
    photo: food3
  }
];

// Procedural SVG Top-Down Plate Illustrations
function PlateArt({ kind = 'rice', id = 1, className = 'w-full h-full' }) {
  const rnd = (seed) => {
    let a = (seed * 9301 + 49297) % 233280;
    return () => {
      a = (a * 9301 + 49297) % 233280;
      return a / 233280;
    };
  };

  const r = rnd(id * 17 + 7);
  const R = (min, max) => min + (max - min) * r();
  const elements = [];

  const addDots = (colors, count, radius, size) => {
    for (let i = 0; i < count; i++) {
      const angle = r() * 6.283;
      const dist = Math.sqrt(r()) * radius;
      const x = 60 + Math.cos(angle) * dist;
      const y = 60 + Math.sin(angle) * dist;
      const rx = size * R(0.7, 1.3);
      const ry = size * R(0.5, 1.0);
      elements.push(
        <ellipse
          key={`dot-${elements.length}`}
          cx={x.toFixed(1)}
          cy={y.toFixed(1)}
          rx={rx.toFixed(1)}
          ry={ry.toFixed(1)}
          fill={colors[i % colors.length]}
          transform={`rotate(${R(0, 180).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})`}
        />
      );
    }
  };

  const addWaves = (count, colors) => {
    for (let i = 0; i < count; i++) {
      const x = R(28, 62);
      const y = R(32, 88);
      const s = r() > 0.5 ? 1 : -1;
      elements.push(
        <path
          key={`wave-${elements.length}`}
          d={`M${x.toFixed(1)} ${y.toFixed(1)}q${9 * s} -12 ${18 * s} 0t${18 * s} 0`}
          fill="none"
          stroke={colors[i % colors.length]}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      );
    }
  };

  if (kind === 'noodle' || kind === 'kids') {
    addWaves(kind === 'kids' ? 14 : 22, ['#D9A441', '#E8BD62', '#C98B2B']);
    addDots(['#5E8C3A', '#C8321E'], 7, 26, 2);
    if (kind === 'kids') {
      elements.push(
        <rect
          key="kids-sausage"
          x="62"
          y="72"
          width="34"
          height="10"
          rx="5"
          fill="#A4432A"
          transform="rotate(-20 79 77)"
        />
      );
    }
  } else if (kind === 'wonton') {
    for (let i = 0; i < 6; i++) {
      const a = i * 60 + R(-8, 8);
      const x = 60 + Math.cos(a / 57.3) * (i ? 24 : 0);
      const y = 60 + Math.sin(a / 57.3) * (i ? 24 : 0);
      elements.push(
        <g key={`wonton-${i}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(0)})`}>
          <path d="M-13 0q13 -20 26 0q-13 7 -26 0z" fill="#E2A64A" />
          <path d="M-13 0q13 7 26 0" stroke="#B97A22" fill="none" strokeWidth="1.2" />
        </g>
      );
    }
  } else if (kind === 'soup') {
    elements.push(
      <circle key="soup-base" cx="60" cy="60" r="38" fill="#fff" stroke="#E3DDD3" />,
      <circle key="soup-liquid" cx="60" cy="60" r="32" fill="#C9541E" />,
      <circle key="soup-highlight" cx="56" cy="56" r="24" fill="#E07A36" opacity="0.55" />
    );
    addDots(['#5E8C3A'], 12, 22, 2.4);
    addDots(['#F3E6C4'], 4, 18, 4);
  } else if (kind === 'tea') {
    elements.push(
      <circle key="tea-base" cx="60" cy="60" r="36" fill="#F0C75A" />,
      <circle key="tea-liquid" cx="60" cy="60" r="31" fill="#F7DC86" opacity="0.75" />
    );
    for (let i = 0; i < 4; i++) {
      elements.push(
        <rect
          key={`ice-${i}`}
          x={R(40, 70).toFixed(0)}
          y={R(40, 70).toFixed(0)}
          width="14"
          height="14"
          rx="3"
          fill="#fff"
          opacity="0.5"
          transform={`rotate(${R(0, 60).toFixed(0)} 60 60)`}
        />
      );
    }
    elements.push(
      <circle key="lemon" cx="72" cy="50" r="11" fill="#F8E88A" stroke="#E7CE45" />,
      <path key="lemon-cross" d="M72 40v20M62 50h20" stroke="#E7CE45" />,
      <path key="straw" d="M44 38L80 84" stroke="#C24100" strokeWidth="3" strokeLinecap="round" />
    );
  } else {
    addDots(['#F1DDA7', '#E9C77A', '#F8EDCB'], 80, 28, 3.2);
    addDots(['#5E8C3A', '#E0705A', '#A63700'], 12, 26, 2.2);
    elements.push(
      <ellipse key="cucumber-1" cx="42" cy="48" rx="8" ry="5" fill="#4B7B34" transform="rotate(35 42 48)" />,
      <ellipse key="cucumber-2" cx="48" cy="40" rx="7" ry="4" fill="#679F48" transform="rotate(20 48 40)" />,
      <ellipse key="sambal" cx="75" cy="70" rx="14" ry="10" fill="#992B00" />
    );
  }

  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`pl-${kind}-${id}`} cx="38%" cy="32%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#E4DED5" />
        </radialGradient>
        <filter id={`sh-${kind}-${id}`} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#000" floodOpacity="0.18" />
        </filter>
      </defs>
      <circle cx="60" cy="60" r="54" fill={`url(#pl-${kind}-${id})`} filter={`url(#sh-${kind}-${id})`} />
      <circle cx="60" cy="60" r="43" fill="none" stroke="#E3DDD3" strokeWidth="1" />
      {elements}
    </svg>
  );
}

// Progressive-enhancement Scroll Reveal Wrapper (keeps content visible when unsupported or reduced motion)
function RevealSection({ children, className = '' }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const supportsCssScroll =
      typeof CSS !== 'undefined' &&
      CSS.supports('(animation-timeline: view()) and (animation-range: entry)');
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (supportsCssScroll || prefersReduced || !ref.current || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const rect = ref.current.getBoundingClientRect();
    if (rect.top > window.innerHeight * 0.95) {
      setVisible(false);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
          }
        });
      },
      { threshold: 0.12 }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`scroll-reveal reveal-observe ${visible ? 'is-visible' : 'is-pending'} ${className}`}
    >
      {children}
    </div>
  );
}

// 1. Editorial Hero with Interactive 3-Plate Stage Spotlight
function EditorialHero({ content, editable, onSelectSection, onQuickAdd }) {
  const heroRef = useRef(null);
  const [platesTransform, setPlatesTransform] = useState({ pa: '', pb: '', pc: '' });
  const [activePlateIndex, setActivePlateIndex] = useState(1);

  const title = resolveHeroCopy(content.heroTitle, 'A table for the whole family.');
  const description = resolveHeroCopy(
    content.heroDescription,
    "Fresh dishes cooked to order, slow-cooked sambals, and a kids' menu they will actually eat. Open every day until 10pm."
  );

  const spotlightPlates = [
    {
      id: 997,
      kind: 'noodle',
      cls: 'a',
      name: 'Mee Goreng Mamak Special',
      price: '9.90',
      note: 'Wok-charred · Mild to Spicy',
      tag: 'Wok Favourite'
    },
    {
      id: 999,
      kind: 'rice',
      cls: 'b',
      name: content.heroDishName || 'Nasi Lemak Ayam Berempah',
      price: content.heroDishPrice || '18.90',
      note: content.heroDishDesc || 'Crispy spiced chicken & slow-simmered sambal',
      tag: 'Most ordered tonight'
    },
    {
      id: 998,
      kind: 'wonton',
      cls: 'c',
      name: 'Keropok & Crispy Wontons',
      price: '7.50',
      note: 'Golden crunch · House chili dip',
      tag: 'Table Starter'
    }
  ];

  const activeDish = spotlightPlates[activePlateIndex] || spotlightPlates[1];

  const handleMouseMove = (e) => {
    if (
      !heroRef.current ||
      (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    ) {
      return;
    }
    const rect = heroRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;

    setPlatesTransform({
      pa: `translate(${(-x * 14).toFixed(1)}px, ${(-y * 14).toFixed(1)}px)`,
      pb: `translate(${(-x * 26).toFixed(1)}px, ${(-y * 26).toFixed(1)}px)`,
      pc: `translate(${(-x * 36).toFixed(1)}px, ${(-y * 36).toFixed(1)}px)`
    });
  };

  return (
    <header
      ref={heroRef}
      onMouseMove={handleMouseMove}
      className={`hero relative ${editable ? 'cursor-pointer hover:outline hover:outline-2 hover:outline-[var(--accent)]' : ''}`}
      id="hero"
      onClick={editable ? () => onSelectSection?.('hero') : undefined}
      aria-label="Welcome section"
    >
      <div className="z-10">
        <h1 id="hTitle">{title}</h1>
        <p id="hSub">{description}</p>
        <div className="flex flex-wrap items-center gap-3">
          <a className="btn accent lg" href="#reserve" onClick={(e) => editable && e.preventDefault()}>
            {content.heroOrderButton || 'Reserve a table'}
          </a>
          <a className="btn ghost-w lg" href="#discover-menu" onClick={(e) => editable && e.preventDefault()}>
            {content.heroMenuButton || 'View menu'}
          </a>
          <Link
            to="/customer/story"
            className="text-sm font-medium text-[#E8DFD4] hover:text-white underline underline-offset-4 px-2 transition-colors"
            onClick={(e) => editable && e.preventDefault()}
          >
            Read our story →
          </Link>
        </div>

        {/* Interactive Plate Selector Pills */}
        <div className="mt-8 pt-6 border-t border-white/10 flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#9E958B] mr-1">Tap a plate:</span>
          {spotlightPlates.map((pl, idx) => (
            <button
              key={pl.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActivePlateIndex(idx);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                activePlateIndex === idx
                  ? 'bg-[var(--accent)] text-white shadow-sm'
                  : 'bg-white/10 text-[#E6DFD5] hover:bg-white/20'
              }`}
            >
              {pl.name}
            </button>
          ))}
        </div>
      </div>

      <div className="stage">
        {spotlightPlates.map((pl, idx) => {
          const tKey = pl.cls === 'a' ? 'pa' : pl.cls === 'b' ? 'pb' : 'pc';
          const isActive = activePlateIndex === idx;
          return (
            <button
              key={pl.id}
              type="button"
              aria-label={`Spotlight ${pl.name}`}
              onClick={(e) => {
                e.stopPropagation();
                setActivePlateIndex(idx);
              }}
              className={`pl ${pl.cls} ${isActive ? 'is-active' : ''}`}
              style={{
                transform: `${platesTransform[tKey] || ''} ${isActive ? 'scale(1.06)' : 'scale(0.96)'}`,
                background: 'transparent',
                border: 0,
                padding: 0
              }}
            >
              <PlateArt kind={pl.kind} id={idx + 2} />
            </button>
          );
        })}

        {/* Floating Quick Add Card synced to Selected Plate */}
        <div className="float" key={activeDish.id}>
          <div style={{ width: '52px', height: '52px' }} className="shrink-0">
            <PlateArt kind={activeDish.kind} id={activePlateIndex + 10} />
          </div>
          <div className="min-w-0 flex-1">
            <span className="block text-[11px] font-medium text-[var(--accent)]">{activeDish.tag}</span>
            <b className="text-[14px] text-[var(--ink)] block truncate">{activeDish.name}</b>
            <span className="text-[12px] text-[var(--muted)] block truncate">{activeDish.note}</span>
            <span className="text-[13px] font-semibold text-[var(--ink)] tabular-nums mt-0.5 block">
              RM {Number(activeDish.price).toFixed(2)}
            </span>
          </div>
          <button
            type="button"
            className="btn accent sm shrink-0"
            onClick={(e) => {
              e.stopPropagation();
              onQuickAdd?.({
                id: activeDish.id,
                name: activeDish.name,
                price: parseFloat(activeDish.price) || 18.9,
                category: 'Signature'
              });
            }}
          >
            + Add
          </button>
        </div>
      </div>
    </header>
  );
}

// 2. Operational Confidence Strip
function ConfidenceStrip({ content, editable, onSelectSection }) {
  const pillars = [
    {
      title: content.stripItem1Title || 'Open today',
      sub: content.stripItem1Sub || 'Lunch & dinner service until 10:00pm',
      icon: (
        <svg className="w-5 h-5 text-[var(--accent)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      )
    },
    {
      title: content.stripItem2Title || 'Made for families',
      sub: content.stripItem2Sub || 'Kids’ menu, high chairs, space for strollers',
      icon: (
        <svg className="w-5 h-5 text-[var(--accent)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      )
    },
    {
      title: content.stripItem3Title || 'Authentic & Halal',
      sub: content.stripItem3Sub || 'House-ground spices, ingredient care on request',
      icon: (
        <svg className="w-5 h-5 text-[var(--accent)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      )
    }
  ];

  return (
    <div
      className={`strip ${editable ? 'cursor-pointer hover:outline hover:outline-2 hover:outline-[var(--accent)]' : ''}`}
      onClick={editable ? () => onSelectSection?.('strip') : undefined}
    >
      {pillars.map((p, idx) => (
        <div key={idx} className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-[var(--accent-soft)] flex items-center justify-center shrink-0 mt-0.5">
            {p.icon}
          </div>
          <div>
            <b>{p.title}</b>
            <span className="muted text-sm">{p.sub}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

// 3. Interactive Brand Story & Kitchen Craft Showcase (Connects config.story directly to landing page!)
function HomeStoryShowcase({ content, story, editable, onSelectSection }) {
  const [activeMomentIdx, setActiveMomentIdx] = useState(1);
  const currentMoment = CRAFT_MOMENTS[activeMomentIdx];
  const storyTitle = story?.title || 'Cerita Dapur Maleq';
  const storyDesc =
    story?.description ||
    'Every dish begins before sunrise with fresh kampung herbs, stone-ground chilies, and recipes passed across three kitchen generations.';
  const storyImage = story?.image_url ? getImageUrl(story.image_url) : '';

  return (
    <section
      id="home-story"
      className={`sec ${editable ? 'cursor-pointer hover:outline hover:outline-2 hover:outline-[var(--accent)]' : ''}`}
      onClick={editable ? () => onSelectSection?.('story') : undefined}
    >
      <RevealSection className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Story Editorial Card */}
          <div className="lg:col-span-6 card overflow-hidden flex flex-col justify-between bg-white">
            <div className="relative h-64 sm:h-72 overflow-hidden bg-[var(--ink)]">
              {storyImage ? (
                <img
                  src={storyImage}
                  alt={storyTitle}
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                />
              ) : (
                <MalaysianCoastArt className="w-full h-full object-cover" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#14110F]/75 via-[#14110F]/20 to-transparent" />
              <div className="absolute bottom-5 left-6 right-6 text-white">
                <h2
                  className="text-white"
                  style={{ fontFamily: 'var(--serif)', fontSize: 'clamp(26px, 3vw, 36px)', fontWeight: 500 }}
                >
                  {storyTitle}
                </h2>
              </div>
            </div>

            <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between gap-6">
              <p className="text-[15px] text-[var(--text)] leading-relaxed">{storyDesc}</p>
              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[var(--rule)]">
                <div className="flex items-center gap-4 text-xs text-[var(--muted)]">
                  <span>Slow-simmered sauces</span>
                  <span>•</span>
                  <span>Heritage recipes</span>
                </div>
                <Link
                  to="/customer/story"
                  className="btn accent"
                  onClick={(e) => {
                    if (editable) e.preventDefault();
                    e.stopPropagation();
                  }}
                >
                  {content.storyButton || 'Read our full story'} →
                </Link>
              </div>
            </div>
          </div>

          {/* Right Interactive Kitchen Clock Craft Stage */}
          <div className="lg:col-span-6 card p-6 sm:p-8 bg-white flex flex-col justify-between gap-5">
            <div>
              <h3 className="text-xl font-semibold text-[var(--ink)]">Inside today’s kitchen</h3>
              <p className="text-sm text-[var(--muted)] mt-1">
                Select an hour to see how each meal is built from scratch.
              </p>
            </div>

            {/* Time Switcher Pills */}
            <div className="grid grid-cols-3 gap-2" role="tablist" aria-label="Kitchen preparation schedule">
              {CRAFT_MOMENTS.map((m, idx) => {
                const active = activeMomentIdx === idx;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveMomentIdx(idx);
                    }}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      active
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                        : 'bg-[var(--ground)] border-[var(--rule)] text-[var(--ink)] hover:border-[#CFC9C0]'
                    }`}
                  >
                    <div className="text-xs font-bold tabular-nums">{m.time}</div>
                    <div className="text-xs font-semibold truncate mt-0.5">{m.title.split(' ')[0]}</div>
                  </button>
                );
              })}
            </div>

            {/* Active Moment Spotlight */}
            <div
              key={currentMoment.id}
              className="rounded-xl border border-[var(--rule)] bg-[var(--ground)] p-4 flex flex-col sm:flex-row gap-4 items-center animate-fade-in-up"
            >
              <div className="w-full sm:w-40 aspect-[4/3] rounded-lg overflow-hidden shrink-0 bg-[#EAE6DF]">
                <img
                  src={currentMoment.photo}
                  alt={currentMoment.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-base font-semibold text-[var(--ink)]">{currentMoment.title}</span>
                  <span className="tag tm text-[11px] shrink-0">{currentMoment.metric}</span>
                </div>
                <p className="text-sm text-[var(--muted)] leading-relaxed">{currentMoment.detail}</p>
              </div>
            </div>
          </div>
        </div>
      </RevealSection>
    </section>
  );
}

// 4. Fulfillment Options Selector
function OrderMethodSelector({ content, editable, onSelectSection }) {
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
      description: content.deliveryDescription || 'Your favourites, brought to campus or hostel.',
      icon: (
        <svg className="ic w-6 h-6 text-[var(--accent)]" viewBox="0 0 24 24">
          <path d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h2m-8 0a2 2 0 100 4 2 2 0 000-4zm10 0a2 2 0 100 4 2 2 0 000-4z" />
        </svg>
      )
    },
    {
      type: 'pickup',
      title: content.pickupTitle || 'Pickup',
      description: content.pickupDescription || 'Order ahead and collect quickly at counter.',
      icon: (
        <svg className="ic w-6 h-6 text-[var(--accent)]" viewBox="0 0 24 24">
          <path d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
        </svg>
      )
    },
    {
      type: 'dine_in',
      title: content.dineInTitle || 'Dine in',
      description: content.dineInDescription || 'Take a seat, relax, and order from your table.',
      icon: (
        <svg className="ic w-6 h-6 text-[var(--accent)]" viewBox="0 0 24 24">
          <path d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
      )
    }
  ];

  return (
    <section
      className={`sec w ${editable ? 'cursor-pointer hover:outline hover:outline-2 hover:outline-[var(--accent)]' : ''}`}
      onClick={editable ? () => onSelectSection?.('fulfillment') : undefined}
    >
      <RevealSection className="max-w-7xl mx-auto space-y-6">
        <div>
          <h2 className="hd2">
            {content.orderTitle || 'How will you'}{' '}
            <span style={{ color: 'var(--accent)' }}>{content.orderAccent || 'enjoy Maleq?'}</span>
          </h2>
          <p className="lead" style={{ marginBottom: '14px' }}>
            {content.orderDescription || 'However you choose to join us, something delicious awaits.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {methods.map((method, index) => (
            <button
              key={method.type}
              type="button"
              onClick={(e) => {
                if (editable) {
                  e.preventDefault();
                  return;
                }
                handleSelectType(method.type);
              }}
              className="card p-6 text-left flex flex-col justify-between hover:border-[var(--accent)] hover:-translate-y-0.5 transition-all group cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-[var(--accent-soft)] flex items-center justify-center">
                    {method.icon}
                  </div>
                  <span className="text-xs font-semibold text-[var(--muted)] tabular-nums">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </div>
                <h3 className="font-semibold text-lg text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors">
                  {method.title}
                </h3>
                <p className="text-sm text-[var(--muted)] mt-1 leading-relaxed">{method.description}</p>
              </div>

              <div className="pt-4 mt-4 border-t border-[var(--rule)] flex items-center justify-between text-xs font-semibold text-[var(--ink)]">
                <span>Start {method.title}</span>
                <span className="group-hover:translate-x-1 transition-transform">→</span>
              </div>
            </button>
          ))}
        </div>
      </RevealSection>
    </section>
  );
}

// 5. Interactive Menu Discovery Grid with Quick-Search, Category Tabs & Stepper Add
function MenuDiscovery({ content, onQuickAdd, onRemoveItem, cartItems = {}, editable, onSelectSection }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCat, setSelectedCat] = useState('All');
  const [dishFilter, setDishFilter] = useState('');

  useEffect(() => {
    const fetchMenu = async () => {
      try {
        const res = await axios.get(`${API_BASE}/api/orders/menu`);
        const fetched = res.data?.items || [];
        setItems(fetched.length > 0 ? fetched : FALLBACK_DISHES);
      } catch {
        setItems(FALLBACK_DISHES);
      } finally {
        setLoading(false);
      }
    };
    fetchMenu();
  }, []);

  const categories = ['All', ...new Set(items.map((i) => i.category).filter(Boolean))];
  const filtered = items.filter((i) => {
    const matchesCat = selectedCat === 'All' || i.category === selectedCat;
    const matchesSearch =
      !dishFilter.trim() ||
      (i.name || '').toLowerCase().includes(dishFilter.toLowerCase()) ||
      (i.description || '').toLowerCase().includes(dishFilter.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const getDishKind = (item) => {
    const name = (item.name || '').toLowerCase();
    if (name.includes('noodle') || name.includes('mee') || name.includes('bihun') || name.includes('kuey')) return 'noodle';
    if (name.includes('soup') || name.includes('sup') || name.includes('kuah')) return 'soup';
    if (name.includes('tea') || name.includes('teh') || name.includes('kopi') || name.includes('drink')) return 'tea';
    if (name.includes('wonton') || name.includes('popia') || name.includes('keropok') || name.includes('appetizer')) return 'wonton';
    return 'rice';
  };

  return (
    <section
      id="discover-menu"
      className={`sec ${editable ? 'cursor-pointer hover:outline hover:outline-2 hover:outline-[var(--accent)]' : ''}`}
      onClick={editable ? () => onSelectSection?.('menu') : undefined}
    >
      <RevealSection className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <h2>{content.menuTitle || 'Our kitchen menu'}</h2>
            <p className="lead" style={{ marginBottom: 0 }}>
              {content.menuDescription || 'Cooked to order. Mild by default, and we are happy to adjust the spice level.'}
            </p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <input
              type="search"
              value={dishFilter}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => setDishFilter(e.target.value)}
              placeholder="Search dishes..."
              aria-label="Search menu dishes"
              className="h-10 px-3.5 rounded-lg border border-[var(--rule)] bg-white text-sm text-[var(--ink)] focus:border-[var(--accent)] outline-none w-52"
            />
            <Link
              to="/customer/order"
              className="btn accent"
              onClick={(e) => editable && e.preventDefault()}
            >
              Full ordering menu →
            </Link>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="tabs" id="ltabs" role="tablist" aria-label="Menu categories">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={selectedCat === cat}
              className={selectedCat === cat ? 'on' : ''}
              onClick={(e) => {
                e.stopPropagation();
                setSelectedCat(cat);
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="mgrid">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="card p-4 space-y-3">
                <div className="aspect-[4/3] rounded-lg skeleton-shimmer" />
                <div className="h-4 w-3/4 rounded skeleton-shimmer" />
                <div className="h-3 w-full rounded skeleton-shimmer" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-[var(--muted)]">No dishes found matching your filter.</div>
        ) : (
          <div className="mgrid">
            {filtered.slice(0, 8).map((dish) => {
              const qty = cartItems[dish.id] || 0;
              const kind = getDishKind(dish);

              return (
                <article
                  key={dish.id}
                  className={`card dish p-4 flex flex-col justify-between transition-all ${
                    qty > 0 ? 'border-[var(--accent)]' : ''
                  }`}
                >
                  <div>
                    <div className="img mb-3 group">
                      {dish.image_url ? (
                        <img
                          src={getImageUrl(dish.image_url)}
                          alt={dish.name}
                          className="w-full h-full object-cover group-hover:scale-105"
                          loading="lazy"
                        />
                      ) : (
                        <PlateArt kind={kind} id={dish.id} />
                      )}
                    </div>
                    <h3>
                      <span>{dish.name}</span>
                      <span className="tabular-nums text-[var(--accent)]">
                        RM {parseFloat(dish.price).toFixed(2)}
                      </span>
                    </h3>
                    <p>{dish.description || 'Prepared fresh with house-ground spices.'}</p>
                  </div>

                  <div className="row">
                    <span className="tag tm">{dish.category || 'Kitchen'}</span>

                    {qty > 0 ? (
                      <div className="stepper" onClick={(e) => e.stopPropagation()}>
                        <button type="button" aria-label="Remove one" onClick={() => onRemoveItem?.(dish.id)}>
                          −
                        </button>
                        <b className="tabular-nums">{qty}</b>
                        <button type="button" aria-label="Add one" onClick={() => onQuickAdd?.(dish)}>
                          +
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="btn outline"
                        onClick={(e) => {
                          e.stopPropagation();
                          onQuickAdd?.(dish);
                        }}
                      >
                        Add
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </RevealSection>
    </section>
  );
}

// 6. Interactive Family Meal Planner
function FamilyMealPlanner({ content, onAddFeast, editable, onSelectSection }) {
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(2);

  const totalGuests = adults + children;
  const mainsCount = Math.max(1, Math.ceil(totalGuests / 2));
  const signatureMains = Math.ceil(mainsCount / 2);
  const wokMains = Math.max(1, mainsCount - signatureMains);
  const soupCount = Math.ceil(totalGuests / 4);
  const kidsSets = children;
  const drinksCount = totalGuests;

  const bundle = [
    { name: 'Nasi Lemak Ayam Berempah', qty: signatureMains, price: 18.9 },
    { name: 'Mee Goreng Mamak Special', qty: wokMains, price: 15.5 },
    ...(soupCount > 0 ? [{ name: 'Sup Ayam Herba', qty: soupCount, price: 12.0 }] : []),
    ...(kidsSets > 0 ? [{ name: "Kids' Nasi Goreng & Satay", qty: kidsSets, price: 9.9 }] : []),
    { name: 'Iced Lemon Tea / Teh Tarik', qty: drinksCount, price: 4.5 }
  ];

  const estimatedTotal = bundle.reduce((sum, item) => sum + item.qty * item.price, 0);

  const handleAddBundle = () => {
    bundle.forEach((item, index) => {
      onAddFeast?.({
        id: `plan-${index}-${Date.now()}`,
        name: item.name,
        price: item.price,
        quantity: item.qty,
        category: 'Family Meal Plan'
      });
    });
  };

  return (
    <section
      id="plan"
      className={`sec w ${editable ? 'cursor-pointer hover:outline hover:outline-2 hover:outline-[var(--accent)]' : ''}`}
      onClick={editable ? () => onSelectSection?.('planner') : undefined}
    >
      <RevealSection className="max-w-7xl mx-auto">
        <h2>{content.plannerTitle || 'Plan your family meal'}</h2>
        <p className="lead">{content.plannerDescription || 'Tell us who is coming and we will suggest how much to order.'}</p>

        <div className="card plan">
          <div>
            <div className="prow">
              <div>
                <b>Adults</b>
                <small>Age 13 and over</small>
              </div>
              <div className="stepper" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  aria-label="Fewer adults"
                  onClick={() => setAdults((prev) => Math.max(1, prev - 1))}
                >
                  −
                </button>
                <b id="na" className="tabular-nums">
                  {adults}
                </b>
                <button
                  type="button"
                  aria-label="More adults"
                  onClick={() => setAdults((prev) => Math.min(12, prev + 1))}
                >
                  +
                </button>
              </div>
            </div>

            <div className="prow">
              <div>
                <b>Children</b>
                <small>Under 13</small>
              </div>
              <div className="stepper" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  aria-label="Fewer children"
                  onClick={() => setChildren((prev) => Math.max(0, prev - 1))}
                >
                  −
                </button>
                <b id="nc" className="tabular-nums">
                  {children}
                </b>
                <button
                  type="button"
                  aria-label="More children"
                  onClick={() => setChildren((prev) => Math.min(12, prev + 1))}
                >
                  +
                </button>
              </div>
            </div>

            <div className="mt-5 p-3.5 rounded-xl bg-[var(--ground)] border border-[var(--rule)] flex items-center justify-between text-xs">
              <span className="text-[var(--muted)]">Table size estimate</span>
              <span className="font-semibold text-[var(--ink)] tabular-nums">
                {totalGuests} guests · {bundle.reduce((s, b) => s + b.qty, 0)} items
              </span>
            </div>
          </div>

          <div>
            <b style={{ color: 'var(--ink)', fontSize: '16px' }}>Suggested family feast</b>
            <ul className="sum-l" id="plist">
              {bundle.map((item) => (
                <li key={item.name}>
                  <span>
                    {item.qty} × {item.name}
                  </span>
                  <span className="tabular-nums">RM {(item.qty * item.price).toFixed(2)}</span>
                </li>
              ))}
              <li className="tot">
                <span>Estimated total</span>
                <span className="tabular-nums">RM {estimatedTotal.toFixed(2)}</span>
              </li>
            </ul>
            <button
              type="button"
              className="btn accent lg"
              style={{ width: '100%' }}
              onClick={(e) => {
                e.stopPropagation();
                handleAddBundle();
              }}
            >
              Add suggested feast to order
            </button>
          </div>
        </div>
      </RevealSection>
    </section>
  );
}

// 7. Fast Table Reservation Card
function TableReservation({ content, editable, onSelectSection, onToast }) {
  const [pax, setPax] = useState(4);
  const [date, setDate] = useState('Today');
  const [time, setTime] = useState('18:30');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState(null);

  const paxOptions = [2, 4, 6, 8, 10];
  const dateOptions = ['Today', 'Tomorrow', 'Friday'];
  const timeSlots = ['12:00', '12:30', '13:00', '18:00', '18:30', '19:00', '19:30', '20:00'];

  const handleSubmit = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!name.trim() || !phone.trim()) {
      setStatus({ type: 'err', msg: 'Please enter your name and contact phone number.' });
      return;
    }

    setStatus({
      type: 'ok',
      msg: `Reservation requested for ${pax} guests on ${date} at ${time}. We will hold your table for 15 minutes.`
    });
    onToast?.(`Table requested for ${pax} guests at ${time}!`);
  };

  return (
    <section
      id="reserve"
      className={`sec ${editable ? 'cursor-pointer hover:outline hover:outline-2 hover:outline-[var(--accent)]' : ''}`}
      onClick={editable ? () => onSelectSection?.('reservation') : undefined}
    >
      <RevealSection className="max-w-7xl mx-auto">
        <h2>{content.reservationTitle || 'Reserve a table'}</h2>
        <p className="lead">{content.reservationDescription || 'Choose a time and we will hold your table for 15 minutes.'}</p>

        <form onSubmit={handleSubmit} className="card rs">
          <div>
            <h3>Guests</h3>
            <div className="chips" id="rp">
              {paxOptions.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`chip ${pax === p ? 'on' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setPax(p);
                  }}
                >
                  {p} guests
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3>Date</h3>
            <div className="chips" id="rd">
              {dateOptions.map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`chip ${date === d ? 'on' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setDate(d);
                  }}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3>Time slot</h3>
            <div className="chips" id="rt2">
              {timeSlots.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`chip ${time === t ? 'on' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setTime(t);
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="row2">
            <label className="fld">
              Name
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" required />
            </label>
            <label className="fld">
              Phone
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+60 12 345 6789" required />
            </label>
            <button type="submit" className="btn accent lg" id="rsv">
              Request table
            </button>
          </div>

          {status?.type === 'err' && (
            <div className="err" role="alert">
              {status.msg}
            </div>
          )}
          {status?.type === 'ok' && (
            <div className="okc" style={{ display: 'block' }}>
              ✓ {status.msg}
            </div>
          )}
        </form>
      </RevealSection>
    </section>
  );
}

// 8. Social Proof & Visit / Outlets Information
function SocialProofAndVisit({ branches = [], editable, onSelectSection }) {
  const HR = [
    ['Monday', '11:00 to 22:00'],
    ['Tuesday', '11:00 to 22:00'],
    ['Wednesday', '11:00 to 22:00'],
    ['Thursday', '11:00 to 22:00'],
    ['Friday', '11:00 to 22:00'],
    ['Saturday', '10:00 to 23:00'],
    ['Sunday', '10:00 to 21:00']
  ];

  const quotes = [
    {
      text: '"The kids had their food in minutes, and we actually got to finish our own hot."',
      author: 'Aisha R., mother of two'
    },
    {
      text: '"Generous portions, fair prices, and patient staff who remember our spice preference."',
      author: 'Daniel T., regular diner'
    },
    {
      text: '"Our study group orders the campus lunch slot every week—still piping hot on arrival."',
      author: 'Haziq M., final-year engineering'
    }
  ];

  const [quoteIdx, setQuoteIdx] = useState(0);
  const currentDayIndex = new Date().getDay();
  const todayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][currentDayIndex];

  const activeBranch = branches[0] || {
    name: 'Maleq Cuisine — Main Kitchen',
    address: '12 Jalan Bukit, Kuala Lumpur, 50450',
    phone: '+60 12 345 6789'
  };

  return (
    <section
      id="visit"
      className={`sec w ${editable ? 'cursor-pointer hover:outline hover:outline-2 hover:outline-[var(--accent)]' : ''}`}
      onClick={editable ? () => onSelectSection?.('visit') : undefined}
    >
      <RevealSection className="max-w-7xl mx-auto">
        <div className="two">
          <div className="space-y-6">
            <h2 className="hd2">What guests say</h2>
            <div key={quoteIdx} className="card p-6 bg-[var(--ground)] animate-fade-in-up">
              <p className="quote">{quotes[quoteIdx].text}</p>
              <p className="muted mt-3 font-medium">{quotes[quoteIdx].author}</p>
            </div>
            <div className="flex items-center gap-2">
              {quotes.map((q, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setQuoteIdx(idx);
                  }}
                  aria-label={`Show guest quote ${idx + 1}`}
                  className={`h-2.5 rounded-full transition-all ${
                    quoteIdx === idx ? 'w-8 bg-[var(--accent)]' : 'w-2.5 bg-[#D6D0C7] hover:bg-[#B8B0A4]'
                  }`}
                />
              ))}
            </div>
          </div>

          <div>
            <h2 className="hd2">Visit & Hours</h2>
            <div className="hrs" id="hrs" style={{ marginBottom: '20px' }}>
              {HR.map(([day, time]) => (
                <div key={day} className={day === todayName ? 'today' : ''}>
                  <span>
                    {day}
                    {day === todayName ? ' (today)' : ''}
                  </span>
                  <span className="tabular-nums">{time}</span>
                </div>
              ))}
            </div>

            <div className="mapx">
              <b style={{ color: 'var(--ink)', fontSize: '16px' }}>{activeBranch.name}</b>
              <br />
              {activeBranch.address}
              <br />
              <span className="tabular-nums text-xs mt-1 block">Tel: {activeBranch.phone}</span>
            </div>
          </div>
        </div>
      </RevealSection>
    </section>
  );
}

// 9. Sticky Bottom Tray & Slideover Order Drawer
function OrderTrayDrawer({ isOpen, onClose, cart = [], onUpdateQty, onCheckout }) {
  const count = cart.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const tax = subtotal * 0.06;
  const total = subtotal + tax;

  return (
    <>
      <div className={`trayb ${count > 0 ? 'show' : ''}`} id="trayb">
        <span id="traytxt" className="tabular-nums font-medium text-sm">
          {count} {count > 1 ? 'items' : 'item'} · RM {total.toFixed(2)}
        </span>
        <button type="button" className="btn accent" id="trayopen" onClick={onClose}>
          View order
        </button>
      </div>

      <div className={`scrim ${isOpen ? 'show' : ''}`} id="scrim" onClick={onClose} />

      <aside className={`drawer ${isOpen ? 'open' : ''}`} id="drawer" aria-label="Your order drawer">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: '24px', margin: 0 }}>Your order</h2>
          <button type="button" className="btn outline" id="dclose" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="dl" id="dl">
          {cart.length === 0 ? (
            <p className="muted">Your order is empty. Add dishes from the menu.</p>
          ) : (
            cart.map((item) => (
              <div key={item.cartItemId || item.id} className="lrow">
                <div className="img" style={{ width: '60px', aspectRatio: '1', borderRadius: '6px' }}>
                  <PlateArt kind={item.name?.toLowerCase().includes('noodle') ? 'noodle' : 'rice'} id={item.id || 1} />
                </div>
                <div>
                  <b style={{ color: 'var(--ink)', fontSize: '14px', display: 'block' }}>{item.name}</b>
                  <div className="muted tabular-nums text-xs">RM {parseFloat(item.price).toFixed(2)}</div>
                  {item.remarks && <small className="text-[var(--accent)] text-[11px]">{item.remarks}</small>}
                </div>
                <div className="stepper">
                  <button
                    type="button"
                    aria-label="Remove one"
                    onClick={() => onUpdateQty(item.cartItemId || item.id, item.quantity - 1)}
                  >
                    −
                  </button>
                  <b className="tabular-nums">{item.quantity}</b>
                  <button
                    type="button"
                    aria-label="Add one"
                    onClick={() => onUpdateQty(item.cartItemId || item.id, item.quantity + 1)}
                  >
                    +
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="sum">
          <div>
            <span>Subtotal</span>
            <span className="tabular-nums">RM {subtotal.toFixed(2)}</span>
          </div>
          <div>
            <span>Service tax (6%)</span>
            <span className="tabular-nums">RM {tax.toFixed(2)}</span>
          </div>
          <div className="tot">
            <span>Total</span>
            <span className="tabular-nums">RM {total.toFixed(2)}</span>
          </div>
        </div>

        <button
          type="button"
          className="btn accent lg"
          id="dgo"
          disabled={cart.length === 0}
          onClick={onCheckout}
        >
          Proceed to checkout
        </button>
      </aside>
    </>
  );
}

// Main Dashboard Sections Container
export default function DashboardSections({
  editable = false,
  onSelectSection,
  previewLanding = null,
  previewStory = null
}) {
  const [config, setConfig] = useState(null);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const { cart, addToCart, updateCartQuantity, setCurrentStep } = useContext(OrderContext);
  const navigate = useNavigate();

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 2400);
  }, []);

  useEffect(() => {
    const loadConfigAndBranches = async () => {
      try {
        const [configRes, branchesRes] = await Promise.all([
          axios.get(`${API_BASE}/api/dashboard/config`),
          axios.get(`${API_BASE}/api/orders/branches`).catch(() => ({ data: { branches: [] } }))
        ]);
        setConfig(configRes.data);
        setBranches(branchesRes.data.branches || []);
      } catch (err) {
        console.error('Failed to load dashboard configuration:', err);
      } finally {
        setLoading(false);
      }
    };
    loadConfigAndBranches();
  }, []);

  const content = {
    ...landingDefaults,
    ...(config?.landing || {}),
    ...(previewLanding || {})
  };
  const activeStory = previewStory || config?.story || null;

  const cartLookup = {};
  if (cart) {
    cart.forEach((item) => {
      cartLookup[item.id] = (cartLookup[item.id] || 0) + item.quantity;
    });
  }

  const handleQuickAdd = (dish) => {
    addToCart(dish);
    showToast(`Added ${dish.name} to order`);
  };

  const handleRemoveItem = (dishId) => {
    const itemInCart = cart?.find((i) => i.id === dishId);
    if (itemInCart) {
      updateCartQuantity(itemInCart.cartItemId || itemInCart.id, itemInCart.quantity - 1);
    }
  };

  const handleCheckout = () => {
    setDrawerOpen(false);
    setCurrentStep('checkout');
    navigate('/customer/order');
  };

  if (loading && !previewLanding) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--accent)] border-t-transparent" />
        <p className="text-xs font-semibold text-[var(--muted)] uppercase tracking-wider">Loading Maleq Kitchen…</p>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col relative">
      <div className={`toast ${toastMessage ? 'show' : ''}`} id="toast" role="status">
        {toastMessage}
      </div>

      {content.showHero !== false && (
        <EditorialHero
          content={content}
          editable={editable}
          onSelectSection={onSelectSection}
          onQuickAdd={handleQuickAdd}
        />
      )}

      {content.showStrip !== false && (
        <ConfidenceStrip content={content} editable={editable} onSelectSection={onSelectSection} />
      )}

      {content.showStorySection !== false && (
        <HomeStoryShowcase
          content={content}
          story={activeStory}
          editable={editable}
          onSelectSection={onSelectSection}
        />
      )}

      {content.showOrderSection !== false && (
        <OrderMethodSelector content={content} editable={editable} onSelectSection={onSelectSection} />
      )}

      {content.showMenuSection !== false && (
        <MenuDiscovery
          content={content}
          onQuickAdd={handleQuickAdd}
          onRemoveItem={handleRemoveItem}
          cartItems={cartLookup}
          editable={editable}
          onSelectSection={onSelectSection}
        />
      )}

      {content.showMealPlanner !== false && (
        <FamilyMealPlanner
          content={content}
          onAddFeast={(dish) => {
            addToCart(dish);
            showToast('Suggested feast added to order');
            setDrawerOpen(true);
          }}
          editable={editable}
          onSelectSection={onSelectSection}
        />
      )}

      {content.showReservation !== false && (
        <TableReservation
          content={content}
          editable={editable}
          onSelectSection={onSelectSection}
          onToast={showToast}
        />
      )}

      {content.showVisit !== false && (
        <SocialProofAndVisit branches={branches} editable={editable} onSelectSection={onSelectSection} />
      )}

      {!editable && (
        <OrderTrayDrawer
          isOpen={drawerOpen}
          onClose={() => setDrawerOpen((prev) => !prev)}
          cart={cart || []}
          onUpdateQty={updateCartQuantity}
          onCheckout={handleCheckout}
        />
      )}

      {!editable && (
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
              {content.footerOrder || 'Order now'}
            </Link>
            <Link to="/customer/story" className="text-white hover:text-[var(--accent)] mr-4">
              {content.footerStory || 'Our story'}
            </Link>
            <Link to="/track-order" className="text-white hover:text-[var(--accent)] mr-4">
              {content.footerTrack || 'Track an order'}
            </Link>
            <Link to="/login" className="text-white hover:text-[var(--accent)]">
              Staff Portal
            </Link>
          </div>
        </footer>
      )}
    </div>
  );
}
