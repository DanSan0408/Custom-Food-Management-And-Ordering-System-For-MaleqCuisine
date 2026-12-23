import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { resolveMediaUrl } from '../../config/canvasDefaults';
import { usePageTransition } from '../../context/PageTransitionContext';
import logoMain from '../../assets/logoMain.jpg';

const TEXT_ALIGN_CLASS = {
  left: 'text-left items-start',
  center: 'text-center items-center',
  right: 'text-right items-end'
};

const JUSTIFY_CLASS = {
  left: 'justify-start',
  center: 'justify-center',
  right: 'justify-end'
};

const HEADING_SIZE_CLASS = {
  sm: 'text-xl sm:text-2xl',
  md: 'text-2xl sm:text-3xl',
  lg: 'text-3xl sm:text-4xl',
  xl: 'text-4xl sm:text-5xl'
};

function HeadingTextBlock({ props, editable, onInlineChange, isDarkSection }) {
  const [editing, setEditing] = useState(false);
  const tag = props.tag || 'h2';
  const align = TEXT_ALIGN_CLASS[props.align] || TEXT_ALIGN_CLASS.left;
  const sizeClass = HEADING_SIZE_CLASS[props.size] || HEADING_SIZE_CLASS.lg;
  const fontFamily = props.font === 'body' ? 'var(--ui)' : 'var(--serif)';
  const textColor = props.textColor || (isDarkSection ? '#FFFFFF' : 'var(--ink)');
  const mutedColor = props.textColor ? props.textColor : isDarkSection ? 'rgba(255,255,255,0.82)' : 'var(--muted)';

  const Tag = ['h1', 'h2', 'h3', 'p'].includes(tag) ? tag : 'h2';

  const containerStyle = {
    backgroundColor: props.surfaceFill ? 'var(--card)' : 'transparent',
    borderRadius: props.surfaceFill ? 'var(--r)' : undefined,
    border: props.surfaceFill ? '1px solid rgba(128,128,128,0.18)' : undefined
  };

  if (editable && editing) {
    return (
      <div
        className={`h-full w-full flex flex-col justify-center gap-2 ${props.surfaceFill ? 'p-5' : 'p-1'}`}
        style={containerStyle}
      >
        <input
          type="text"
          value={props.title || ''}
          onChange={(e) => onInlineChange?.({ title: e.target.value })}
          placeholder="Heading text"
          className="w-full bg-white/95 text-stone-900 border border-stone-300 rounded px-2.5 py-1.5 text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-stone-900"
          autoFocus
        />
        <textarea
          rows={3}
          value={props.body || ''}
          onChange={(e) => onInlineChange?.({ body: e.target.value })}
          placeholder="Body text (optional)"
          className="w-full bg-white/95 text-stone-800 border border-stone-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900"
        />
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="px-2.5 py-1 text-xs font-medium bg-stone-900 text-white rounded hover:bg-stone-800"
          >
            Done editing
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      onDoubleClick={() => {
        if (editable) setEditing(true);
      }}
      className={`h-full w-full flex flex-col justify-center gap-2.5 ${align} ${props.surfaceFill ? 'p-6' : 'py-1'} ${
        editable ? 'cursor-text' : ''
      }`}
      style={containerStyle}
      title={editable ? 'Double-click to edit text inline' : undefined}
    >
      {props.title && (
        <Tag
          className={`${tag === 'p' ? 'text-base sm:text-lg font-medium' : `${sizeClass} font-semibold tracking-tight leading-[1.12]`}`}
          style={{ fontFamily, color: textColor }}
        >
          {props.title}
        </Tag>
      )}
      {props.body && (
        <p
          className="text-sm sm:text-base leading-relaxed whitespace-pre-line max-w-prose"
          style={{ fontFamily: 'var(--ui)', color: mutedColor }}
        >
          {props.body}
        </p>
      )}
    </div>
  );
}

function ImageBlock({ props, editable }) {
  const src = resolveMediaUrl(props.src);
  const roundedStyle = props.rounded !== false ? { borderRadius: 'var(--r)' } : {};
  const objectFit = props.fit === 'contain' ? 'object-contain' : 'object-cover';
  const objectPosition = props.focal || 'center';

  return (
    <figure className="h-full w-full flex flex-col overflow-hidden">
      <div
        className="relative flex-1 w-full overflow-hidden bg-stone-200/70 flex items-center justify-center"
        style={roundedStyle}
      >
        {src ? (
          <img
            src={src}
            alt={props.alt || 'Storefront photograph'}
            className={`w-full h-full ${objectFit}`}
            style={{ objectPosition }}
            loading="lazy"
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 p-4 text-stone-500 text-center">
            <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <circle cx="8.5" cy="9.5" r="1.5" />
              <path d="M21 15l-5-5L5 20" />
            </svg>
            <span className="text-xs font-medium">
              {editable ? 'Select block to upload an image' : 'No image set'}
            </span>
          </div>
        )}
      </div>
      {props.caption && (
        <figcaption className="mt-2 text-xs leading-snug" style={{ color: 'var(--muted)' }}>
          {props.caption}
        </figcaption>
      )}
    </figure>
  );
}

function SlideshowBlock({ props, slideshowImages = [], onSelectOrderMethod, editable = false }) {
  const navigate = useNavigate();
  const { navigateWithMelt } = usePageTransition();
  const isJukeboxHero = props.variant === 'jukebox_hero';
  const isQsrHero = props.variant === 'qsr_hero';

  const slides = useMemo(() => {
    if (props.useGlobalSlides && Array.isArray(slideshowImages) && slideshowImages.length > 0) {
      return slideshowImages.map((s) => ({
        url: resolveMediaUrl(s.image_url || s.url),
        title: s.title || props.title || props.headline || '',
        subtitle: s.subtitle || props.subtitle || '',
        caption: s.caption || s.title || '',
        alt: s.alt || s.title || 'Featured dish',
        badge: s.badge || 'Signature',
        dishName: s.dishName || s.title || '',
        price: s.price || ''
      }));
    }
    return (Array.isArray(props.slides) ? props.slides : []).map((s) => ({
      url: resolveMediaUrl(s.image || s.url || s.image_url),
      title: s.title || props.title || props.headline || '',
      subtitle: s.subtitle || props.subtitle || '',
      caption: s.caption || s.title || '',
      alt: s.alt || s.title || 'Featured dish',
      badge: s.badge || '',
      dishName: s.dishName || '',
      price: s.price || ''
    }));
  }, [props.useGlobalSlides, props.slides, props.title, props.headline, props.subtitle, slideshowImages]);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const safeIndex = slides.length > 0 ? index % slides.length : 0;
  const intervalMs = Math.max(2500, Number(props.intervalMs) || (isJukeboxHero ? 4500 : isQsrHero ? 6000 : 4500));

  useEffect(() => {
    const shouldAuto = isJukeboxHero ? props.autoplay !== false : Boolean(props.autoplay);
    if (!shouldAuto || slides.length <= 1 || paused) return undefined;
    const id = setInterval(() => setIndex((prev) => (prev + 1) % slides.length), intervalMs);
    return () => clearInterval(id);
  }, [isJukeboxHero, props.autoplay, intervalMs, slides.length, paused]);

  const current = slides[safeIndex];

  if (isJukeboxHero) {
    const scrollToMenu = () => {
      if (editable) return;
      const el = document.getElementById('sec-menu') || document.getElementById('menu-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
      else navigate('/customer/order');
    };

    const rawHeadline = props.headline || props.title || 'Good times. Hot plates.';
    let headlineFirst = rawHeadline;
    let headlineSecond = props.headlineAccent || '';
    if (!headlineSecond && rawHeadline.includes('.')) {
      const dotIdx = rawHeadline.indexOf('.');
      headlineFirst = rawHeadline.slice(0, dotIdx + 1).trim();
      headlineSecond = rawHeadline.slice(dotIdx + 1).trim();
    } else if (!headlineSecond && rawHeadline.includes('\n')) {
      const [first, ...rest] = rawHeadline.split('\n');
      headlineFirst = first.trim();
      headlineSecond = rest.join(' ').trim();
    }

    return (
      <div
        className="relative w-full min-h-[calc(100vh-70px)] overflow-hidden bg-[#141210] text-[#FAF6EE] flex items-center"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {slides.map((s, i) => (
          <img
            key={`jb-slide-${i}`}
            src={s.url}
            alt={s.alt || 'Featured dish'}
            className={`jukebox-hero-slide absolute inset-0 w-full h-full object-cover ${
              i === safeIndex ? 'active opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          />
        ))}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, rgba(20,18,16,0.9) 0%, rgba(20,18,16,0.62) 44%, rgba(20,18,16,0.18) 100%), linear-gradient(0deg, rgba(20,18,16,0.72) 0%, rgba(20,18,16,0) 38%)'
          }}
        />
        <div className="relative z-10 w-full max-w-[1320px] mx-auto px-6 py-12 flex flex-col">
          <div className="max-w-[660px]">
            <span
              className="block font-extrabold text-[0.95rem] tracking-[0.16em] uppercase text-[#E8A317]"
              style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
            >
              {props.eyebrow || 'Nasi Kukus Maleq · Open Daily 11:00–22:00'}
            </span>
            <h1
              className="font-black uppercase text-[clamp(3.8rem,8.8vw,7.6rem)] leading-[0.92] tracking-[-0.015em] text-[#FAF6EE] mt-3.5 mb-4"
              style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
            >
              {headlineFirst}
              {headlineSecond && (
                <>
                  <br />
                  <span className="text-[#E8A317]">{headlineSecond}</span>
                </>
              )}
            </h1>
            {props.subtitle && (
              <p className="text-[clamp(1.08rem,1.8vw,1.32rem)] leading-[1.5] text-[#FAF6EE]/90 max-w-[440px] mb-7">
                {props.subtitle}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={scrollToMenu}
                className="inline-flex items-center justify-center px-[26px] py-[13px] rounded-[3px] text-[1.05rem] font-extrabold uppercase tracking-[0.08em] bg-[#D93B18] hover:bg-[#B52F12] text-white transition cursor-pointer"
                style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
              >
                {props.primaryCta || 'Order Now'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!editable) navigateWithMelt('/customer/story');
                }}
                className="inline-flex items-center justify-center px-[26px] py-[13px] rounded-[3px] text-[1.05rem] font-extrabold uppercase tracking-[0.08em] border-2 border-[#FAF6EE]/70 text-[#FAF6EE] hover:border-[#FAF6EE] hover:bg-[#FAF6EE]/10 transition cursor-pointer"
                style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
              >
                {props.secondaryCta || 'Our Story'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isQsrHero) {
    const launchOrder = (method) => {
      if (editable) return;
      onSelectOrderMethod?.(method);
      navigate('/customer/order');
    };

    return (
      <div
        className="relative w-full h-[calc(100vh-68px)] min-h-[540px] max-h-[840px] overflow-hidden bg-[#110E0C] text-white flex flex-col justify-between"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {/* Full-bleed crossfade + zoom-settle background photo */}
        {current?.url && (
          <img
            key={`hero-img-${safeIndex}`}
            src={current.url}
            alt={current.dishName || current.title || 'Featured dish'}
            className="qsr-zoom-settle absolute inset-0 w-full h-full object-cover"
          />
        )}

        {/* Directional dark vignette for crisp headline legibility */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(95deg, rgba(14,11,9,0.88) 0%, rgba(14,11,9,0.58) 48%, rgba(14,11,9,0.18) 100%), linear-gradient(180deg, rgba(14,11,9,0.18) 0%, transparent 45%, rgba(14,11,9,0.82) 100%)'
          }}
        />

        {/* Main hero content */}
        <div className="relative z-10 flex-1 w-full max-w-[1280px] mx-auto px-6 sm:px-10 flex flex-col lg:flex-row lg:items-center justify-center lg:justify-between gap-8 pt-10 pb-6">
          <div className="max-w-2xl flex flex-col gap-5">
            {current?.badge && (
              <span
                key={`badge-${safeIndex}`}
                className="qsr-curtain-up inline-flex self-start items-center px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text, #FFFFFF)' }}
              >
                {current.badge}
              </span>
            )}
            <h1
              key={`title-${safeIndex}`}
              className="qsr-curtain-up text-4xl sm:text-6xl lg:text-[68px] font-semibold tracking-tight leading-[1.03] text-white"
              style={{ fontFamily: 'var(--serif)' }}
            >
              {current?.title || props.title || 'A table for the whole family.'}
            </h1>
            {(current?.subtitle || props.subtitle) && (
              <p
                key={`sub-${safeIndex}`}
                className="qsr-curtain-up text-base sm:text-lg text-white/85 max-w-xl leading-relaxed"
                style={{ animationDelay: '70ms' }}
              >
                {current?.subtitle || props.subtitle}
              </p>
            )}
            <div
              key={`ctas-${safeIndex}`}
              className="qsr-curtain-up flex flex-wrap items-center gap-3 pt-2"
              style={{ animationDelay: '130ms' }}
            >
              <button
                type="button"
                onClick={() => {
                  if (!editable) navigate('/customer/order');
                }}
                className="qsr-btn px-7 py-3.5 text-sm sm:text-base font-semibold cursor-pointer shadow-lg"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text, #FFFFFF)' }}
              >
                {props.primaryCta || 'Order Now'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!editable) navigate('/customer/story');
                }}
                className="qsr-btn px-7 py-3.5 text-sm sm:text-base font-semibold cursor-pointer bg-white/10 text-white border border-white/40 hover:bg-white/20 backdrop-blur-sm"
              >
                {props.secondaryCta || 'Our Story'}
              </button>
            </div>
          </div>

          {/* Right-side clean dish & price callout */}
          {(current?.dishName || current?.price) && (
            <div
              key={`callout-${safeIndex}`}
              className="qsr-curtain-up hidden lg:flex flex-col items-end text-right self-end mb-4 shrink-0"
              style={{ animationDelay: '160ms' }}
            >
              {current?.dishName && (
                <div className="text-sm font-semibold uppercase tracking-widest text-white/75">
                  {current.dishName}
                </div>
              )}
              {current?.price && (
                <div
                  className="text-4xl font-bold tabular-nums text-white mt-1"
                  style={{ fontFamily: 'var(--serif)' }}
                >
                  RM {current.price}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Dock: Slide Progress Bars + Order Your Way Bar */}
        <div className="relative z-10 w-full border-t border-white/15 bg-[#0E0B09]/75 backdrop-blur-md">
          <div className="max-w-[1280px] mx-auto px-6 sm:px-10 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Animated Progress-Bar Slide Indicators */}
            {slides.length > 1 && (
              <div className="flex items-center gap-3 flex-1 max-w-sm">
                {slides.map((s, i) => {
                  const active = i === safeIndex;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setIndex(i)}
                      aria-label={`Go to slide ${i + 1}`}
                      className="group flex-1 flex flex-col gap-1.5 text-left cursor-pointer"
                    >
                      <span
                        className={`text-[11px] font-bold tabular-nums tracking-wider transition-colors ${
                          active ? 'text-white' : 'text-white/50 group-hover:text-white/80'
                        }`}
                      >
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="h-[3px] w-full bg-white/25 overflow-hidden rounded-full">
                        {active && (
                          <span
                            key={`prog-${safeIndex}-${paused}`}
                            className={`block h-full w-full ${paused ? '' : 'qsr-progress-fill'}`}
                            style={{ backgroundColor: 'var(--accent)' }}
                          />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Integrated Order Your Way Quick-Launch Bar */}
            {props.showFulfillmentBar !== false && (
              <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
                <span className="text-xs font-semibold uppercase tracking-wider text-white/60 mr-1 hidden sm:inline">
                  Order Your Way
                </span>
                {[
                  { key: 'delivery', label: 'Delivery' },
                  { key: 'pickup', label: 'Pickup' },
                  { key: 'dine-in', label: 'Dine-In' }
                ].map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => launchOrder(m.key)}
                    className={`qsr-btn px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer ${
                      m.key === 'delivery'
                        ? 'text-white'
                        : 'bg-white/10 text-white border border-white/25 hover:bg-white/20'
                    }`}
                    style={
                      m.key === 'delivery'
                        ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text, #FFFFFF)' }
                        : undefined
                    }
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-stone-900 rounded-2xl"
    >
      {current?.url ? (
        <img
          src={current.url}
          alt={current.caption || 'Gallery slide'}
          className="w-full h-full object-cover transition-opacity duration-300"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-stone-400 text-xs">
          Add slides in Inspector
        </div>
      )}

      {props.showCaption !== false && current?.caption && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent px-4 py-3">
          <p className="text-xs sm:text-sm text-white font-medium">{current.caption}</p>
        </div>
      )}

      {slides.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous slide"
            onClick={() => setIndex((prev) => (prev - 1 + slides.length) % slides.length)}
            className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-black/55 text-white flex items-center justify-center hover:bg-black/80 transition"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <button
            type="button"
            aria-label="Next slide"
            onClick={() => setIndex((prev) => (prev + 1) % slides.length)}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-black/55 text-white flex items-center justify-center hover:bg-black/80 transition"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
          <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Slide ${i + 1}`}
                onClick={() => setIndex(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === safeIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/55'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function ButtonBlock({ props, editable, menuItems = [], onAddToCart, isDarkSection }) {
  const navigate = useNavigate();
  const justify = JUSTIFY_CLASS[props.align] || JUSTIFY_CLASS.left;
  const sizeClass =
    props.size === 'sm'
      ? 'px-4 py-2 text-xs'
      : props.size === 'lg'
        ? 'px-6 py-3.5 text-sm sm:text-base'
        : 'px-5 py-2.5 text-sm';

  const variant = props.variant || 'solid';
  const btnStyle =
    variant === 'solid'
      ? {
          backgroundColor: 'var(--accent)',
          color: 'var(--accent-text, #FFFFFF)',
          border: '1px solid transparent'
        }
      : variant === 'outline'
        ? {
            backgroundColor: isDarkSection ? 'rgba(255,255,255,0.14)' : 'var(--card)',
            color: isDarkSection ? '#FFFFFF' : 'var(--ink)',
            border: isDarkSection ? '1px solid rgba(255,255,255,0.55)' : '1px solid rgba(20,17,15,0.22)'
          }
        : {
            backgroundColor: 'transparent',
            color: isDarkSection ? '#FFFFFF' : 'var(--accent)',
            border: '1px solid transparent'
          };

  const handleClick = () => {
    if (editable) return;
    switch (props.action) {
      case 'menu':
        navigate('/customer/order');
        break;
      case 'story':
        navigate('/customer/story');
        break;
      case 'track':
        navigate('/track-order');
        break;
      case 'reserve': {
        const el = document.getElementById('reserve');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
        break;
      }
      case 'add_dish': {
        const found = menuItems.find((m) => String(m.id) === String(props.dishId));
        if (found) onAddToCart?.(found);
        break;
      }
      case 'custom_url': {
        const url = String(props.customUrl || '').trim();
        if (url.startsWith('/')) navigate(url);
        else if (url.startsWith('http://') || url.startsWith('https://')) window.open(url, '_blank', 'noopener');
        break;
      }
      default:
        navigate('/customer/order');
    }
  };

  return (
    <div className={`h-full w-full flex items-center ${justify}`}>
      <button
        type="button"
        onClick={handleClick}
        className={`qsr-btn font-semibold cursor-pointer backdrop-blur-sm ${sizeClass}`}
        style={btnStyle}
      >
        {props.label || 'Order Now'}
      </button>
    </div>
  );
}

function QuoteBlock({ props, isDarkSection }) {
  const align = TEXT_ALIGN_CLASS[props.align] || TEXT_ALIGN_CLASS.left;
  return (
    <blockquote
      className={`h-full w-full flex flex-col justify-center gap-3 p-6 ${align}`}
      style={{
        backgroundColor: isDarkSection ? 'rgba(255,255,255,0.08)' : 'var(--card)',
        borderRadius: 'var(--r)',
        border: isDarkSection ? '1px solid rgba(255,255,255,0.16)' : '1px solid rgba(20,17,15,0.1)'
      }}
    >
      <p
        className="text-lg sm:text-xl leading-relaxed"
        style={{ fontFamily: 'var(--serif)', color: isDarkSection ? '#FFFFFF' : 'var(--ink)' }}
      >
        “{props.quote || 'Fresh ingredients and patient cooking.'}”
      </p>
      {(props.author || props.role) && (
        <footer className="text-xs sm:text-sm" style={{ color: isDarkSection ? 'rgba(255,255,255,0.75)' : 'var(--muted)' }}>
          <span className="font-semibold">{props.author}</span>
          {props.role ? ` — ${props.role}` : ''}
        </footer>
      )}
    </blockquote>
  );
}

function StatCardBlock({ props, isDarkSection }) {
  return (
    <div
      className="h-full w-full flex flex-col justify-center gap-1.5 p-5"
      style={{
        backgroundColor: isDarkSection ? 'rgba(255,255,255,0.08)' : 'var(--card)',
        borderRadius: 'var(--r)',
        border: isDarkSection ? '1px solid rgba(255,255,255,0.16)' : '1px solid rgba(20,17,15,0.1)'
      }}
    >
      <div
        className="text-2xl sm:text-3xl font-semibold tabular-nums"
        style={{ fontFamily: 'var(--serif)', color: isDarkSection ? '#FFFFFF' : 'var(--accent)' }}
      >
        {props.value || '100%'}
      </div>
      <div
        className="text-sm sm:text-base font-semibold"
        style={{ color: isDarkSection ? '#FFFFFF' : 'var(--ink)' }}
      >
        {props.heading || 'Highlight'}
      </div>
      {props.description && (
        <p className="text-xs sm:text-sm leading-relaxed" style={{ color: isDarkSection ? 'rgba(255,255,255,0.75)' : 'var(--muted)' }}>
          {props.description}
        </p>
      )}
    </div>
  );
}

function DividerBlock({ props, isDarkSection }) {
  return (
    <div className="h-full w-full flex items-center">
      {props.style !== 'space' && (
        <hr
          className="w-full border-0"
          style={{
            height: '1px',
            backgroundColor: isDarkSection ? 'rgba(255,255,255,0.22)' : 'rgba(20,17,15,0.12)'
          }}
        />
      )}
    </div>
  );
}

function DishSpotlightBlock({ props, menuItems = [], onAddToCart, editable }) {
  const dish = useMemo(() => {
    const found = menuItems.find((m) => String(m.id) === String(props.dishId));
    if (found) return found;
    return {
      id: props.dishId || 'spotlight-fallback',
      name: props.fallbackName || 'Signature Dish',
      price: Number(props.fallbackPrice) || 18.9,
      description: props.fallbackDesc || '',
      image_url: props.fallbackImage || ''
    };
  }, [menuItems, props]);

  const imgSrc = resolveMediaUrl(dish.image_url);

  return (
    <div
      className={`group qsr-card h-full w-full flex flex-col overflow-hidden ${props.floating ? 'shadow-2xl' : ''}`}
      style={{
        backgroundColor: 'var(--card)',
        color: 'var(--ink)'
      }}
    >
      <div className="relative flex-1 min-h-[140px] bg-stone-200 overflow-hidden">
        {imgSrc ? (
          <img
            src={imgSrc}
            alt={dish.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-stone-500 text-xs">No dish photo</div>
        )}
      </div>
      <div className="p-5 flex flex-col gap-2.5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base sm:text-lg font-semibold leading-snug" style={{ fontFamily: 'var(--serif)' }}>
            {dish.name}
          </h3>
          <span className="text-sm sm:text-base font-semibold tabular-nums shrink-0" style={{ color: 'var(--accent)' }}>
            RM {Number(dish.price || 0).toFixed(2)}
          </span>
        </div>
        {dish.description && (
          <p className="text-xs sm:text-sm line-clamp-2 leading-relaxed" style={{ color: 'var(--muted)' }}>
            {dish.description}
          </p>
        )}
        <button
          type="button"
          onClick={() => {
            if (!editable) onAddToCart?.(dish);
          }}
          className="qsr-btn mt-1 w-full py-2.5 px-4 text-sm font-semibold cursor-pointer"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-text, #FFFFFF)'
          }}
        >
          + {props.buttonLabel || 'Add to Order'}
        </button>
      </div>
    </div>
  );
}

function LiveMenuBlock({
  props,
  menuItems = [],
  cartLookup = {},
  onAddToCart,
  onDecrementItem,
  onOpenTasting,
  editable,
  isDarkSection
}) {
  const isJukeboxSplit = props.variant === 'jukebox_split';
  const allLabel = props.allLabel || 'All';
  const [selectedCategory, setSelectedCategory] = useState(props.categoryFilter || allLabel);
  const [search, setSearch] = useState('');
  const [activeDishId, setActiveDishId] = useState(null);

  const categories = useMemo(() => {
    const set = new Set([allLabel]);
    menuItems.forEach((item) => {
      if (item.category) set.add(item.category);
    });
    return Array.from(set);
  }, [menuItems, allLabel]);

  const filtered = useMemo(() => {
    const max = Math.max(1, Number(props.maxItems) || (isJukeboxSplit ? 24 : 12));
    return menuItems
      .filter((item) => {
        if (item.is_available === false) return false;
        if (selectedCategory !== allLabel && selectedCategory !== 'All' && item.category !== selectedCategory) {
          return false;
        }
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return (
            String(item.name || '').toLowerCase().includes(q) ||
            String(item.description || '').toLowerCase().includes(q)
          );
        }
        return true;
      })
      .slice(0, max);
  }, [menuItems, selectedCategory, allLabel, search, props.maxItems, isJukeboxSplit]);

  const activeDish = useMemo(() => {
    if (activeDishId) {
      const found = filtered.find((d) => String(d.id) === String(activeDishId));
      if (found) return found;
    }
    return filtered[0] || null;
  }, [filtered, activeDishId]);

  if (isJukeboxSplit) {
    return (
      <div id="menu-section" className="w-full bg-white text-[#141210]">
        {/* Full-width sticky dark category bar */}
        <div className="sticky top-[70px] z-30 bg-[#141210] border-b-2 border-[#E8A317]">
          <div className="max-w-[1320px] mx-auto px-6 py-3 flex items-center justify-between gap-5 overflow-x-auto">
            <div className="flex items-center gap-2">
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-5 py-2 rounded-[2px] font-extrabold text-[1.02rem] tracking-[0.1em] uppercase whitespace-nowrap transition cursor-pointer ${
                      active
                        ? 'bg-[#E8A317] text-[#141210]'
                        : 'text-[#FAF6EE]/75 hover:text-[#FAF6EE]'
                    }`}
                    style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
            <span className="hidden md:inline text-[0.84rem] text-[#FAF6EE]/75 whitespace-nowrap">
              Hover to preview · Click to customize
            </span>
          </div>
        </div>

        <div className="max-w-[1320px] mx-auto px-6 py-14 sm:py-20">
          {filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#141210]/70 bg-[#FAF6EE]">
              No dishes match this category yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr] gap-10 xl:gap-14 items-start">
              <div className="border-t-2 border-[#141210]">
                {filtered.map((dish) => {
                  const isActive = activeDish && String(activeDish.id) === String(dish.id);
                  return (
                    <div
                      key={dish.id}
                      onMouseEnter={() => setActiveDishId(dish.id)}
                      onClick={() => {
                        if (!editable) onOpenTasting?.(dish);
                      }}
                      className={`grid grid-cols-[1fr_auto] gap-4 items-center border-b border-[#141210]/15 py-5 px-3.5 cursor-pointer transition-all ${
                        isActive
                          ? 'bg-[#FAF6EE] pl-5 shadow-[inset_4px_0_0_#D93B18]'
                          : 'hover:bg-[#FAF6EE] hover:pl-5'
                      }`}
                    >
                      <div className="min-w-0">
                        {dish.category && (
                          <span
                            className="block font-bold text-[0.78rem] tracking-[0.12em] uppercase text-[#D93B18]"
                            style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
                          >
                            {dish.category}
                          </span>
                        )}
                        <div
                          className="font-extrabold text-[1.65rem] uppercase text-[#141210] leading-[1.05]"
                          style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
                        >
                          {dish.name}
                        </div>
                        {dish.description && (
                          <div className="text-[0.92rem] text-[#141210]/70 line-clamp-1 mt-1 max-w-[48ch]">
                            {dish.description}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <span
                          className="font-black text-[1.4rem] text-[#141210] tabular-nums"
                          style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
                        >
                          RM {Number(dish.price || 0).toFixed(2)}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!editable) onAddToCart?.(dish);
                          }}
                          className="border-[1.5px] border-[#141210] rounded-[2px] px-3 py-1.5 text-xs font-extrabold uppercase tracking-[0.08em] text-[#141210] hover:bg-[#D93B18] hover:border-[#D93B18] hover:text-white transition cursor-pointer"
                          style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
                        >
                          {props.actionLabel || '+ Add'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {activeDish && (
                <aside
                  aria-live="polite"
                  className="lg:sticky lg:top-[146px] bg-[#141210] text-[#FAF6EE] overflow-hidden"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#1E1B18]">
                    {activeDish.image_url ? (
                      <img
                        key={activeDish.id}
                        src={resolveMediaUrl(activeDish.image_url)}
                        alt={activeDish.name}
                        className="jukebox-stage-wipe w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-[#FAF6EE]/50">
                        Dish photo
                      </div>
                    )}
                  </div>
                  <div className="px-[26px] pt-6 pb-7">
                    <div
                      className="font-extrabold text-[0.84rem] tracking-[0.14em] uppercase text-[#E8A317]"
                      style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
                    >
                      {activeDish.category || 'House Favorite'}
                    </div>
                    <h3
                      className="font-black text-[2.2rem] uppercase leading-[0.98] mt-1.5 mb-2 text-[#FAF6EE]"
                      style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
                    >
                      {activeDish.name}
                    </h3>
                    {activeDish.description && (
                      <p className="text-[0.96rem] leading-[1.55] text-[#FAF6EE]/75 mb-5">
                        {activeDish.description}
                      </p>
                    )}
                    <div className="flex items-center justify-between gap-4">
                      <span
                        className="font-black text-[1.8rem] text-[#E8A317] tabular-nums"
                        style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
                      >
                        RM {Number(activeDish.price || 0).toFixed(2)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (!editable) onOpenTasting?.(activeDish);
                        }}
                        className="inline-flex items-center justify-center px-[26px] py-[13px] rounded-[3px] font-extrabold text-[1.05rem] tracking-[0.08em] uppercase bg-[#D93B18] hover:bg-[#B52F12] text-white transition cursor-pointer"
                        style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
                      >
                        {props.drawerCta || 'Customize & Order'}
                      </button>
                    </div>
                  </div>
                </aside>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  const colsClass =
    Number(props.columns) === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : Number(props.columns) === 4
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <div className="h-full w-full flex flex-col gap-4 overflow-y-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        {props.heading && (
          <h2
            className="text-2xl sm:text-3xl font-semibold tracking-tight"
            style={{ fontFamily: 'var(--serif)', color: isDarkSection ? '#FFFFFF' : 'var(--ink)' }}
          >
            {props.heading}
          </h2>
        )}
        {props.showSearch !== false && (
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search dishes..."
            className="w-full sm:w-64 px-3.5 py-2 text-sm border rounded-lg bg-white text-stone-900 border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900"
          />
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className="qsr-btn px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer"
              style={{
                backgroundColor: active ? 'var(--ink)' : 'var(--card)',
                color: active ? '#FFFFFF' : 'var(--ink)',
                border: active ? '1px solid transparent' : '1px solid rgba(20,17,15,0.14)'
              }}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div
          className="p-8 text-center text-sm"
          style={{
            backgroundColor: 'var(--card)',
            color: 'var(--muted)',
            borderRadius: 'var(--r)',
            border: '1px solid rgba(20,17,15,0.1)'
          }}
        >
          No dishes match this filter.
        </div>
      ) : props.cardStyle === 'compact_list' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((dish) => {
            const qty = cartLookup[dish.id] || 0;
            return (
              <div
                key={dish.id}
                className="flex items-center justify-between gap-3 p-3.5"
                style={{
                  backgroundColor: 'var(--card)',
                  color: 'var(--ink)',
                  borderRadius: 'var(--r)',
                  border: '1px solid rgba(20,17,15,0.1)'
                }}
              >
                <div className="min-w-0">
                  <div className="font-semibold text-sm truncate">{dish.name}</div>
                  <div className="text-xs tabular-nums mt-0.5" style={{ color: 'var(--accent)' }}>
                    RM {Number(dish.price || 0).toFixed(2)}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {qty > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => !editable && onDecrementItem?.(dish.id)}
                        className="w-7 h-7 rounded border border-stone-300 text-sm font-semibold hover:bg-stone-100"
                      >
                        -
                      </button>
                      <span className="w-5 text-center text-xs font-semibold tabular-nums">{qty}</span>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => !editable && onAddToCart?.(dish)}
                    className="px-2.5 h-7 text-xs font-medium cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent)',
                      color: 'var(--accent-text, #FFFFFF)',
                      borderRadius: 'var(--r)'
                    }}
                  >
                    + Add
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className={`grid ${colsClass} gap-5`}>
          {filtered.map((dish) => {
            const qty = cartLookup[dish.id] || 0;
            const img = resolveMediaUrl(dish.image_url);
            return (
              <div
                key={dish.id}
                className="group qsr-card flex flex-col overflow-hidden"
                style={{
                  backgroundColor: 'var(--card)',
                  color: 'var(--ink)'
                }}
              >
                <div className="relative h-48 bg-stone-200 overflow-hidden">
                  {img ? (
                    <img
                      src={img}
                      alt={dish.name}
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.07]"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-stone-500">
                      {dish.category || 'Dish'}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => !editable && onAddToCart?.(dish)}
                    className="absolute inset-x-0 bottom-0 py-2.5 px-3 text-xs font-bold uppercase tracking-wider text-center cursor-pointer translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out"
                    style={{
                      backgroundColor: 'var(--accent)',
                      color: 'var(--accent-text, #FFFFFF)'
                    }}
                  >
                    + Add · RM {Number(dish.price || 0).toFixed(2)}
                  </button>
                </div>
                <div className="p-4 sm:p-5 flex flex-col flex-1 justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-sm sm:text-base leading-snug">{dish.name}</h3>
                      <span className="text-sm font-semibold tabular-nums shrink-0" style={{ color: 'var(--accent)' }}>
                        RM {Number(dish.price || 0).toFixed(2)}
                      </span>
                    </div>
                    {dish.description && (
                      <p className="mt-1 text-xs line-clamp-2 leading-relaxed" style={{ color: 'var(--muted)' }}>
                        {dish.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    {qty > 0 ? (
                      <div className="flex items-center gap-2 w-full justify-between">
                        <button
                          type="button"
                          onClick={() => !editable && onDecrementItem?.(dish.id)}
                          className="qsr-btn w-8 h-8 border border-stone-300 font-semibold hover:bg-stone-100 cursor-pointer flex items-center justify-center"
                        >
                          −
                        </button>
                        <span className="text-sm font-semibold tabular-nums">{qty} in cart</span>
                        <button
                          type="button"
                          onClick={() => !editable && onAddToCart?.(dish)}
                          className="qsr-btn w-8 h-8 font-semibold cursor-pointer flex items-center justify-center"
                          style={{
                            backgroundColor: 'var(--accent)',
                            color: 'var(--accent-text, #FFFFFF)'
                          }}
                        >
                          +
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => !editable && onAddToCart?.(dish)}
                        className="qsr-btn w-full py-2.5 text-xs sm:text-sm font-semibold cursor-pointer"
                        style={{
                          backgroundColor: 'var(--accent)',
                          color: 'var(--accent-text, #FFFFFF)'
                        }}
                      >
                        + Add to Order
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function OrderMethodsBlock({ props, onSelectOrderMethod, editable, isDarkSection }) {
  const navigate = useNavigate();
  const methods = [
    {
      key: 'delivery',
      title: 'Delivery',
      note: props.deliveryNote || 'Fast local dispatch straight to your doorstep.',
      icon: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
          <path d="M5 17h14M5 17a2 2 0 1 0 4 0M15 17a2 2 0 1 0 4 0M5 17V7h9v10M14 10h4l2 3v4" />
        </svg>
      )
    },
    {
      key: 'pickup',
      title: 'Self-Pickup',
      note: props.pickupNote || 'Order ahead and collect hot at the counter.',
      icon: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
          <path d="M6 8h12l-1 12H7L6 8zM9 8V6a3 3 0 0 1 6 0v2" />
        </svg>
      )
    },
    {
      key: 'dine-in',
      title: 'Dine-In',
      note: props.dineInNote || 'Browse on your phone and order from your table.',
      icon: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
          <path d="M4 11h16M6 11v7M18 11v7M9 11V7h6v4" />
        </svg>
      )
    }
  ];

  return (
    <div className="h-full w-full flex flex-col justify-center gap-4">
      {props.heading && (
        <h2
          className="text-2xl sm:text-3xl font-semibold tracking-tight"
          style={{ fontFamily: 'var(--serif)', color: isDarkSection ? '#FFFFFF' : 'var(--ink)' }}
        >
          {props.heading}
        </h2>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {methods.map((m) => (
          <button
            key={m.key}
            type="button"
            onClick={() => {
              if (editable) return;
              onSelectOrderMethod?.(m.key);
              navigate('/customer/order');
            }}
            className="qsr-card text-left p-5 flex flex-col gap-2.5 cursor-pointer"
            style={{
              backgroundColor: 'var(--card)',
              color: 'var(--ink)'
            }}
          >
            <div
              className="w-9 h-9 flex items-center justify-center"
              style={{
                backgroundColor: 'var(--ground)',
                color: 'var(--accent)',
                borderRadius: 'var(--r)'
              }}
            >
              {m.icon}
            </div>
            <div className="font-semibold text-base">{m.title}</div>
            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
              {m.note}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}

function ReservationFormBlock({ props, onNotify, editable }) {
  const [form, setForm] = useState({
    guests: '4',
    date: new Date().toISOString().slice(0, 10),
    time: '19:30',
    name: '',
    phone: ''
  });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editable) return;
    if (!form.name.trim() || !form.phone.trim()) {
      onNotify?.('Please enter your name and phone number.');
      return;
    }
    setSubmitted(true);
    onNotify?.(`Table request received for ${form.guests} guests on ${form.date} at ${form.time}.`);
  };

  return (
    <div
      id="reserve"
      className="qsr-card h-full w-full p-6 sm:p-8 flex flex-col justify-center gap-5"
      style={{
        backgroundColor: 'var(--card)',
        color: 'var(--ink)'
      }}
    >
      <div>
        <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight" style={{ fontFamily: 'var(--serif)' }}>
          {props.heading || 'Reserve a table'}
        </h2>
        {props.subtitle && (
          <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>
            {props.subtitle}
          </p>
        )}
      </div>

      {submitted ? (
        <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-center justify-between gap-4">
          <span>
            Confirmed request for <strong>{form.name}</strong> ({form.guests} guests · {form.date} at {form.time}).
          </span>
          <button
            type="button"
            onClick={() => setSubmitted(false)}
            className="text-xs font-semibold underline shrink-0"
          >
            Modify
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <label className="flex flex-col gap-1 text-xs font-medium" style={{ color: 'var(--muted)' }}>
            Guests
            <select
              value={form.guests}
              onChange={(e) => setForm((f) => ({ ...f, guests: e.target.value }))}
              className="px-3 py-2 text-sm border border-stone-300 rounded bg-white text-stone-900"
            >
              {['2', '4', '6', '8', '10+'].map((g) => (
                <option key={g} value={g}>
                  {g} Guests
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium" style={{ color: 'var(--muted)' }}>
            Date
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              className="px-3 py-2 text-sm border border-stone-300 rounded bg-white text-stone-900 tabular-nums"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium" style={{ color: 'var(--muted)' }}>
            Time
            <select
              value={form.time}
              onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
              className="px-3 py-2 text-sm border border-stone-300 rounded bg-white text-stone-900 tabular-nums"
            >
              {['12:00', '13:00', '18:30', '19:30', '20:30'].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium" style={{ color: 'var(--muted)' }}>
            Name
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Your name"
              className="px-3 py-2 text-sm border border-stone-300 rounded bg-white text-stone-900"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium" style={{ color: 'var(--muted)' }}>
            Phone
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              placeholder="012-345 6789"
              className="px-3 py-2 text-sm border border-stone-300 rounded bg-white text-stone-900 tabular-nums"
            />
          </label>
          <div className="sm:col-span-2 lg:col-span-5 flex justify-end pt-1">
            <button
              type="submit"
              className="qsr-btn px-6 py-2.5 text-sm font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-text, #FFFFFF)'
              }}
            >
              Request Table
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function HoursLocationBlock({ props, branches = [] }) {
  const hours = Array.isArray(props.hours) ? props.hours : [];
  const primaryBranch = branches[0] || {
    name: 'Maleq Cuisine Main Kitchen',
    address: 'Kampung Baru / Campus District',
    phone: '+60 12-345 6789'
  };

  return (
    <div
      className="qsr-card h-full w-full p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-6 items-start"
      style={{
        backgroundColor: 'var(--card)',
        color: 'var(--ink)'
      }}
    >
      <div className="flex flex-col gap-3">
        <h2 className="text-2xl font-semibold tracking-tight" style={{ fontFamily: 'var(--serif)' }}>
          {props.heading || 'Visit us'}
        </h2>
        <div className="divide-y divide-stone-200/80 text-sm">
          {hours.map((row, idx) => (
            <div key={idx} className="py-2 flex items-center justify-between gap-4">
              <span className="font-medium">{row.day}</span>
              <span className="tabular-nums" style={{ color: 'var(--muted)' }}>
                {row.time}
              </span>
            </div>
          ))}
        </div>
        {props.note && (
          <p className="text-xs leading-relaxed" style={{ color: 'var(--muted)' }}>
            {props.note}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3 md:pl-4">
        <h3 className="text-lg font-semibold" style={{ fontFamily: 'var(--serif)' }}>
          {primaryBranch.name}
        </h3>
        {primaryBranch.address && (
          <p className="text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
            {primaryBranch.address}
          </p>
        )}
        {primaryBranch.phone && (
          <p className="text-sm font-medium tabular-nums">{primaryBranch.phone}</p>
        )}
      </div>
    </div>
  );
}

function AnnouncementBlock({ props, editable }) {
  const navigate = useNavigate();
  const handleAction = () => {
    if (editable) return;
    if (props.linkAction === 'story') navigate('/customer/story');
    else if (props.linkAction === 'track') navigate('/track-order');
    else navigate('/customer/order');
  };

  return (
    <div
      className="h-full w-full px-4 py-2.5 flex items-center justify-between gap-4 text-xs sm:text-sm"
      style={{
        backgroundColor: 'var(--card)',
        color: 'var(--ink)',
        borderRadius: 'var(--r)',
        border: '1px solid rgba(20,17,15,0.1)'
      }}
    >
      <span className="font-medium truncate">{props.message || 'Open daily until 10:00 PM.'}</span>
      {props.linkLabel && (
        <button
          type="button"
          onClick={handleAction}
          className="font-semibold underline underline-offset-2 shrink-0 cursor-pointer"
          style={{ color: 'var(--accent)' }}
        >
          {props.linkLabel}
        </button>
      )}
    </div>
  );
}

function MarqueeBlock({ props }) {
  const items =
    Array.isArray(props.items) && props.items.length > 0
      ? props.items
      : [
          'Cooked Fresh to Order',
          'Dine-In · Pickup · Delivery',
          'House-Ground Sambals',
          'Open Daily Until 10 PM',
          'Family Friendly Dining'
        ];
  const tone = props.tone || 'accent';
  const wrapStyle =
    tone === 'dark'
      ? { backgroundColor: '#14110F', color: '#FAF8F5' }
      : tone === 'soft'
        ? { backgroundColor: 'var(--card)', color: 'var(--ink)', border: '1px solid rgba(20,17,15,0.08)' }
        : { backgroundColor: 'var(--accent)', color: 'var(--accent-text, #FFFFFF)' };

  const loopItems = [...items, ...items];

  return (
    <div
      className="bubbly-marquee-wrap h-full w-full flex items-center rounded-full py-3.5 shadow-sm"
      style={wrapStyle}
    >
      <div className="bubbly-marquee-track flex items-center gap-8 whitespace-nowrap px-4">
        {loopItems.map((text, idx) => (
          <span key={idx} className="inline-flex items-center gap-8 text-xs sm:text-sm font-semibold tracking-wide">
            <span>{text}</span>
            <span className="w-1.5 h-1.5 rounded-full opacity-60 bg-current" aria-hidden="true" />
          </span>
        ))}
      </div>
    </div>
  );
}

function BentoShowcaseBlock({ props, menuItems = [], onAddToCart, editable }) {
  const navigate = useNavigate();
  const featuredDish = useMemo(() => {
    const found = menuItems.find((m) => String(m.id) === String(props.dishId));
    if (found) return found;
    return {
      id: props.dishId || 'bento-fallback',
      name: props.fallbackDishName || 'Nasi Lemak Ayam Berempah',
      price: Number(props.fallbackDishPrice) || 18.9,
      image_url: props.fallbackDishImage || ''
    };
  }, [menuItems, props]);

  const storyImg = resolveMediaUrl(props.storyImage);
  const dishImg = resolveMediaUrl(featuredDish.image_url);

  const scrollToReserve = () => {
    if (editable) return;
    const el = document.getElementById('reserve');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
    else navigate('/customer/order');
  };

  return (
    <div className="h-full w-full grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left: Bold Full-Height Signature Dish Promo Card */}
      <div
        className="group qsr-card lg:col-span-7 relative overflow-hidden min-h-[360px] flex flex-col justify-end p-6 sm:p-8 bg-[#14110F] text-white"
      >
        {dishImg && (
          <img
            src={dishImg}
            alt={featuredDish.name}
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.07]"
            loading="lazy"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <span
              className="inline-flex self-start px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text, #FFFFFF)' }}
            >
              House Favorite
            </span>
            <h3 className="text-2xl sm:text-3xl font-semibold leading-tight" style={{ fontFamily: 'var(--serif)' }}>
              {featuredDish.name}
            </h3>
            <div className="text-lg font-bold tabular-nums text-white/95">
              RM {Number(featuredDish.price || 0).toFixed(2)}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!editable) onAddToCart?.(featuredDish);
            }}
            className="qsr-btn px-6 py-3 text-sm font-semibold cursor-pointer shrink-0 shadow-lg"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-text, #FFFFFF)'
            }}
          >
            + {props.dishButtonLabel || 'Add to Order'}
          </button>
        </div>
      </div>

      {/* Right Stacked: Chef's Story + Instant Table Booking CTA */}
      <div className="lg:col-span-5 flex flex-col gap-5">
        <div
          className="group qsr-card relative overflow-hidden flex-1 min-h-[200px] flex flex-col justify-end p-6 cursor-pointer bg-[#14110F] text-white"
          onClick={() => {
            if (!editable) navigate('/customer/story');
          }}
        >
          {storyImg && (
            <img
              src={storyImg}
              alt={props.storyTitle || 'Our kitchen story'}
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.07]"
              loading="lazy"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/10" />
          <div className="relative z-10 flex flex-col gap-2">
            <h3 className="text-xl sm:text-2xl font-semibold leading-snug" style={{ fontFamily: 'var(--serif)' }}>
              {props.storyTitle || 'Started at a single family stove'}
            </h3>
            <p className="text-xs sm:text-sm text-white/85 line-clamp-2 leading-relaxed">
              {props.storyBody || 'Stone-ground aromatics, patient simmering, and generous plates made for sharing.'}
            </p>
            <div className="pt-1">
              <span className="qsr-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-white text-stone-900">
                {props.storyButtonLabel || 'Read Our Story'}
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                  <path d="M5 12h14M13 5l7 7-7 7" />
                </svg>
              </span>
            </div>
          </div>
        </div>

        <div
          className="qsr-card p-6 flex items-center justify-between gap-4"
          style={{
            backgroundColor: 'var(--ink)',
            color: '#FFFFFF'
          }}
        >
          <div className="flex flex-col gap-1">
            <h3 className="text-lg sm:text-xl font-semibold" style={{ fontFamily: 'var(--serif)' }}>
              {props.orderHeading || 'Reserve a Table'}
            </h3>
            <p className="text-xs sm:text-sm text-white/75 line-clamp-2">
              {props.orderNote || 'Book ahead for family dinners and group lunches.'}
            </p>
          </div>
          <button
            type="button"
            onClick={scrollToReserve}
            className="qsr-btn px-4 py-2.5 text-xs sm:text-sm font-semibold shrink-0 cursor-pointer"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-text, #FFFFFF)'
            }}
          >
            Book Now
          </button>
        </div>
      </div>
    </div>
  );
}

function KitchenStripBlock({ props }) {
  const items = Array.isArray(props.items) && props.items.length > 0 ? props.items : [];
  const loopItems = items.length > 0 ? [...items, ...items] : [];

  return (
    <div className="w-full overflow-hidden">
      <div className="max-w-[1320px] mx-auto px-6 mb-8">
        <span
          className="block font-extrabold text-[0.95rem] tracking-[0.16em] uppercase text-[#D93B18]"
          style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
        >
          {props.eyebrow || 'Fresh off the burner'}
        </span>
        <h2
          className="font-black uppercase text-[clamp(2.6rem,5.2vw,4.4rem)] leading-[0.92] tracking-[-0.015em] text-[#141210] mt-1"
          style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
        >
          {props.heading || 'FROM THE KITCHEN'}
        </h2>
      </div>

      <div className="kitchen-drift-viewport w-full overflow-hidden">
        <div className="kitchen-drift-track flex gap-5">
          {loopItems.map((item, idx) => (
            <figure
              key={`${idx}-${item.caption || 'kitchen'}`}
              className="flex-none w-[calc((min(1320px,100vw-48px)-40px)/3)] min-w-[260px] flex flex-col"
            >
              <div className="aspect-[4/5] w-full rounded-[12px] overflow-hidden bg-[#1E1B18]">
                <img
                  src={resolveMediaUrl(item.image)}
                  alt={item.caption || 'Kitchen dish'}
                  className="w-full h-full object-cover transition-transform duration-700 hover:scale-[1.04]"
                  loading="lazy"
                />
              </div>
              {item.caption && (
                <figcaption className="text-sm text-[#141210]/70 mt-2.5 font-medium tracking-[0.04em]">
                  {item.caption}
                </figcaption>
              )}
            </figure>
          ))}
        </div>
      </div>
    </div>
  );
}

function AmbienceStripBlock({ props, onOpenReservation, editable }) {
  const { navigateWithMelt } = usePageTransition();
  const imgs = Array.isArray(props.images) ? props.images : [];
  const spans = ['lg:col-span-5', 'lg:col-span-4', 'lg:col-span-3'];

  return (
    <div className="max-w-[1320px] mx-auto px-6 text-[#FAF6EE]">
      <span
        className="block font-extrabold text-[0.95rem] tracking-[0.16em] uppercase text-[#E8A317]"
        style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
      >
        {props.eyebrow || 'Late-night energy · Kampung Baru spirit'}
      </span>
      <h2
        className="font-black uppercase text-[clamp(2.6rem,5.2vw,4.4rem)] leading-[0.92] tracking-[-0.015em] text-[#FAF6EE] mt-2.5 max-w-[14ch]"
        style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
      >
        {props.heading || 'Pull up a table.'}
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 mt-9">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`${spans[i]} aspect-[16/11] overflow-hidden bg-[#1E1B18]`}>
            {imgs[i] && (
              <img
                src={resolveMediaUrl(imgs[i])}
                alt={i === 0 ? 'Maleq feast table' : i === 1 ? 'Freshly plated noodles' : 'Cold pulled tea'}
                className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                loading="lazy"
              />
            )}
          </div>
        ))}
      </div>

      <div className="border-t border-[#FAF6EE]/15 mt-8 pt-7 flex flex-wrap items-center justify-between gap-5">
        <p className="max-w-[560px] text-[1.05rem] leading-[1.55] text-[#FAF6EE]/75">
          {props.subtitle || 'Hot steam. Crisp chicken. Good company.'}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (!editable) navigateWithMelt('/customer/story');
            }}
            className="inline-flex items-center justify-center px-[26px] py-[13px] rounded-[3px] font-extrabold text-[1.05rem] tracking-[0.08em] uppercase bg-[#E8A317] hover:bg-[#F2B22B] text-[#141210] transition cursor-pointer"
            style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
          >
            {props.primaryCta || 'Read Our Story'}
          </button>
          <button
            type="button"
            onClick={() => {
              if (!editable) onOpenReservation?.();
            }}
            className="inline-flex items-center justify-center px-[26px] py-[13px] rounded-[3px] font-extrabold text-[1.05rem] tracking-[0.08em] uppercase border-2 border-[#FAF6EE]/70 text-[#FAF6EE] hover:border-[#FAF6EE] hover:bg-[#FAF6EE]/10 transition cursor-pointer"
            style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
          >
            {props.secondaryCta || 'Reserve a Table'}
          </button>
        </div>
      </div>
    </div>
  );
}

function StoryNoteBlock({ props, onOpenReservation, editable }) {
  const { navigateWithMelt } = usePageTransition();

  return (
    <div className="max-w-[1320px] mx-auto px-6 text-center">
      <blockquote
        className="italic font-normal text-[clamp(1.75rem,3.4vw,2.85rem)] leading-[1.32] text-[#261E18] max-w-[24ch] mx-auto mb-5"
        style={{ fontFamily: "'Source Serif 4', Georgia, serif" }}
      >
        “{props.quote || 'We don’t cook to impress from afar. We cook so you finish your plate and think of home.'}”
      </blockquote>
      {props.attribution && (
        <p className="text-[0.96rem] text-[#75685C] mb-9">
          {props.attribution}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-center gap-3.5">
        <button
          type="button"
          onClick={() => {
            if (!editable) navigateWithMelt('/customer/dashboard');
          }}
          className="px-[26px] py-[13px] rounded-[3px] text-[0.96rem] font-semibold bg-[#B8431B] hover:bg-[#9C3715] text-[#FBF7F0] transition cursor-pointer"
        >
          {props.primaryCta || 'Explore the Menu'}
        </button>
        <button
          type="button"
          onClick={() => {
            if (!editable) onOpenReservation?.();
          }}
          className="px-[26px] py-[13px] rounded-[3px] text-[0.96rem] font-semibold border-[1.5px] border-[#261E18] text-[#261E18] hover:bg-[#261E18] hover:text-[#FBF7F0] transition cursor-pointer"
        >
          {props.secondaryCta || 'Reserve a Table'}
        </button>
      </div>
    </div>
  );
}

function StoreFooterBlock({ props, onOpenReservation, editable }) {
  const navigate = useNavigate();
  const { navigateWithMelt } = usePageTransition();
  const isWalnut = props.tone === 'walnut';
  const bg = isWalnut ? '#261E18' : '#141210';

  return (
    <footer
      className="store-footer block w-full text-[#FAF6EE] pt-16 pb-9 px-0"
      style={{ backgroundColor: bg }}
    >
      <div className="max-w-[1320px] mx-auto px-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.1fr] gap-9 mb-10">
          <div>
            <div className="flex items-center gap-3 mb-3.5">
              <span className="w-[46px] h-[46px] rounded-full overflow-hidden border-2 border-[#E8A317] shadow-[0_0_0_2px_rgba(217,59,24,0.55)] bg-[#FAF6EE] shrink-0">
                <img
                  src={logoMain}
                  alt={props.brandName || 'Nasi Kukus Maleq'}
                  className="w-full h-full object-cover"
                />
              </span>
              <span className="flex flex-col leading-none">
                <span
                  className="font-black text-[1.35rem] uppercase tracking-[0.04em] text-[#FAF6EE]"
                  style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
                >
                  {props.brandName || 'Nasi Kukus Maleq'}
                </span>
                <span className="text-[0.7rem] font-semibold tracking-[0.14em] uppercase text-[#E8A317] mt-0.5">
                  Good times. Hot plates.
                </span>
              </span>
            </div>
            <p className="text-[0.94rem] leading-[1.6] text-[#FAF6EE]/75 max-w-[34ch]">
              {props.tagline || 'Steamed rice, crisp spiced chicken, wok noodles, and cold pulled tea — crafted fresh in the heart of Kuala Lumpur.'}
            </p>
          </div>

          <div>
            <h4
              className="font-extrabold text-[1.05rem] tracking-[0.12em] uppercase text-[#E8A317] mb-3.5"
              style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
            >
              EXPLORE
            </h4>
            <ul className="list-none flex flex-col gap-2 text-[0.94rem] text-[#FAF6EE]/75">
              <li>
                <button type="button" onClick={() => !editable && navigateWithMelt('/customer/dashboard')} className="hover:text-[#FAF6EE] transition cursor-pointer">
                  Home
                </button>
              </li>
              <li>
                <button type="button" onClick={() => !editable && navigateWithMelt('/customer/story')} className="hover:text-[#FAF6EE] transition cursor-pointer">
                  Our Story
                </button>
              </li>
              <li>
                <button type="button" onClick={() => !editable && onOpenReservation?.()} className="hover:text-[#FAF6EE] transition cursor-pointer">
                  Reserve a Table
                </button>
              </li>
              <li>
                <button type="button" onClick={() => !editable && navigate('/track-order')} className="hover:text-[#FAF6EE] transition cursor-pointer">
                  Track Order
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4
              className="font-extrabold text-[1.05rem] tracking-[0.12em] uppercase text-[#E8A317] mb-3.5"
              style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
            >
              HOURS
            </h4>
            <ul className="list-none flex flex-col gap-2 text-[0.94rem] text-[#FAF6EE]/75">
              <li>{props.hours || 'Mon – Thu: 11:00 – 22:00'}</li>
              <li>Fri – Sun: 11:00 – 23:30</li>
              <li>Friday Break: 12:30 – 14:15</li>
            </ul>
          </div>

          <div>
            <h4
              className="font-extrabold text-[1.05rem] tracking-[0.12em] uppercase text-[#E8A317] mb-3.5"
              style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
            >
              VISIT
            </h4>
            <ul className="list-none flex flex-col gap-2 text-[0.94rem] text-[#FAF6EE]/75">
              <li>{props.address || 'No. 28, Jalan Raja Muda Abdul Aziz'}</li>
              <li>50300 Kuala Lumpur</li>
              <li className="tabular-nums">{props.phone || '+60 3-2694 8812'}</li>
              <li>hello@maleqcuisine.my</li>
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap justify-between gap-3 pt-5 border-t border-[#FAF6EE]/15 text-[0.85rem] text-[#FAF6EE]/75">
          <span>{props.copyright || '© 2026 Maleq Cuisine Sdn. Bhd. All rights reserved.'}</span>
          <span>Nasi Kukus Maleq · Kuala Lumpur</span>
        </div>
      </div>
    </footer>
  );
}

function StoryHeroBlock({ props }) {
  const imgSrc = resolveMediaUrl(props.image);
  return (
    <div className="max-w-[1320px] mx-auto px-6">
      <div className="aspect-[16/9] w-full overflow-hidden bg-[#F3EAE0]">
        {imgSrc && (
          <img
            src={imgSrc}
            alt={props.title || 'Kitchen story'}
            className="w-full h-full object-cover"
          />
        )}
      </div>
      <div className="mt-10 sm:mt-14 max-w-[740px]">
        <span className="block text-[0.82rem] font-semibold tracking-[0.16em] uppercase text-[#B8431B] mb-4">
          {props.eyebrow || 'Our Story · Nasi Kukus Maleq'}
        </span>
        <h1
          className="font-medium text-[clamp(2.5rem,5.4vw,4.4rem)] leading-[1.08] tracking-[-0.02em] text-[#261E18] mb-5"
          style={{ fontFamily: "'Source Serif 4', Georgia, serif" }}
        >
          {props.title || 'Before it was a restaurant, it was home.'}
        </h1>
        {props.subtitle && (
          <p className="text-[clamp(1.06rem,1.6vw,1.24rem)] leading-[1.65] text-[#75685C] max-w-[52ch]">
            {props.subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

function StoryChapterBlock({ props, menuItems = [], onAddToCart, onOpenTasting, editable }) {
  const imgSrc = resolveMediaUrl(props.image);
  const imgRight = props.imageSide === 'right';
  const pairedDish = useMemo(() => {
    const targetId = props.pairedDishId || props.dishId;
    const found = menuItems.find((m) => String(m.id) === String(targetId));
    if (found) return found;
    return {
      id: targetId || 'chapter-dish-fallback',
      name: props.fallbackDishName || 'Nasi Lemak Ayam Berempah',
      price: Number(props.fallbackDishPrice) || 18.9,
      image_url: props.image || ''
    };
  }, [menuItems, props]);

  return (
    <div className="max-w-[1320px] mx-auto px-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-20 items-center">
        <div
          className={`aspect-[4/3] rounded-[6px] overflow-hidden bg-[#F3EAE0] ${
            imgRight ? 'md:order-2' : 'md:order-1'
          }`}
        >
          {imgSrc ? (
            <img
              src={imgSrc}
              alt={props.title || 'Story chapter'}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs text-[#75685C]">Chapter photo</div>
          )}
        </div>
        <div className={imgRight ? 'md:order-1' : 'md:order-2'}>
          <h2
            className="text-[clamp(1.9rem,3.2vw,2.75rem)] font-medium leading-[1.15] text-[#261E18] mb-4"
            style={{ fontFamily: "'Source Serif 4', Georgia, serif" }}
          >
            {props.title || 'Three hours at a low flame'}
          </h2>
          <p className="text-[1.04rem] leading-[1.72] text-[#75685C] max-w-[44ch] mb-6 whitespace-pre-line">
            {props.body}
          </p>
          <button
            type="button"
            onClick={() => {
              if (editable) return;
              if (onOpenTasting) onOpenTasting(pairedDish);
              else onAddToCart?.(pairedDish);
            }}
            className="inline-flex items-center gap-1.5 text-[0.96rem] font-semibold text-[#B8431B] border-b border-[#B8431B]/35 hover:border-[#B8431B] pb-0.5 transition cursor-pointer"
          >
            {props.ctaLabel || 'Order this dish →'}
          </button>
        </div>
      </div>
    </div>
  );
}

function KitchenTimelineBlock({ props, editable }) {
  const navigate = useNavigate();
  const slots = Array.isArray(props.slots) && props.slots.length > 0 ? props.slots : [];
  const [activeIdx, setActiveIdx] = useState(0);
  const safeIdx = slots.length > 0 ? activeIdx % slots.length : 0;
  const activeSlot = slots[safeIdx];

  return (
    <div
      className="qsr-card h-full w-full p-6 sm:p-8 flex flex-col gap-6"
      style={{
        backgroundColor: 'var(--card)',
        color: 'var(--ink)'
      }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight" style={{ fontFamily: 'var(--serif)' }}>
          {props.heading || 'A day inside our kitchen'}
        </h2>
        <div className="flex flex-wrap gap-2">
          {slots.map((slot, idx) => {
            const active = idx === safeIdx;
            return (
              <button
                key={slot.time || idx}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className="qsr-btn px-4 py-2 text-xs sm:text-sm font-semibold tabular-nums cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--ink)' : 'var(--ground)',
                  color: active ? '#FFFFFF' : 'var(--ink)'
                }}
              >
                {slot.time}
              </button>
            );
          })}
        </div>
      </div>

      {activeSlot && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center flex-1">
          <div className="md:col-span-6 h-56 sm:h-64 rounded-2xl overflow-hidden bg-stone-200">
            {activeSlot.image ? (
              <img
                key={activeSlot.time}
                src={resolveMediaUrl(activeSlot.image)}
                alt={activeSlot.title}
                className="w-full h-full object-cover transition-opacity duration-300"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-stone-500">Kitchen photo</div>
            )}
          </div>
          <div className="md:col-span-6 flex flex-col gap-3">
            <div className="text-sm font-semibold tabular-nums" style={{ color: 'var(--accent)' }}>
              {activeSlot.time}
            </div>
            <h3 className="text-xl sm:text-2xl font-semibold" style={{ fontFamily: 'var(--serif)' }}>
              {activeSlot.title}
            </h3>
            <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--muted)' }}>
              {activeSlot.description}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  if (!editable) navigate('/customer/order');
                }}
                className="qsr-btn px-5 py-2.5 text-sm font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-text, #FFFFFF)'
                }}
              >
                {props.ctaLabel || 'Order from Today’s Kitchen'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CanvasBlockRenderer({
  block,
  editable = false,
  isDarkSection = false,
  menuItems = [],
  branches = [],
  slideshowImages = [],
  cartLookup = {},
  onAddToCart,
  onDecrementItem,
  onOpenTasting,
  onOpenReservation,
  onSelectOrderMethod,
  onNotify,
  onInlineChange
}) {
  if (!block) return null;
  const props = block.props || {};

  switch (block.type) {
    case 'heading_text':
      return (
        <HeadingTextBlock
          props={props}
          editable={editable}
          onInlineChange={onInlineChange}
          isDarkSection={isDarkSection}
        />
      );
    case 'image':
      return <ImageBlock props={props} editable={editable} />;
    case 'slideshow':
      return (
        <SlideshowBlock
          props={props}
          slideshowImages={slideshowImages}
          onSelectOrderMethod={onSelectOrderMethod}
          editable={editable}
        />
      );
    case 'button':
      return (
        <ButtonBlock
          props={props}
          editable={editable}
          menuItems={menuItems}
          onAddToCart={onAddToCart}
          isDarkSection={isDarkSection}
        />
      );
    case 'quote':
      return <QuoteBlock props={props} isDarkSection={isDarkSection} />;
    case 'stat_card':
      return <StatCardBlock props={props} isDarkSection={isDarkSection} />;
    case 'divider':
      return <DividerBlock props={props} isDarkSection={isDarkSection} />;
    case 'dish_spotlight':
      return (
        <DishSpotlightBlock
          props={props}
          menuItems={menuItems}
          onAddToCart={onAddToCart}
          editable={editable}
        />
      );
    case 'live_menu':
      return (
        <LiveMenuBlock
          props={props}
          menuItems={menuItems}
          cartLookup={cartLookup}
          onAddToCart={onAddToCart}
          onDecrementItem={onDecrementItem}
          onOpenTasting={onOpenTasting}
          editable={editable}
          isDarkSection={isDarkSection}
        />
      );
    case 'order_methods':
      return (
        <OrderMethodsBlock
          props={props}
          onSelectOrderMethod={onSelectOrderMethod}
          editable={editable}
          isDarkSection={isDarkSection}
        />
      );
    case 'reservation_form':
      return <ReservationFormBlock props={props} onNotify={onNotify} editable={editable} />;
    case 'hours_location':
      return <HoursLocationBlock props={props} branches={branches} />;
    case 'announcement':
      return <AnnouncementBlock props={props} editable={editable} />;
    case 'marquee':
      return <MarqueeBlock props={props} />;
    case 'bento_showcase':
      return (
        <BentoShowcaseBlock
          props={props}
          menuItems={menuItems}
          onAddToCart={onAddToCart}
          onSelectOrderMethod={onSelectOrderMethod}
          editable={editable}
        />
      );
    case 'kitchen_strip':
      return <KitchenStripBlock props={props} />;
    case 'ambience_strip':
      return <AmbienceStripBlock props={props} onOpenReservation={onOpenReservation} editable={editable} />;
    case 'story_note':
      return <StoryNoteBlock props={props} onOpenReservation={onOpenReservation} editable={editable} />;
    case 'store_footer':
      return <StoreFooterBlock props={props} onOpenReservation={onOpenReservation} editable={editable} />;
    case 'story_hero':
      return <StoryHeroBlock props={props} />;
    case 'story_chapter':
      return (
        <StoryChapterBlock
          props={props}
          menuItems={menuItems}
          onAddToCart={onAddToCart}
          onOpenTasting={onOpenTasting}
          editable={editable}
        />
      );
    case 'kitchen_timeline':
      return <KitchenTimelineBlock props={props} editable={editable} />;
    default:
      return null;
  }
}
