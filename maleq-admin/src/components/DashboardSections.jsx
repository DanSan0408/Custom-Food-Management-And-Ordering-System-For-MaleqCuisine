import { useCallback, useEffect, useRef, useState, useContext } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import { OrderContext } from '../context/orderContextValue';
import { landingDefaults } from '../config/landingDefaults';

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

const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  if (path.startsWith('/uploads/')) return `${API_BASE}${path}`;
  return path;
};

// Procedural SVG Top-Down Plate Illustrations matching reference.html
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
    // Rice / Nasi Lemak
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

// 1. Editorial Hero matching reference.html .hero with mouse parallax
function EditorialHero({
  content,
  editable,
  onSelectSection,
  onQuickAdd
}) {
  const heroRef = useRef(null);
  const [platesTransform, setPlatesTransform] = useState({ pa: '', pb: '', pc: '' });

  const handleMouseMove = (e) => {
    if (!heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;

    setPlatesTransform({
      pa: `translate(${(-x * 14).toFixed(1)}px, ${(-y * 14).toFixed(1)}px)`,
      pb: `translate(${(-x * 26).toFixed(1)}px, ${(-y * 26).toFixed(1)}px)`,
      pc: `translate(${(-x * 38).toFixed(1)}px, ${(-y * 38).toFixed(1)}px)`
    });
  };

  const title = resolveHeroCopy(content.heroTitle, 'A table for the whole family.');
  const description = resolveHeroCopy(
    content.heroDescription,
    "Fresh dishes cooked to order, slow-cooked sambals, and a kids' menu they will actually eat. Open every day until 10pm."
  );
  const dishName = content.heroDishName || 'Nasi Lemak Ayam Berempah';
  const dishPrice = content.heroDishPrice || '18.90';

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
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <a className="btn accent lg" href="#reserve">
            {content.heroOrderButton || 'Reserve a table'}
          </a>
          <a className="btn ghost-w lg" href="#discover-menu">
            {content.heroMenuButton || 'View menu'}
          </a>
        </div>
      </div>

      <div className="stage">
        <div className="pl a" id="pa" style={{ transform: platesTransform.pa }}>
          <PlateArt kind="noodle" id={2} />
        </div>
        <div className="pl b" id="pb" style={{ transform: platesTransform.pb }}>
          <PlateArt kind="rice" id={4} />
        </div>
        <div className="pl c" id="pc" style={{ transform: platesTransform.pc }}>
          <PlateArt kind="wonton" id={1} />
        </div>

        {/* Floating Quick Add Card */}
        <div className="float">
          <div style={{ width: '48px', height: '48px' }}>
            <PlateArt kind="rice" id={14} />
          </div>
          <div>
            <small className="muted" style={{ display: 'block', fontSize: '11px' }}>
              Most ordered tonight
            </small>
            <b style={{ fontSize: '14px', color: 'var(--ink)' }}>{dishName}</b>
            <span className="muted" style={{ fontSize: '13px', display: 'block' }}>
              RM {dishPrice}
            </span>
          </div>
          <button
            type="button"
            className="btn outline"
            onClick={(e) => {
              e.stopPropagation();
              onQuickAdd?.({
                id: 999,
                name: dishName,
                price: parseFloat(dishPrice) || 18.9,
                category: 'Signature'
              });
            }}
          >
            Add
          </button>
        </div>
      </div>
    </header>
  );
}

// 2. Operational Confidence Strip (.strip)
function ConfidenceStrip({ content, editable, onSelectSection }) {
  const item1Title = content.stripItem1Title || 'Open today';
  const item1Sub = content.stripItem1Sub || 'Lunch & dinner service until 10:00pm';
  const item2Title = content.stripItem2Title || 'Made for families';
  const item2Sub = content.stripItem2Sub || 'Kids’ menu, high chairs, space for strollers';
  const item3Title = content.stripItem3Title || 'Authentic & Halal';
  const item3Sub = content.stripItem3Sub || 'House-ground spices, ingredient care on request';

  return (
    <div
      className={`strip ${editable ? 'cursor-pointer hover:outline hover:outline-2 hover:outline-[var(--accent)]' : ''}`}
      onClick={editable ? () => onSelectSection?.('strip') : undefined}
    >
      <div>
        <b id="openNow">{item1Title}</b>
        <span className="muted">{item1Sub}</span>
      </div>
      <div>
        <b>{item2Title}</b>
        <span className="muted">{item2Sub}</span>
      </div>
      <div>
        <b>{item3Title}</b>
        <span className="muted">{item3Sub}</span>
      </div>
    </div>
  );
}

