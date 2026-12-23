import food1 from '../assets/food1.jpg';
import food2 from '../assets/food2.jpeg';
import food3 from '../assets/food3.jpeg';
import food4 from '../assets/food4.jpeg';
import food5 from '../assets/food5.jpeg';

export const ALLOWED_BRAND_TOKEN_KEYS = [
  'bg',
  'surface',
  'ink',
  'muted',
  'accent',
  'accentText',
  'headerBg',
  'headerInk',
  'fontHeading',
  'fontBody',
  'radius',
  'maxWidth',
  'sectionGap'
];

export const DEFAULT_BRAND_TOKENS = {
  bg: '#FAF6EE',
  surface: '#FFFFFF',
  ink: '#141210',
  muted: '#6E655E',
  accent: '#D93B18',
  accentText: '#FFFFFF',
  headerBg: '#141210',
  headerInk: '#FAF6EE',
  fontHeading: 'barlow',
  fontBody: 'dm',
  radius: 12,
  maxWidth: 1280,
  sectionGap: 0
};

export const FONT_OPTIONS = {
  barlow: {
    label: 'Barlow Condensed',
    stack: "'Barlow Condensed', system-ui, -apple-system, sans-serif"
  },
  dm: {
    label: 'DM Sans',
    stack: "'DM Sans', system-ui, -apple-system, BlinkMacSystemFont, sans-serif"
  },
  sans: {
    label: 'Clean Sans',
    stack: "'Public Sans', system-ui, -apple-system, BlinkMacSystemFont, sans-serif"
  },
  serif: {
    label: 'Editorial Serif',
    stack: "'Source Serif 4', Georgia, 'Times New Roman', serif"
  },
  geometric: {
    label: 'System Geometric',
    stack: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
  },
  mono: {
    label: 'Technical Mono',
    stack: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
  }
};

export const ALLOWED_BLOCK_TYPES = [
  'heading_text',
  'image',
  'slideshow',
  'button',
  'quote',
  'stat_card',
  'divider',
  'dish_spotlight',
  'live_menu',
  'order_methods',
  'reservation_form',
  'hours_location',
  'announcement',
  'marquee',
  'bento_showcase',
  'kitchen_strip',
  'ambience_strip',
  'story_hero',
  'story_chapter',
  'story_note',
  'kitchen_timeline',
  'store_footer'
];

export const makeId = (prefix = 'blk') =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001';

export const resolveMediaUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http') || path.startsWith('data:') || path.startsWith('blob:')) return path;
  if (path.startsWith('/uploads/')) return `${API_BASE}${path}`;
  return path;
};

function parseHexToRgb(hex) {
  if (typeof hex !== 'string') return null;
  const cleaned = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(cleaned)) return null;
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16)
  };
}

