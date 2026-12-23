import { useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { OrderContext } from '../../context/orderContextValue';
import { isLightColor, resolveMediaUrl } from '../../config/canvasDefaults';
import CanvasBlockRenderer from './CanvasBlockRenderer';

function computeSectionTone(section, brandBg) {
  if (section.textTone === 'light') return true;
  if (section.textTone === 'dark') return false;
  if (section.bgType === 'image' || section.bgType === 'gradient') return true;
  const bg = section.bgColor || brandBg || '#F7F6F4';
  return !isLightColor(bg);
}

function getSectionBackgroundStyle(section) {
  const py = section.paddingY !== undefined && section.paddingY !== null ? section.paddingY : 56;
  const style = {
    paddingTop: `${py}px`,
    paddingBottom: `${py}px`,
    minHeight: section.minHeight ? `${section.minHeight}px` : undefined
  };
  if (section.bgType === 'gradient' && section.bgGradient) {
    style.backgroundImage = section.bgGradient;
  } else if (section.bgType !== 'image' && section.bgColor) {
    style.backgroundColor = section.bgColor;
  }
  return style;
}

export default function CanvasPageRenderer({
  canvasDoc,
  brandTokens,
  menuItems = [],
  branches = [],
  slideshowImages = [],
  forceMobile = false,
  showCartTray = true,
  editable = false,
  selectedSectionId = null,
  onSelectSection = null
}) {
  const navigate = useNavigate();
  const orderCtx = useContext(OrderContext);
  const cart = useMemo(() => orderCtx?.cart || [], [orderCtx?.cart]);
  const addToCart = orderCtx?.addToCart;
  const updateCartQuantity = orderCtx?.updateCartQuantity;
  const setOrderType = orderCtx?.setOrderType;
  const setCurrentStep = orderCtx?.setCurrentStep;

  const [isMobileViewport, setIsMobileViewport] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [tastingDish, setTastingDish] = useState(null);
  const [spiceLevel, setSpiceLevel] = useState('Normal');
  const [tastingQty, setTastingQty] = useState(1);
  const [tastingNote, setTastingNote] = useState('');
  const [reserveOpen, setReserveOpen] = useState(false);
  const [reserveGuests, setReserveGuests] = useState(2);
  const [reserveDate, setReserveDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [reserveTime, setReserveTime] = useState('19:00');
  const [reserveName, setReserveName] = useState('');
  const [reservePhone, setReservePhone] = useState('');
  const [reserveConfirmed, setReserveConfirmed] = useState(false);

  const openTasting = (dish) => {
    if (editable || !dish) return;
    setTastingDish(dish);
    setSpiceLevel('Normal');
    setTastingQty(1);
    setTastingNote('');
  };

  const openReservation = () => {
    if (editable) return;
    setReserveConfirmed(false);
    setReserveOpen(true);
  };

  const handleAddTastingToOrder = () => {
    if (!addToCart || !tastingDish) return;
    for (let i = 0; i < tastingQty; i += 1) {
      addToCart({
        ...tastingDish,
        selectedSpice: spiceLevel,
        specialInstructions: tastingNote.trim()
      });
    }
    showToast(`Added ${tastingQty}× ${tastingDish.name} (${spiceLevel})`);
    setTastingDish(null);
  };

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = (e) => setIsMobileViewport(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 2600);
  };

  const cartLookup = useMemo(() => {
    const map = {};
    cart.forEach((item) => {
      map[item.id] = (map[item.id] || 0) + item.quantity;
    });
    return map;
  }, [cart]);

  const totalItems = useMemo(() => cart.reduce((sum, i) => sum + (i.quantity || 1), 0), [cart]);
  const totalPrice = useMemo(
    () => cart.reduce((sum, i) => sum + Number(i.price || 0) * (i.quantity || 1), 0),
    [cart]
  );

  const handleAddToCart = (dish) => {
    if (!addToCart || !dish) return;
    addToCart(dish);
    showToast(`Added ${dish.name} to order`);
  };

  const handleDecrementItem = (dishId) => {
    if (!updateCartQuantity) return;
    const existing = cart.find((i) => i.id === dishId);
    if (existing) {
      updateCartQuantity(existing.cartItemId || existing.id, existing.quantity - 1);
    }
  };

  const handleSelectOrderMethod = (method) => {
    if (setOrderType) setOrderType(method);
  };

  const handleCheckout = () => {
    setDrawerOpen(false);
    if (setCurrentStep) setCurrentStep('checkout');
    navigate('/customer/order');
  };

  const stacked = forceMobile || isMobileViewport;
  const sections = (canvasDoc?.sections || []).filter((s) => s.visible !== false);

  return (
    <div className="w-full flex flex-col relative">
      {toastMessage && (
        <div
          role="status"
          className="fixed top-20 right-4 z-50 px-4 py-2.5 text-sm font-medium shadow-lg"
          style={{
            backgroundColor: 'var(--ink)',
            color: '#FFFFFF',
            borderRadius: 'var(--r)'
          }}
        >
          {toastMessage}
        </div>
      )}

      {sections.map((section) => {
        const isDark = computeSectionTone(section, brandTokens?.bg);
        const rowHeight = section.rowHeight || 44;
        const sortedBlocks = [...(section.blocks || [])].sort((a, b) =>
          a.y !== b.y ? a.y - b.y : a.x - b.x
        );
        const isImageHero = section.bgType === 'image' && Boolean(section.bgImage);
        const isFullBleedHero = section.fullBleed && Number(section.paddingY) === 0;
        const isSingleFullWidthBlock = sortedBlocks.length === 1 && (sortedBlocks[0].w || 12) >= 12;
        const isSelected = Boolean(onSelectSection && selectedSectionId === section.id);

        const blocksContent = stacked || isSingleFullWidthBlock ? (
          <div className="flex flex-col w-full">
            {sortedBlocks.map((block) => (
              <div key={block.id} className="w-full">
                <CanvasBlockRenderer
                  block={block}
                  editable={editable}
                  isDarkSection={isDark}
                  menuItems={menuItems}
                  branches={branches}
                  slideshowImages={slideshowImages}
                  cartLookup={cartLookup}
                  onAddToCart={handleAddToCart}
                  onDecrementItem={handleDecrementItem}
                  onOpenTasting={openTasting}
                  onOpenReservation={openReservation}
                  onSelectOrderMethod={handleSelectOrderMethod}
                  onNotify={showToast}
                />
              </div>
            ))}
          </div>
        ) : (
          <div
            className="grid w-full"
            style={{
              gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
              gridAutoRows: `minmax(${rowHeight}px, auto)`,
              gap: '16px'
            }}
          >
            {sortedBlocks.map((block) => (
              <div
                key={block.id}
                style={{
                  gridColumn: `${block.x + 1} / span ${block.w}`,
                  gridRow: `${block.y + 1} / span ${block.h}`
                }}
              >
                <CanvasBlockRenderer
                  block={block}
                  editable={editable}
                  isDarkSection={isDark}
                  menuItems={menuItems}
                  branches={branches}
                  slideshowImages={slideshowImages}
                  cartLookup={cartLookup}
                  onAddToCart={handleAddToCart}
                  onDecrementItem={handleDecrementItem}
                  onOpenTasting={openTasting}
                  onOpenReservation={openReservation}
                  onSelectOrderMethod={handleSelectOrderMethod}
                  onNotify={showToast}
                />
              </div>
            ))}
          </div>
        );

        return (
          <section
            id={section.id}
            key={section.id}
            onClick={
              onSelectSection
                ? (e) => {
                    e.stopPropagation();
                    onSelectSection(section.id);
                  }
                : undefined
            }
            className={`relative w-full ${
              onSelectSection ? 'cursor-pointer transition-all' : ''
            } ${isSelected ? 'ring-2 ring-stone-900 ring-inset' : ''}`}
            style={
              isFullBleedHero
                ? { paddingTop: 0, paddingBottom: 0, backgroundColor: section.bgColor || '#141210' }
                : getSectionBackgroundStyle(section)
            }
          >
            <div
              className={section.fullBleed ? 'relative w-full' : 'relative mx-auto px-6'}
              style={{ maxWidth: section.fullBleed ? '100%' : 'var(--canvas-max-w, 1320px)' }}
            >
              {isImageHero ? (
                <div
                  className={`relative overflow-hidden ${section.fullBleed ? 'w-full px-6 sm:px-10' : 'rounded-2xl shadow-lg px-6 sm:px-10'}`}
                  style={{
                    paddingTop: `${section.paddingY || 56}px`,
                    paddingBottom: `${section.paddingY || 56}px`
                  }}
                >
                  <img
                    src={resolveMediaUrl(section.bgImage)}
                    alt={section.name || 'Hero background'}
                    className="qsr-zoom-settle absolute inset-0 w-full h-full object-cover"
                  />
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background: `linear-gradient(110deg, rgba(14,11,9,${Math.min(0.88, (section.overlayOpacity || 0.5) + 0.18)}) 0%, rgba(14,11,9,${section.overlayOpacity || 0.5}) 55%, rgba(14,11,9,${Math.max(0.18, (section.overlayOpacity || 0.5) - 0.14)}) 100%)`
                    }}
                  />
                  <div className="relative z-10">{blocksContent}</div>
                </div>
              ) : (
                blocksContent
              )}
            </div>
          </section>
        );
      })}

      {!editable && tastingDish && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onClick={() => setTastingDish(null)}>
          <div
            className="w-full max-w-md h-full flex flex-col bg-[#FAF6EE] text-[#141210] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/10] w-full bg-stone-200 overflow-hidden shrink-0">
              {tastingDish.image_url && (
                <img
                  src={resolveMediaUrl(tastingDish.image_url)}
                  alt={tastingDish.name}
                  className="w-full h-full object-cover"
                />
              )}
              <button
                type="button"
                onClick={() => setTastingDish(null)}
                aria-label="Close tasting drawer"
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5">
              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <h3
                    className="text-2xl font-bold uppercase tracking-tight"
                    style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
                  >
                    {tastingDish.name}
                  </h3>
                  <span className="text-base font-bold tabular-nums text-[#D93B18] shrink-0">
                    RM {Number(tastingDish.price || 0).toFixed(2)}
                  </span>
                </div>
                {tastingDish.description && (
                  <p className="text-sm text-[#6E655E] mt-1.5 leading-relaxed">{tastingDish.description}</p>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#6E655E]">
                  Spice Level
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {['Mild', 'Normal', 'Extra Sambal'].map((level) => {
                    const active = spiceLevel === level;
                    return (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setSpiceLevel(level)}
                        className={`py-2 px-2 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                          active
                            ? 'bg-[#141210] text-[#FAF6EE] border-[#141210]'
                            : 'bg-white text-[#141210] border-stone-300 hover:border-stone-500'
                        }`}
                      >
                        {level}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#6E655E]">Quantity</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setTastingQty((q) => Math.max(1, q - 1))}
                    className="w-8 h-8 rounded-lg border border-stone-300 bg-white text-sm font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <span className="w-6 text-center text-sm font-bold tabular-nums">{tastingQty}</span>
                  <button
                    type="button"
                    onClick={() => setTastingQty((q) => q + 1)}
                    className="w-8 h-8 rounded-lg border border-stone-300 bg-white text-sm font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <label className="flex flex-col gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6E655E]">
                Kitchen Note (Optional)
                <textarea
                  rows={2}
                  value={tastingNote}
                  onChange={(e) => setTastingNote(e.target.value)}
                  placeholder="Less oil, extra cucumber, sauce on the side..."
                  className="px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm font-normal normal-case text-[#141210] focus:outline-none focus:ring-2 focus:ring-[#141210]"
                />
              </label>
            </div>
            <div className="p-5 border-t border-stone-200 bg-white">
              <button
                type="button"
                onClick={handleAddTastingToOrder}
                className="w-full py-3.5 rounded-lg text-sm font-semibold bg-[#D93B18] text-white hover:bg-[#c23313] transition cursor-pointer tabular-nums"
              >
                Add to order — RM {(Number(tastingDish.price || 0) * tastingQty).toFixed(2)}
              </button>
            </div>
          </div>
        </div>
      )}

      {!editable && reserveOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onClick={() => setReserveOpen(false)}>
          <div
            className="w-full max-w-md h-full flex flex-col bg-[#FAF6EE] text-[#141210] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between">
              <h3
                className="text-2xl font-bold uppercase tracking-tight"
                style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
              >
                Reserve a Table
              </h3>
              <button
                type="button"
                onClick={() => setReserveOpen(false)}
                aria-label="Close reservation drawer"
                className="p-1.5 rounded hover:bg-stone-200 cursor-pointer"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            {reserveConfirmed ? (
              <div className="flex-1 p-6 flex flex-col items-center justify-center text-center gap-3">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                </div>
                <h4 className="text-xl font-bold">Table Requested</h4>
                <p className="text-sm text-[#6E655E] max-w-xs">
                  {reserveGuests} guests on {reserveDate} at {reserveTime}. We will hold your table for 15 minutes.
                </p>
                <button
                  type="button"
                  onClick={() => setReserveOpen(false)}
                  className="mt-2 px-6 py-2.5 rounded-lg text-sm font-semibold bg-[#141210] text-white cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setReserveConfirmed(true);
                  showToast('Table reservation received');
                }}
                className="flex-1 overflow-y-auto p-6 flex flex-col gap-4"
              >
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#6E655E]">Guests</span>
                  <div className="grid grid-cols-4 gap-2">
                    {[2, 4, 6, 8].map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setReserveGuests(g)}
                        className={`py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                          reserveGuests === g
                            ? 'bg-[#141210] text-white border-[#141210]'
                            : 'bg-white text-[#141210] border-stone-300'
                        }`}
                      >
                        {g} pax
                      </button>
                    ))}
                  </div>
                </div>
                <label className="flex flex-col gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6E655E]">
                  Date
                  <input
                    type="date"
                    required
                    value={reserveDate}
                    onChange={(e) => setReserveDate(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm font-normal text-[#141210]"
                  />
                </label>
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#6E655E]">Time Slot</span>
                  <div className="grid grid-cols-3 gap-2">
                    {['12:00', '13:30', '18:30', '19:00', '20:00', '20:30'].map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setReserveTime(slot)}
                        className={`py-2 rounded-lg text-xs font-semibold border tabular-nums cursor-pointer ${
                          reserveTime === slot
                            ? 'bg-[#D93B18] text-white border-[#D93B18]'
                            : 'bg-white text-[#141210] border-stone-300'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="flex flex-col gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6E655E]">
                  Name
                  <input
                    type="text"
                    required
                    value={reserveName}
                    onChange={(e) => setReserveName(e.target.value)}
                    placeholder="Your name"
                    className="px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm font-normal text-[#141210]"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6E655E]">
                  Phone
                  <input
                    type="tel"
                    required
                    value={reservePhone}
                    onChange={(e) => setReservePhone(e.target.value)}
                    placeholder="+60 12 345 6789"
                    className="px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm font-normal text-[#141210]"
                  />
                </label>
                <button
                  type="submit"
                  className="mt-2 w-full py-3.5 rounded-lg text-sm font-semibold bg-[#D93B18] text-white hover:bg-[#c23313] transition cursor-pointer"
                >
                  Confirm Reservation
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {showCartTray && totalItems > 0 && (
        <>
          <div className="fixed bottom-5 inset-x-4 sm:left-auto sm:right-6 sm:w-auto z-40">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="qsr-btn rounded-xl w-full sm:w-auto flex items-center justify-between gap-6 px-6 py-3.5 text-sm font-semibold shadow-2xl cursor-pointer"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-text, #FFFFFF)'
              }}
            >
              <span className="tabular-nums">
                {totalItems} {totalItems === 1 ? 'item' : 'items'} in order
              </span>
              <span className="tabular-nums">RM {totalPrice.toFixed(2)} · View Cart</span>
            </button>
          </div>

          {drawerOpen && (
            <div className="fixed inset-0 z-50 flex justify-end bg-black/45">
              <div
                className="w-full max-w-md h-full flex flex-col shadow-2xl"
                style={{ backgroundColor: 'var(--card)', color: 'var(--ink)' }}
              >
                <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
                  <h3 className="text-lg font-semibold" style={{ fontFamily: 'var(--serif)' }}>
                    Your Order
                  </h3>
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    className="p-1.5 rounded hover:bg-stone-100"
                    aria-label="Close cart"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                      <path d="M18 6L6 18M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-5 divide-y divide-stone-200">
                  {cart.map((item) => (
                    <div key={item.cartItemId || item.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-medium text-sm truncate">{item.name}</div>
                        <div className="text-xs tabular-nums" style={{ color: 'var(--muted)' }}>
                          RM {Number(item.price || 0).toFixed(2)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQuantity?.(item.cartItemId || item.id, (item.quantity || 1) - 1)
                          }
                          className="w-7 h-7 rounded border border-stone-300 text-sm font-semibold"
                        >
                          -
                        </button>
                        <span className="w-6 text-center text-sm font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQuantity?.(item.cartItemId || item.id, (item.quantity || 1) + 1)
                          }
                          className="w-7 h-7 rounded border border-stone-300 text-sm font-semibold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-5 border-t border-stone-200 flex flex-col gap-3">
                  <div className="flex items-center justify-between text-base font-semibold">
                    <span>Subtotal</span>
                    <span className="tabular-nums">RM {totalPrice.toFixed(2)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCheckout}
                    className="w-full py-3 text-sm font-semibold transition hover:opacity-90 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent)',
                      color: 'var(--accent-text, #FFFFFF)',
                      borderRadius: 'var(--r)'
                    }}
                  >
                    Proceed to Checkout
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