// 3. Fulfillment Options Selector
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
      <div className="max-w-7xl mx-auto space-y-6">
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
              onClick={() => handleSelectType(method.type)}
              className="card p-6 text-left flex flex-col justify-between hover:border-[var(--accent)] transition-colors group cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-lg bg-[var(--accent-soft)] flex items-center justify-center">
                    {method.icon}
                  </div>
                  <span className="text-xs font-semibold text-[var(--muted)] tabular-nums">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </div>
                <h3 className="font-semibold text-lg text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors">
                  {method.title}
                </h3>
                <p className="text-xs text-[var(--muted)] mt-1 leading-relaxed">
                  {method.description}
                </p>
              </div>

              <div className="pt-4 mt-4 border-t border-[var(--rule)] flex items-center justify-between text-xs font-semibold text-[var(--ink)]">
                <span>Start {method.title}</span>
                <span className="group-hover:translate-x-1 transition-transform">→</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

// 4. Menu Discovery Grid with Tabs & Stepper Add buttons
function MenuDiscovery({ content, onQuickAdd, onRemoveItem, cartItems = {}, editable, onSelectSection }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCat, setSelectedCat] = useState('All');

  useEffect(() => {
    const fetchMenu = async () => {
      try {
        const res = await axios.get(`${API_BASE}/api/orders/menu`);
        setItems(res.data.items || []);
      } catch {
        setItems([]);
      } finally {
        setLoading(false);
      }
    };
    fetchMenu();
  }, []);

  const categories = ['All', ...new Set(items.map((i) => i.category).filter(Boolean))];
  const filtered = selectedCat === 'All' ? items : items.filter((i) => i.category === selectedCat);

  const getDishKind = (item) => {
    const name = (item.name || '').toLowerCase();
    if (name.includes('noodle') || name.includes('mee') || name.includes('bihun')) return 'noodle';
    if (name.includes('soup') || name.includes('sup') || name.includes('kuah')) return 'soup';
    if (name.includes('tea') || name.includes('teh') || name.includes('kopi') || name.includes('drink')) return 'tea';
    if (name.includes('wonton') || name.includes('popia') || name.includes('finger') || name.includes('appetizer')) return 'wonton';
    return 'rice';
  };

  return (
    <section
      id="discover-menu"
      className={`sec ${editable ? 'cursor-pointer hover:outline hover:outline-2 hover:outline-[var(--accent)]' : ''}`}
      onClick={editable ? () => onSelectSection?.('menu') : undefined}
    >
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <h2>{content.menuTitle || 'Our kitchen menu'}</h2>
            <p className="lead">
              {content.menuDescription || 'Cooked to order. Mild by default, and we are happy to adjust the spice level.'}
            </p>
          </div>
          <Link to="/customer/order" className="btn accent">
            Full ordering menu →
          </Link>
        </div>

        {/* Category Tabs */}
        <div className="tabs" id="ltabs">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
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
          <div className="py-16 text-center text-[var(--muted)]">Loading menu dishes…</div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-[var(--muted)]">No dishes found in this category.</div>
        ) : (
          <div className="mgrid">
            {filtered.slice(0, 8).map((dish) => {
              const qty = cartItems[dish.id] || 0;
              const kind = getDishKind(dish);

              return (
                <article key={dish.id} className="card dish p-4 flex flex-col justify-between">
                  <div>
                    <div className="img mb-3">
                      {dish.image_url ? (
                        <img
                          src={getImageUrl(dish.image_url)}
                          alt={dish.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <PlateArt kind={kind} id={dish.id} />
                      )}
                    </div>
                    <h3>
                      <span>{dish.name}</span>
                      <span className="tabular-nums">RM {parseFloat(dish.price).toFixed(2)}</span>
                    </h3>
                    <p>{dish.description || 'Prepared fresh with house-ground spices.'}</p>
                  </div>

                  <div className="row">
                    <span className="tag tm">{dish.category || 'Kitchen'}</span>

                    {qty > 0 ? (
                      <div className="stepper" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          aria-label="Remove one"
                          onClick={() => onRemoveItem?.(dish.id)}
                        >
                          −
                        </button>
                        <b className="tabular-nums">{qty}</b>
                        <button
                          type="button"
                          aria-label="Add one"
                          onClick={() => onQuickAdd?.(dish)}
                        >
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
      </div>
    </section>
  );
}

// 5. Interactive Family Meal Planner (.plan)
function FamilyMealPlanner({ onAddFeast, editable, onSelectSection }) {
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
      <div className="max-w-7xl mx-auto">
        <h2>Plan your family meal</h2>
        <p className="lead">Tell us who is coming and we will suggest how much to order.</p>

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
      </div>
    </section>
  );
}

// 6. Fast Table Reservation Card (.rs)
function TableReservation({ editable, onSelectSection, onToast }) {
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
      <div className="max-w-7xl mx-auto">
        <h2>Reserve a table</h2>
        <p className="lead">Choose a time and we will hold your table for 15 minutes.</p>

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
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                required
              />
            </label>
            <label className="fld">
              Phone
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+60 12 345 6789"
                required
              />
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
      </div>
    </section>
  );
}

// 7. Social Proof & Visit / Outlets Information (.two & .hrs)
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

  const currentDayIndex = new Date().getDay();
  // Sunday is 0, Monday is 1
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
      <div className="max-w-7xl mx-auto">
        <div className="two">
          <div>
            <h2 className="hd2">What guests say</h2>
            <p className="quote">
              "The kids had their food in minutes, and we actually got to finish our own hot."
            </p>
            <p className="muted" style={{ margin: '10px 0 28px' }}>
              Aisha R., mother of two
            </p>
            <p className="quote">"Generous portions, fair prices, and patient staff."</p>
            <p className="muted" style={{ marginTop: '10px' }}>
              Daniel T., regular diner
            </p>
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
      </div>
    </section>
  );
}

// 8. Sticky Bottom Tray & Slideover Order Drawer
function OrderTrayDrawer({ isOpen, onClose, cart = [], onUpdateQty, onCheckout }) {
  const count = cart.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const tax = subtotal * 0.06;
  const total = subtotal + tax;

  return (
    <>
      {/* Floating Bottom Bar (.trayb) */}
      <div className={`trayb ${count > 0 ? 'show' : ''}`} id="trayb">
        <span id="traytxt" className="tabular-nums font-medium text-sm">
          {count} {count > 1 ? 'items' : 'item'} · RM {total.toFixed(2)}
        </span>
        <button
          type="button"
          className="btn accent"
          id="trayopen"
          onClick={onClose}
        >
          View order
        </button>
      </div>

      {/* Scrim Overlay */}
      <div
        className={`scrim ${isOpen ? 'show' : ''}`}
        id="scrim"
        onClick={onClose}
      />

      {/* Slideover Order Drawer (.drawer) */}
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
  onEditSlideshow,
  onEditStory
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

  const content = { ...landingDefaults, ...(config?.landing || {}) };

  // Map cart items into lookup for rapid dish counter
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

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--accent)] border-t-transparent" />
        <p className="text-xs font-semibold text-[var(--muted)] uppercase tracking-wider">Loading Maleq Kitchen…</p>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col relative">
      {/* Toast popup */}
      <div className={`toast ${toastMessage ? 'show' : ''}`} id="toast" role="status">
        {toastMessage}
      </div>

      {/* 1. Atmospheric Editorial Hero */}
      {content.showHero !== false && (
        <EditorialHero
          content={content}
          editable={editable}
          onSelectSection={onSelectSection}
          onQuickAdd={handleQuickAdd}
        />
      )}

      {/* 2. Key Confidence Strip */}
      {content.showStrip !== false && (
        <ConfidenceStrip
          content={content}
          editable={editable}
          onSelectSection={onSelectSection}
        />
      )}

      {/* 3. Fulfillment Options Selector */}
      {content.showOrderSection !== false && (
        <OrderMethodSelector
          content={content}
          editable={editable}
          onSelectSection={onSelectSection}
        />
      )}

      {/* 4. Menu Discovery Section */}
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

      {/* 5. Family Meal Planner */}
      {content.showMealPlanner !== false && (
        <FamilyMealPlanner
          onAddFeast={(dish) => {
            addToCart(dish);
            showToast('Suggested feast added to order');
            setDrawerOpen(true);
          }}
          editable={editable}
          onSelectSection={onSelectSection}
        />
      )}

      {/* 6. Table Reservation Card */}
      {content.showReservation !== false && (
        <TableReservation
          editable={editable}
          onSelectSection={onSelectSection}
          onToast={showToast}
        />
      )}

      {/* 7. Social Proof & Visit Section */}
      {content.showVisit !== false && (
        <SocialProofAndVisit
          branches={branches}
          editable={editable}
          onSelectSection={onSelectSection}
        />
      )}

      {/* 8. Slideover Order Drawer & Bottom Floating Bar */}
      {!editable && (
        <OrderTrayDrawer
          isOpen={drawerOpen}
          onClose={() => setDrawerOpen((prev) => !prev)}
          cart={cart || []}
          onUpdateQty={updateCartQuantity}
          onCheckout={handleCheckout}
        />
      )}

      {/* 9. Minimal Footer */}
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
              Order Online
            </Link>
            <Link to="/customer/story" className="text-white hover:text-[var(--accent)] mr-4">
              Our Story
            </Link>
            <Link to="/track-order" className="text-white hover:text-[var(--accent)] mr-4">
              Track Order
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