function relativeLuminance({ r, g, b }) {
  const toLinear = (channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getContrastRatio(hex1, hex2) {
  const c1 = parseHexToRgb(hex1);
  const c2 = parseHexToRgb(hex2);
  if (!c1 || !c2) return null;
  const l1 = relativeLuminance(c1);
  const l2 = relativeLuminance(c2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

export function isLightColor(hex) {
  const rgb = parseHexToRgb(hex);
  if (!rgb) return true;
  return relativeLuminance(rgb) > 0.35;
}

export const BLOCK_CATALOG = [
  // Canvas Elements
  {
    type: 'heading_text',
    group: 'Canvas Elements',
    label: 'Heading & Text',
    description: 'Editable title and body copy',
    defaultW: 6,
    defaultH: 4,
    defaultProps: () => ({
      tag: 'h2',
      title: 'Freshly cooked to order.',
      body: 'Every dish is prepared when you order using daily market ingredients and house-ground spice pastes.',
      align: 'left',
      font: 'heading',
      size: 'lg',
      surfaceFill: false,
      textColor: ''
    })
  },
  {
    type: 'image',
    group: 'Canvas Elements',
    label: 'Photo / Image',
    description: 'Upload or link any photograph',
    defaultW: 6,
    defaultH: 6,
    defaultProps: () => ({
      src: food1,
      alt: 'Kitchen dish photograph',
      fit: 'cover',
      focal: 'center',
      rounded: true,
      caption: ''
    })
  },
  {
    type: 'slideshow',
    group: 'Canvas Elements',
    label: 'Photo Slideshow',
    description: 'Multi-photo carousel gallery',
    defaultW: 8,
    defaultH: 6,
    defaultProps: () => ({
      useGlobalSlides: true,
      slides: [
        { url: food1, caption: 'Signature rice platter' },
        { url: food5, caption: 'Slow-simmered sambal' },
        { url: food3, caption: 'Wok-seared noodles' }
      ],
      autoplay: true,
      intervalMs: 4500,
      showCaption: true
    })
  },
  {
    type: 'button',
    group: 'Canvas Elements',
    label: 'Action Button',
    description: 'Link to menu, booking, or dish',
    defaultW: 3,
    defaultH: 2,
    defaultProps: () => ({
      label: 'Order Now',
      variant: 'solid',
      align: 'left',
      size: 'md',
      action: 'menu',
      customUrl: '',
      dishId: ''
    })
  },
  {
    type: 'quote',
    group: 'Canvas Elements',
    label: 'Pull Quote',
    description: 'Editorial quote & attribution',
    defaultW: 6,
    defaultH: 4,
    defaultProps: () => ({
      quote: 'Good cooking cannot be rushed. We still grind our aromatics before dawn every single morning.',
      author: 'Maleq Kitchen Team',
      role: 'Founding Kitchen',
      align: 'left'
    })
  },
  {
    type: 'stat_card',
    group: 'Canvas Elements',
    label: 'Highlight Card',
    description: 'Key metric or milestone card',
    defaultW: 4,
    defaultH: 3,
    defaultProps: () => ({
      value: '100%',
      heading: 'Cooked to Order',
      description: 'Prepared fresh on the wok or grill only after your order arrives.'
    })
  },
  {
    type: 'divider',
    group: 'Canvas Elements',
    label: 'Divider / Spacer',
    description: 'Subtle horizontal rule or space',
    defaultW: 12,
    defaultH: 1,
    defaultProps: () => ({
      style: 'line'
    })
  },

  // Live Restaurant Blocks
  {
    type: 'dish_spotlight',
    group: 'Live Restaurant Blocks',
    label: 'Dish Spotlight',
    description: 'Live dish card with + Add to Cart',
    defaultW: 5,
    defaultH: 6,
    defaultProps: () => ({
      dishId: '',
      fallbackName: 'Nasi Lemak Ayam Berempah',
      fallbackPrice: 18.9,
      fallbackDesc: 'Crispy spiced chicken, slow-simmered sambal, toasted peanuts, and fragrant pandan coconut rice.',
      fallbackImage: food1,
      buttonLabel: 'Add to Order'
    })
  },
  {
    type: 'live_menu',
    group: 'Live Restaurant Blocks',
    label: 'Live Menu Grid',
    description: 'Filterable menu with cart controls',
    defaultW: 12,
    defaultH: 12,
    defaultProps: () => ({
      heading: 'Explore the menu',
      columns: 3,
      cardStyle: 'photo_grid',
      categoryFilter: 'All',
      showSearch: true,
      maxItems: 12
    })
  },
  {
    type: 'order_methods',
    group: 'Live Restaurant Blocks',
    label: 'Order Methods',
    description: 'Delivery, Pickup & Dine-In cards',
    defaultW: 12,
    defaultH: 5,
    defaultProps: () => ({
      heading: 'Choose how you want to order',
      deliveryNote: 'Fast local dispatch straight to your doorstep.',
      pickupNote: 'Order ahead and collect hot at the counter.',
      dineInNote: 'Browse on your phone and order from your table.'
    })
  },
  {
    type: 'reservation_form',
    group: 'Live Restaurant Blocks',
    label: 'Table Reservation',
    description: 'Interactive date, time & guest form',
    defaultW: 12,
    defaultH: 7,
    defaultProps: () => ({
      heading: 'Reserve a table',
      subtitle: 'Book ahead for family dinners, group lunches, or weekend gatherings.'
    })
  },
  {
    type: 'hours_location',
    group: 'Live Restaurant Blocks',
    label: 'Hours & Location',
    description: 'Opening hours & live branch info',
    defaultW: 12,
    defaultH: 6,
    defaultProps: () => ({
      heading: 'Visit us',
      hours: [
        { day: 'Monday – Thursday', time: '11:00 AM – 10:00 PM' },
        { day: 'Friday', time: '2:30 PM – 10:30 PM' },
        { day: 'Saturday – Sunday', time: '10:30 AM – 10:30 PM' }
      ],
      note: 'Walk-ins welcome daily. Last kitchen order 30 minutes before closing.'
    })
  },
  {
    type: 'announcement',
    group: 'Live Restaurant Blocks',
    label: 'Notice Banner',
    description: 'Slim storefront announcement bar',
    defaultW: 12,
    defaultH: 2,
    defaultProps: () => ({
      message: 'Open daily until 10:00 PM — order online for campus delivery or self-pickup.',
      linkLabel: 'Order now',
      linkAction: 'menu'
    })
  },
  {
    type: 'marquee',
    group: 'Live Restaurant Blocks',
    label: 'Kinetic Marquee',
    description: 'Seamless scrolling kitchen ticker strip',
    defaultW: 12,
    defaultH: 2,
    defaultProps: () => ({
      items: [
        'Cooked Fresh to Order',
        'Dine-In · Pickup · Delivery',
        'House-Ground Sambals',
        'Open Daily Until 10 PM',
        'Family Friendly Dining'
      ],
      tone: 'accent'
    })
  },
  {
    type: 'bento_showcase',
    group: 'Live Restaurant Blocks',
    label: 'Bento Showcase',
    description: '3-tile order launcher, story card & quick-add dish',
    defaultW: 12,
    defaultH: 8,
    defaultProps: () => ({
      orderHeading: 'Order your way',
      orderNote: 'Hot from the wok for delivery, pickup, or table service.',
      storyTitle: 'Started at a single family stove',
      storyBody: 'Stone-ground aromatics, patient simmering, and generous plates made for sharing.',
      storyImage: food5,
      storyButtonLabel: 'Read Our Story',
      dishId: '',
      fallbackDishName: 'Nasi Lemak Ayam Berempah',
      fallbackDishPrice: 18.9,
      fallbackDishImage: food1,
      dishButtonLabel: 'Quick Add'
    })
  },
  {
    type: 'story_hero',
    group: 'Live Restaurant Blocks',
    label: 'Story Hero',
    description: 'Full-bleed rounded story banner with pull quote',
    defaultW: 12,
    defaultH: 9,
    defaultProps: () => ({
      title: 'From a single family stove to our shared kitchen.',
      subtitle: 'Slow-simmered sambal, fresh morning herbs, and honest plates cooked to order every day.',
      quote: 'Good cooking cannot be rushed. We still grind our aromatics before dawn every morning.',
      quoteAuthor: 'Maleq Kitchen Team',
      image: food1
    })
  },
  {
    type: 'story_chapter',
    group: 'Live Restaurant Blocks',
    label: 'Story Chapter',
    description: 'Alternating photo narrative with paired dish CTA',
    defaultW: 12,
    defaultH: 7,
    defaultProps: () => ({
      title: 'Three hours for one pot of sambal',
      body: 'Real sambal cannot be rushed on high heat. Every batch simmers low so caramelized shallots balance the warmth of bird’s eye chili.',
      image: food5,
      imageSide: 'left',
      dishId: '',
      fallbackDishName: 'Nasi Lemak Ayam Berempah',
      fallbackDishPrice: 18.9,
      ctaLabel: 'Taste this dish'
    })
  },
  {
    type: 'kitchen_strip',
    group: 'Live Restaurant Blocks',
    label: 'From the Kitchen Strip',
    description: 'Auto-drifting 3-at-a-time rounded food photo showcase',
    defaultW: 12,
    defaultH: 9,
    defaultProps: () => ({
      heading: 'From the kitchen',
      subtitle: 'Cooked fresh to order.',
      items: [
        { image: food1, caption: 'Nasi Lemak Ayam Berempah' },
        { image: food5, caption: 'Slow-simmered sambal' },
        { image: food2, caption: 'Flame-grilled honey chicken' },
        { image: food3, caption: 'Wok-seared noodles' },
        { image: food4, caption: 'Evening sharing plates' },
        { image: food1, caption: 'Fresh morning herbs' }
      ]
    })
  },
  {
    type: 'ambience_strip',
    group: 'Live Restaurant Blocks',
    label: 'Ambience & Story Strip',
    description: 'Dark 3-photo collage with Story & Reservation CTAs',
    defaultW: 12,
    defaultH: 8,
    defaultProps: () => ({
      heading: 'Pull up a table.',
      subtitle: 'Warm food, cold pulled tea, good company.',
      primaryCta: 'Read Our Story',
      secondaryCta: 'Reserve a Table',
      images: [food4, food3, food1]
    })
  },
  {
    type: 'story_note',
    group: 'Live Restaurant Blocks',
    label: 'Personal Kitchen Note',
    description: 'Centered warm editorial quote with Menu & Reserve CTAs',
    defaultW: 12,
    defaultH: 6,
    defaultProps: () => ({
      quote: 'We don’t cook to impress from afar. We cook so you finish your plate and think of home.',
      attribution: '— From our kitchen to your table, Nasi Kukus Maleq',
      primaryCta: 'Explore the Menu',
      secondaryCta: 'Reserve a Table'
    })
  },
  {
    type: 'store_footer',
    group: 'Live Restaurant Blocks',
    label: 'Editable Footer',
    description: 'Brand logo, address, hours, phone & navigation links',
    defaultW: 12,
    defaultH: 5,
    defaultProps: () => ({
      tone: 'dark',
      brandName: 'Nasi Kukus Maleq',
      tagline: 'Steamed rice, spiced chicken, cooked fresh.',
      address: 'No. 28, Jalan Raja Muda Abdul Aziz, Kuala Lumpur',
      hours: 'Open daily · 11:00 AM – 10:00 PM',
      phone: '+60 12 345 6789',
      copyright: '© 2026 Maleq Cuisine'
    })
  },
  {
    type: 'kitchen_timeline',
    group: 'Live Restaurant Blocks',
    label: 'Kitchen Day Timeline',
    description: 'Interactive time-slot pills showing daily kitchen craft',
    defaultW: 12,
    defaultH: 8,
    defaultProps: () => ({
      heading: 'A day inside our kitchen',
      ctaLabel: 'Order from Today’s Kitchen',
      slots: [
        {
          time: '06:00',
          title: 'Morning Market & Spice Grinding',
          description: 'Fresh lemongrass, shallots, galangal, and dried chilies are sorted and stone-ground into our base pastes.',
          image: food1
        },
        {
          time: '08:30',
          title: 'Low-Heat Sambal Simmer',
          description: 'Three hours of patient stirring until the aromatics deepen into our signature glossy sambal.',
          image: food5
        },
        {
          time: '11:30',
          title: 'Lunch Wok & Grill Service',
          description: 'Campus lunches and family plates fired fresh to order for dine-in, self-pickup, and local dispatch.',
          image: food3
        },
        {
          time: '18:30',
          title: 'Evening Table Gathering',
          description: 'Generous sharing platters, crispy spiced chicken, and warm drinks served until 10:00 PM.',
          image: food2
        }
      ]
    })
  }
];

export const createBlock = (type, overrides = {}) => {
  const meta = BLOCK_CATALOG.find((b) => b.type === type) || BLOCK_CATALOG[0];
  const w = Math.max(1, Math.min(12, Math.round(overrides.w ?? meta.defaultW)));
  const x = Math.max(0, Math.min(12 - w, Math.round(overrides.x ?? 0)));
  const y = Math.max(0, Math.round(overrides.y ?? 0));
  const h = Math.max(1, Math.round(overrides.h ?? meta.defaultH));
  return {
    id: overrides.id || makeId('blk'),
    type: meta.type,
    x,
    y,
    w,
    h,
    props: {
      ...meta.defaultProps(),
      ...(overrides.props || {})
    }
  };
};

export const createSection = (overrides = {}) => ({
  id: overrides.id || makeId('sec'),
  name: overrides.name || 'New Section',
  visible: overrides.visible !== false,
  bgType: overrides.bgType || 'solid',
  bgColor: overrides.bgColor || '',
  bgGradient: overrides.bgGradient || 'linear-gradient(135deg, #1F1B18 0%, #3A2E28 100%)',
  bgImage: overrides.bgImage || '',
  overlayOpacity: typeof overrides.overlayOpacity === 'number' ? overrides.overlayOpacity : 0.45,
  textTone: overrides.textTone || 'auto',
  paddingY: typeof overrides.paddingY === 'number' ? overrides.paddingY : 56,
  minHeight: typeof overrides.minHeight === 'number' ? overrides.minHeight : 0,
  fullBleed: Boolean(overrides.fullBleed),
  rowHeight: typeof overrides.rowHeight === 'number' ? overrides.rowHeight : 44,
  compactMode: overrides.compactMode === 'vertical' ? 'vertical' : 'free',
  blocks: Array.isArray(overrides.blocks) ? overrides.blocks : []
});

export function sanitizeBrandTokens(tokens) {
  const merged = { ...DEFAULT_BRAND_TOKENS };
  if (!tokens || typeof tokens !== 'object') return merged;
  for (const key of ALLOWED_BRAND_TOKEN_KEYS) {
    if (tokens[key] !== undefined && tokens[key] !== null) {
      merged[key] = tokens[key];
    }
  }
  return merged;
}

export function sanitizeCanvasDoc(doc) {
  if (!doc || typeof doc !== 'object' || !Array.isArray(doc.sections)) {
    return { version: 1, useCanvas: true, sections: [] };
  }
  return {
    version: 1,
    useCanvas: doc.useCanvas !== false,
    sections: doc.sections.map((sec, sIdx) => {
      const blocks = Array.isArray(sec.blocks)
        ? sec.blocks
            .filter((b) => b && ALLOWED_BLOCK_TYPES.includes(b.type))
            .map((b) => {
              const w = Math.max(1, Math.min(12, Math.round(Number(b.w) || 4)));
              const x = Math.max(0, Math.min(12 - w, Math.round(Number(b.x) || 0)));
              const y = Math.max(0, Math.round(Number(b.y) || 0));
              const h = Math.max(1, Math.round(Number(b.h) || 3));
              return {
                id: String(b.id || makeId('blk')),
                type: b.type,
                x,
                y,
                w,
                h,
                props: b.props && typeof b.props === 'object' ? b.props : {}
              };
            })
        : [];

      return createSection({
        id: String(sec.id || `sec_${sIdx + 1}`),
        name: String(sec.name || `Section ${sIdx + 1}`),
        visible: sec.visible !== false,
        bgType: ['solid', 'image', 'gradient'].includes(sec.bgType) ? sec.bgType : 'solid',
        bgColor: typeof sec.bgColor === 'string' ? sec.bgColor : '',
        bgGradient:
          typeof sec.bgGradient === 'string' && sec.bgGradient
            ? sec.bgGradient
            : 'linear-gradient(135deg, #1F1B18 0%, #3A2E28 100%)',
        bgImage: typeof sec.bgImage === 'string' ? sec.bgImage : '',
        overlayOpacity: Math.max(0, Math.min(0.9, Number(sec.overlayOpacity) || 0)),
        textTone: ['auto', 'light', 'dark'].includes(sec.textTone) ? sec.textTone : 'auto',
        paddingY: Math.max(0, Math.min(140, Math.round(Number(sec.paddingY ?? 56)))),
        minHeight: Math.max(0, Math.min(900, Math.round(Number(sec.minHeight) || 0))),
        fullBleed: Boolean(sec.fullBleed),
        rowHeight: Math.max(28, Math.min(80, Math.round(Number(sec.rowHeight) || 44))),
        compactMode: sec.compactMode === 'vertical' ? 'vertical' : 'free',
        blocks
      });
    })
  };
}

export function buildDefaultHomeCanvas(legacyLanding = {}) {
  return {
    version: 1,
    useCanvas: true,
    sections: [
      createSection({
        id: 'sec-hero',
        name: 'Jukebox Hero',
        fullBleed: true,
        paddingY: 0,
        bgType: 'solid',
        bgColor: '#141210',
        textTone: 'light',
        rowHeight: 48,
        blocks: [
          createBlock('slideshow', {
            id: 'blk_hero_carousel',
            x: 0,
            y: 0,
            w: 12,
            h: 12,
            props: {
              variant: 'jukebox_hero',
              headline: 'Good times.',
              headlineAccent: 'Hot plates.',
              subtitle: 'Steamed rice. Spiced chicken. Cooked fresh.',
              primaryCta: 'Order Now',
              secondaryCta: 'Our Story',
              autoplay: true,
              intervalMs: 4500,
              slides: [
                { image: legacyLanding.heroImageUrl || food1, alt: 'Nasi Lemak Ayam Berempah' },
                { image: food5, alt: 'Sambal Sotong Pandan' },
                { image: food2, alt: 'Honey Grilled Chicken' }
              ]
            }
          })
        ]
      }),
      createSection({
        id: 'sec-kitchen',
        name: 'From the Kitchen',
        fullBleed: true,
        paddingY: 72,
        bgType: 'solid',
        bgColor: '#FAF6EE',
        textTone: 'dark',
        rowHeight: 44,
        blocks: [
          createBlock('kitchen_strip', {
            id: 'blk_kitchen_strip_1',
            x: 0,
            y: 0,
            w: 12,
            h: 9,
            props: {
              heading: 'From the kitchen',
              subtitle: 'Cooked fresh to order.',
              items: [
                { image: food1, caption: 'Nasi Lemak Ayam Berempah' },
                { image: food5, caption: 'Slow-simmered sambal' },
                { image: food2, caption: 'Honey grilled chicken' },
                { image: food3, caption: 'Wok-seared noodles' },
                { image: food4, caption: 'Evening sharing plates' },
                { image: food1, caption: 'Steamed pandan rice' }
              ]
            }
          })
        ]
      }),
      createSection({
        id: 'sec-menu',
        name: 'Our Menu',
        fullBleed: true,
        paddingY: 0,
        bgType: 'solid',
        bgColor: '#FFFFFF',
        textTone: 'dark',
        rowHeight: 44,
        blocks: [
          createBlock('live_menu', {
            id: 'blk_live_menu_1',
            x: 0,
            y: 0,
            w: 12,
            h: 11,
            props: {
              variant: 'jukebox_split',
              heading: 'Our menu',
              subtitle: 'Click any dish to customize spice and order.',
              allLabel: 'All',
              actionLabel: '+ Add',
              drawerCta: 'Customize & Order',
              maxItems: 24
            }
          })
        ]
      }),
      createSection({
        id: 'sec-ambience',
        name: 'Ambience & Story',
        fullBleed: true,
        paddingY: 72,
        bgType: 'solid',
        bgColor: '#141210',
        textTone: 'light',
        rowHeight: 44,
        blocks: [
          createBlock('ambience_strip', {
            id: 'blk_ambience_1',
            x: 0,
            y: 0,
            w: 12,
            h: 8,
            props: {
              heading: 'Pull up a table.',
              subtitle: 'Warm food, cold pulled tea, good company.',
              primaryCta: 'Read Our Story',
              secondaryCta: 'Reserve a Table',
              images: [food4, food3, food1]
            }
          })
        ]
      }),
      createSection({
        id: 'sec-footer',
        name: 'Footer',
        fullBleed: true,
        paddingY: 0,
        bgType: 'solid',
        bgColor: '#141210',
        textTone: 'light',
        rowHeight: 44,
        blocks: [
          createBlock('store_footer', {
            id: 'blk_footer_home',
            x: 0,
            y: 0,
            w: 12,
            h: 5,
            props: {
              tone: 'dark',
              brandName: 'Nasi Kukus Maleq',
              tagline: 'Steamed rice, spiced chicken, cooked fresh.',
              address: 'No. 28, Jalan Raja Muda Abdul Aziz, Kuala Lumpur',
              hours: 'Open daily · 11:00 AM – 10:00 PM',
              phone: '+60 12 345 6789',
              copyright: '© 2026 Maleq Cuisine'
            }
          })
        ]
      })
    ]
  };
}

export function buildDefaultStoryCanvas(legacyLanding = {}, legacyChapters = []) {
  const defaultChapters = [
    {
      title: 'Morning light & fresh spice',
      description:
        'Before the shutters lift, the kitchen smells of pounded shallots, lemongrass, and dried chilies. Everything is prepared by hand so every plate tastes alive.',
      image_url: food1
    },
    {
      title: 'Three hours at a low flame',
      description:
        'Real sambal cannot be rushed on high heat. Every batch simmers low and slow until caramelized onions balance the warmth of bird’s eye chili.',
      image_url: food5
    },
    {
      title: 'A seat for everyone',
      description:
        'Whether it is a quick lunch between lectures or a Sunday meal with family, portions stay generous, prices stay honest, and every plate arrives piping hot.',
      image_url: food3
    }
  ];

  const sourceChapters =
    Array.isArray(legacyChapters) && legacyChapters.length > 0 ? legacyChapters : defaultChapters;
  const fallbackPhotos = [food1, food5, food3, food2, food4];

  const chapterSections = sourceChapters.slice(0, 3).map((ch, idx) =>
    createSection({
      id: `story_chapter_${idx + 1}`,
      name: `Memory ${idx + 1}`,
      fullBleed: false,
      paddingY: 44,
      bgType: 'solid',
      bgColor: '#FBF7F0',
      textTone: 'dark',
      rowHeight: 44,
      blocks: [
        createBlock('story_chapter', {
          id: `blk_story_ch_${idx + 1}`,
          x: 0,
          y: 0,
          w: 12,
          h: 7,
          props: {
            title: ch.title || `Memory ${idx + 1}`,
            body: ch.description || '',
            image: ch.image_url || fallbackPhotos[idx % fallbackPhotos.length],
            imageSide: idx % 2 === 0 ? 'left' : 'right',
            pairedDishId: '',
            dishId: '',
            fallbackDishName: 'Nasi Lemak Ayam Berempah',
            fallbackDishPrice: 18.9,
            ctaLabel: 'Order this dish →'
          }
        })
      ]
    })
  );

  return {
    version: 1,
    useCanvas: true,
    sections: [
      createSection({
        id: 'sec-story-hero',
        name: 'Story Opening',
        fullBleed: true,
        paddingY: 48,
        bgType: 'solid',
        bgColor: '#FBF7F0',
        textTone: 'dark',
        rowHeight: 48,
        blocks: [
          createBlock('story_hero', {
            id: 'blk_story_hero_1',
            x: 0,
            y: 0,
            w: 12,
            h: 12,
            props: {
              variant: 'warm_below_image',
              image: food1,
              title: legacyLanding.storyPageTitle || 'Before it was a restaurant, it was home.',
              subtitle:
                legacyLanding.storyPageSubtitle ||
                'Every pot of sambal still starts the way our family made it — slow, patient, and never rushed.'
            }
          })
        ]
      }),
      ...chapterSections,
      createSection({
        id: 'sec-story-note',
        name: 'Kitchen Note',
        fullBleed: true,
        paddingY: 64,
        bgType: 'solid',
        bgColor: '#F3EAE0',
        textTone: 'dark',
        rowHeight: 44,
        blocks: [
          createBlock('story_note', {
            id: 'blk_story_note_1',
            x: 0,
            y: 0,
            w: 12,
            h: 6,
            props: {
              quote: 'We don’t cook to impress from afar. We cook so you finish your plate and think of home.',
              attribution: '— From our kitchen to your table, Nasi Kukus Maleq',
              primaryCta: 'Explore the Menu',
              secondaryCta: 'Reserve a Table'
            }
          })
        ]
      }),
      createSection({
        id: 'sec-story-footer',
        name: 'Story Footer',
        fullBleed: true,
        paddingY: 0,
        bgType: 'solid',
        bgColor: '#261E18',
        textTone: 'light',
        rowHeight: 44,
        blocks: [
          createBlock('store_footer', {
            id: 'blk_footer_story',
            x: 0,
            y: 0,
            w: 12,
            h: 4,
            props: {
              tone: 'walnut',
              brandName: 'Nasi Kukus Maleq',
              tagline: 'Kampung Baru · Kuala Lumpur',
              address: 'No. 28, Jalan Raja Muda Abdul Aziz',
              hours: 'Open Daily 11:00–22:00',
              phone: '+60 12 345 6789',
              copyright: '© 2026 Maleq Cuisine'
            }
          })
        ]
      })
    ]
  };
}

export const SECTION_PRESETS = [
  {
    id: 'hero_banner',
    label: 'Hero Banner',
    description: 'Rounded photo hero with headline, pills & floating dish',
    build: () =>
      createSection({
        name: 'Hero Banner',
        bgType: 'image',
        bgImage: food1,
        overlayOpacity: 0.48,
        textTone: 'light',
        paddingY: 56,
        blocks: [
          createBlock('heading_text', {
            x: 0,
            y: 0,
            w: 7,
            h: 5,
            props: {
              tag: 'h1',
              title: 'Freshly cooked to order.',
              body: 'Slow-simmered sambals, crispy spiced chicken, and warm hospitality every day.',
              size: 'xl'
            }
          }),
          createBlock('button', {
            x: 0,
            y: 5,
            w: 3,
            h: 2,
            props: { label: 'Order Now', variant: 'solid', action: 'menu', size: 'lg' }
          }),
          createBlock('dish_spotlight', {
            x: 7,
            y: 0,
            w: 5,
            h: 6,
            props: { floating: true }
          })
        ]
      })
  },
  {
    id: 'marquee_strip',
    label: 'Marquee Strip',
    description: 'Seamless scrolling kitchen ticker',
    build: () =>
      createSection({
        name: 'Marquee Strip',
        paddingY: 16,
        rowHeight: 40,
        blocks: [createBlock('marquee', { x: 0, y: 0, w: 12, h: 2 })]
      })
  },
  {
    id: 'bento_showcase',
    label: 'Bento Showcase',
    description: '3-tile order launcher, story card & quick-add dish',
    build: () =>
      createSection({
        name: 'Bento Showcase',
        paddingY: 40,
        blocks: [createBlock('bento_showcase', { x: 0, y: 0, w: 12, h: 8 })]
      })
  },
  {
    id: 'story_chapter',
    label: 'Story Chapter',
    description: 'Photo narrative with paired live dish CTA',
    build: () =>
      createSection({
        name: 'Story Chapter',
        paddingY: 44,
        blocks: [createBlock('story_chapter', { x: 0, y: 0, w: 12, h: 7 })]
      })
  },
  {
    id: 'live_menu',
    label: 'Live Menu',
    description: 'Filterable menu grid with bubbly cart steppers',
    build: () =>
      createSection({
        name: 'Live Menu',
        paddingY: 48,
        blocks: [createBlock('live_menu', { x: 0, y: 0, w: 12, h: 11 })]
      })
  },
  {
    id: 'reservation_hours',
    label: 'Reservation & Hours',
    description: 'Table booking form alongside opening hours',
    build: () =>
      createSection({
        name: 'Reservation & Visit',
        paddingY: 48,
        blocks: [
          createBlock('reservation_form', { x: 0, y: 0, w: 7, h: 7 }),
          createBlock('hours_location', { x: 7, y: 0, w: 5, h: 7 })
        ]
      })
  },
  {
    id: 'quote_spotlight',
    label: 'Quote Spotlight',
    description: 'Editorial pull quote with action button',
    build: () =>
      createSection({
        name: 'Quote Spotlight',
        paddingY: 48,
        blocks: [
          createBlock('quote', { x: 2, y: 0, w: 8, h: 4, props: { align: 'center' } }),
          createBlock('button', {
            x: 4,
            y: 4,
            w: 4,
            h: 2,
            props: { label: 'Explore the Menu', variant: 'solid', action: 'menu', align: 'center' }
          })
        ]
      })
  },
  {
    id: 'kitchen_strip_preset',
    label: 'From the Kitchen Strip',
    description: 'Auto-drifting 3-at-a-time rounded food photos',
    build: () =>
      createSection({
        name: 'From the Kitchen',
        fullBleed: true,
        paddingY: 56,
        bgColor: '#FAF6EE',
        blocks: [createBlock('kitchen_strip', { x: 0, y: 0, w: 12, h: 9 })]
      })
  },
  {
    id: 'ambience_strip_preset',
    label: 'Ambience & Story Strip',
    description: 'Dark 3-photo collage with Story & Reserve CTAs',
    build: () =>
      createSection({
        name: 'Ambience & Story',
        fullBleed: true,
        paddingY: 68,
        bgColor: '#141210',
        textTone: 'light',
        blocks: [createBlock('ambience_strip', { x: 0, y: 0, w: 12, h: 8 })]
      })
  },
  {
    id: 'story_note_preset',
    label: 'Personal Kitchen Note',
    description: 'Warm centered quote with Menu & Reserve buttons',
    build: () =>
      createSection({
        name: 'Kitchen Note',
        fullBleed: true,
        paddingY: 64,
        bgColor: '#F3EAE0',
        blocks: [createBlock('story_note', { x: 0, y: 0, w: 12, h: 6 })]
      })
  },
  {
    id: 'store_footer_preset',
    label: 'Editable Footer',
    description: 'Brand info, address, hours, phone & links',
    build: () =>
      createSection({
        name: 'Footer',
        fullBleed: true,
        paddingY: 0,
        bgColor: '#141210',
        textTone: 'light',
        blocks: [createBlock('store_footer', { x: 0, y: 0, w: 12, h: 5 })]
      })
  },
  {
    id: 'blank_section',
    label: 'Blank Section',
    description: 'Empty 12-column section for custom blocks',
    build: () => createSection({ name: 'Blank Section', paddingY: 48, blocks: [] })
  }
];

export const STARTER_LAYOUTS = {
  home: [
    {
      id: 'clean_modern',
      name: 'Clean Modern',
      description: 'Balanced hero, dish spotlight, live menu, reservations, and hours.',
      build: () => buildDefaultHomeCanvas()
    },
    {
      id: 'editorial_split',
      name: 'Editorial Split',
      description: 'Full-width editorial headline with two-column photo gallery and menu.',
      build: () => ({
        version: 1,
        useCanvas: true,
        sections: [
          createSection({
            id: makeId('sec'),
            name: 'Editorial Hero',
            paddingY: 72,
            blocks: [
              createBlock('heading_text', {
                x: 0,
                y: 0,
                w: 8,
                h: 4,
                props: {
                  tag: 'h1',
                  title: 'Honest cooking, served warm every day.',
                  body: 'Fresh ingredients, house-ground spices, and a menu built for both quick lunches and unhurried dinners.',
                  align: 'left',
                  font: 'heading',
                  size: 'xl'
                }
              }),
              createBlock('button', {
                x: 8,
                y: 1,
                w: 4,
                h: 2,
                props: { label: 'Order Online', variant: 'solid', action: 'menu', size: 'lg', align: 'right' }
              }),
              createBlock('image', {
                x: 0,
                y: 4,
                w: 7,
                h: 7,
                props: { src: food1, alt: 'Signature dish', fit: 'cover', rounded: true }
              }),
              createBlock('image', {
                x: 7,
                y: 4,
                w: 5,
                h: 7,
                props: { src: food4, alt: 'Fresh kitchen plates', fit: 'cover', rounded: true }
              })
            ]
          }),
          createSection({
            id: makeId('sec'),
            name: 'Live Menu',
            paddingY: 56,
            blocks: [createBlock('live_menu', { x: 0, y: 0, w: 12, h: 12 })]
          }),
          createSection({
            id: makeId('sec'),
            name: 'Hours & Location',
            paddingY: 56,
            blocks: [createBlock('hours_location', { x: 0, y: 0, w: 12, h: 6 })]
          })
        ]
      })
    },
    {
      id: 'photo_showcase',
      name: 'Photo Showcase',
      description: 'Full-bleed photography hero with centered call-to-action and menu.',
      build: () => ({
        version: 1,
        useCanvas: true,
        sections: [
          createSection({
            id: makeId('sec'),
            name: 'Photo Hero',
            bgType: 'image',
            bgImage: food5,
            overlayOpacity: 0.55,
            textTone: 'light',
            paddingY: 96,
            fullBleed: true,
            blocks: [
              createBlock('heading_text', {
                x: 2,
                y: 0,
                w: 8,
                h: 4,
                props: {
                  tag: 'h1',
                  title: 'Fresh from the wok to your table.',
                  body: 'Order online for delivery, self-pickup, or reserve a table tonight.',
                  align: 'center',
                  font: 'heading',
                  size: 'xl'
                }
              }),
              createBlock('button', {
                x: 4,
                y: 4,
                w: 4,
                h: 2,
                props: { label: 'Start an Order', variant: 'solid', action: 'menu', size: 'lg', align: 'center' }
              })
            ]
          }),
          createSection({
            id: makeId('sec'),
            name: 'Order Methods',
            paddingY: 48,
            blocks: [createBlock('order_methods', { x: 0, y: 0, w: 12, h: 5 })]
          }),
          createSection({
            id: makeId('sec'),
            name: 'Live Menu',
            paddingY: 56,
            blocks: [createBlock('live_menu', { x: 0, y: 0, w: 12, h: 12 })]
          })
        ]
      })
    },
    {
      id: 'blank_canvas',
      name: 'Blank Canvas',
      description: 'Start from a single empty section and drag in any blocks you want.',
      build: () => ({
        version: 1,
        useCanvas: true,
        sections: [
          createSection({
            id: makeId('sec'),
            name: 'Section 1',
            paddingY: 64,
            blocks: []
          })
        ]
      })
    }
  ],
  story: [
    {
      id: 'clean_modern',
      name: 'Clean Modern',
      description: 'Centered story header, slideshow, alternating chapters, and closing quote.',
      build: () => buildDefaultStoryCanvas()
    },
    {
      id: 'editorial_split',
      name: 'Editorial Split',
      description: 'Two-column narrative with pull quote and featured dish spotlight.',
      build: () => ({
        version: 1,
        useCanvas: true,
        sections: [
          createSection({
            id: makeId('sec'),
            name: 'Opening Story',
            paddingY: 64,
            blocks: [
              createBlock('heading_text', {
                x: 0,
                y: 0,
                w: 6,
                h: 5,
                props: {
                  tag: 'h1',
                  title: 'Our kitchen story.',
                  body: 'Every recipe begins with fresh daily ingredients, patience over low heat, and hospitality that feels like home.',
                  align: 'left',
                  font: 'heading',
                  size: 'xl'
                }
              }),
              createBlock('image', {
                x: 6,
                y: 0,
                w: 6,
                h: 7,
                props: { src: food2, alt: 'Kitchen story', fit: 'cover', rounded: true }
              }),
              createBlock('quote', {
                x: 0,
                y: 5,
                w: 6,
                h: 4,
                props: {
                  quote: 'We cook the exact food we serve our own family.',
                  author: 'Maleq Kitchen',
                  role: 'Founders'
                }
              })
            ]
          })
        ]
      })
    },
    {
      id: 'photo_showcase',
      name: 'Photo Showcase',
      description: 'Full-bleed photographic banner followed by gallery and highlights.',
      build: () => ({
        version: 1,
        useCanvas: true,
        sections: [
          createSection({
            id: makeId('sec'),
            name: 'Story Banner',
            bgType: 'image',
            bgImage: food1,
            overlayOpacity: 0.55,
            textTone: 'light',
            paddingY: 96,
            fullBleed: true,
            blocks: [
              createBlock('heading_text', {
                x: 2,
                y: 0,
                w: 8,
                h: 4,
                props: {
                  tag: 'h1',
                  title: 'Crafted by hand, served with warmth.',
                  body: 'A closer look at the ingredients, people, and craft behind every plate.',
                  align: 'center',
                  font: 'heading',
                  size: 'xl'
                }
              })
            ]
          }),
          createSection({
            id: makeId('sec'),
            name: 'Gallery',
            paddingY: 56,
            blocks: [createBlock('slideshow', { x: 1, y: 0, w: 10, h: 7 })]
          })
        ]
      })
    },
    {
      id: 'blank_canvas',
      name: 'Blank Canvas',
      description: 'Empty canvas ready for your custom story layout.',
      build: () => ({
        version: 1,
        useCanvas: true,
        sections: [
          createSection({
            id: makeId('sec'),
            name: 'Story Section 1',
            paddingY: 64,
            blocks: []
          })
        ]
      })
    }
  ]
};
