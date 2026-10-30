import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { OrderContext } from '../context/orderContextValue';
import DeliveryFlow from './DeliveryFlow';
import PickupFlow from './PickupFlow';
import DineInFlow from './DineInFlow';
import Checkout from './Checkout';
import Cart from './Cart';

function RailIcon({ name }) {
    const paths = {
        home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-6h6v6" /></>,
        menu: <><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><rect x="14" y="14" width="6" height="6" rx="1" /></>,
        orders: <><path d="M7 3h10l3 3v15H4V3h3Z" /><path d="M8 11h8M8 15h8M8 7h3" /></>,
        tracking: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
        bag: <><path d="M5 8h14l1 13H4L5 8Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></>,
        close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    };

    return (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
            {paths[name]}
        </svg>
    );
}

const orderMethods = [
    {
        type: 'delivery',
        title: 'Campus delivery',
        description: 'Send your meal to a campus or hostel location.',
        note: 'Choose a delivery session',
        icon: <><path d="M3 6h11v11H3z" /><path d="M14 10h4l3 3v4h-7z" /><circle cx="7.5" cy="18" r="1.5" /><circle cx="17.5" cy="18" r="1.5" /></>
    },
    {
        type: 'pickup',
        title: 'Counter pickup',
        description: 'Order ahead and collect from the counter.',
        note: 'Choose a pickup location',
        icon: <><path d="M4 9h16l-1 11H5L4 9Z" /><path d="M8 9V6a4 4 0 0 1 8 0v3" /></>
    },
    {
        type: 'dine_in',
        title: 'Dine in',
        description: 'Choose a table and order from your seat.',
        note: 'Select a table',
        icon: <><path d="M3 10h18M4 14h16M6 10v10M18 10v10M12 14v6" /><path d="M5 5h14v5H5z" /></>
    }
];

export default function OrderingSystem() {
    const {
        orderType,
        currentStep,
        setOrderType,
        setCurrentStep,
        resetOrder,
        cart,
        calculateTotal
    } = useContext(OrderContext);
    const navigate = useNavigate();
    const [trayDrawerOpen, setTrayDrawerOpen] = useState(false);
    const trayTriggerRef = useRef(null);
    const cartDialogRef = useRef(null);
    const cartCloseRef = useRef(null);

    const cartCount = useMemo(
        () => (cart ? cart.reduce((sum, item) => sum + item.quantity, 0) : 0),
        [cart]
    );
    const choosingMode = !orderType || currentStep === 'landing' || currentStep === 'type';
    const inMenuStep = Boolean(orderType) && currentStep === 'order';
    const inCheckout = currentStep === 'checkout';

    const handleClose = () => {
        setTrayDrawerOpen(false);
        resetOrder();
        navigate('/customer/dashboard');
    };

    const selectOrderType = (type) => {
        setOrderType(type);
        setCurrentStep('order');
    };

    useEffect(() => {
        if (!trayDrawerOpen) return undefined;
        const previouslyFocused = document.activeElement;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        cartCloseRef.current?.focus();

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                setTrayDrawerOpen(false);
                return;
            }
            if (event.key !== 'Tab' || !cartDialogRef.current) return;

            const focusable = cartDialogRef.current.querySelectorAll(
                'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
            );
            if (!focusable.length) {
                event.preventDefault();
                return;
            }
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && (document.activeElement === first || !cartDialogRef.current.contains(document.activeElement))) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && (document.activeElement === last || !cartDialogRef.current.contains(document.activeElement))) {
                event.preventDefault();
                first.focus();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = previousOverflow;
            if (previouslyFocused?.isConnected) previouslyFocused.focus();
        };
    }, [trayDrawerOpen]);

    useEffect(() => {
        if (currentStep === 'checkout') {
            document.getElementById('checkout-heading')?.focus();
        }
    }, [currentStep]);

    const stepState = [
        { key: 'type', label: 'Fulfillment', complete: Boolean(orderType), current: choosingMode },
        { key: 'order', label: 'Menu', complete: inCheckout, current: inMenuStep },
        { key: 'checkout', label: 'Checkout', complete: false, current: inCheckout }
    ];

    return (
        <div className="order-workspace min-h-screen overflow-x-clip bg-[var(--maleq-workspace)] text-slate-900">
            <style>{`
                @media (prefers-reduced-motion: reduce) {
                    .order-workspace *, .order-workspace *::before, .order-workspace *::after {
                        animation-duration: .01ms !important;
                        animation-iteration-count: 1 !important;
                        transition-duration: .01ms !important;
                        scroll-behavior: auto !important;
                    }
                }
            `}</style>

            <div className="flex min-h-screen">
                <aside className="hidden w-[72px] shrink-0 flex-col items-center border-r border-slate-200 bg-white py-5 md:flex" aria-label="Main navigation">
                    <Link to="/customer/dashboard" aria-label="Maleq Cuisine home" className="mb-8 grid h-10 w-10 place-items-center rounded-xl bg-[var(--color-brand-primary-hover)] font-display text-lg font-bold text-white transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary-hover)] motion-reduce:transform-none">
                        M
                    </Link>
                    <nav className="flex flex-1 flex-col items-center gap-2">
                        <Link to="/customer/dashboard" aria-label="Home" title="Home" className="grid h-11 w-11 place-items-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary-hover)]">
                            <RailIcon name="home" />
                        </Link>
                        <span aria-current="page" title="Order menu" className="grid h-11 w-11 place-items-center rounded-xl bg-orange-50 text-[var(--maleq-accent)]">
                            <span className="sr-only">Order menu, current page</span>
                            <RailIcon name="menu" />
                        </span>
                        <Link to="/customer/orders" aria-label="Order history" title="Order history" className="grid h-11 w-11 place-items-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary-hover)]">
                            <RailIcon name="orders" />
                        </Link>
                        <Link to="/track-order" aria-label="Track an order" title="Track an order" className="grid h-11 w-11 place-items-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary-hover)]">
                            <RailIcon name="tracking" />
                        </Link>
                    </nav>
                    <button type="button" onClick={handleClose} aria-label="Close ordering and return home" title="Close ordering" className="grid h-11 w-11 place-items-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary-hover)]">
                        <RailIcon name="close" />
                    </button>
                </aside>

                <div className="flex min-w-0 flex-1 flex-col">
                    <header className="sticky top-0 z-30 flex min-h-[72px] items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
                        <div className="flex min-w-0 items-center gap-3">
                            <Link to="/customer/dashboard" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[var(--color-brand-primary-hover)] font-display text-base font-bold text-white transition-transform hover:-translate-y-0.5 motion-reduce:transform-none md:hidden" aria-label="Maleq Cuisine home">M</Link>
                            <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-slate-500">Maleq Cuisine <span className="px-1 text-slate-300">/</span> Ordering</p>
                                <h1 className="truncate font-display text-lg font-bold leading-tight text-slate-900 sm:text-xl">
                                    {inCheckout ? 'Review your order' : choosingMode ? 'Start an order' : 'Build your order'}
                                </h1>
                            </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2 sm:gap-4">
                            <ol className="hidden items-center gap-2 text-xs font-semibold sm:flex" aria-label="Order progress">
                                {stepState.map((step, index) => (
                                    <li key={step.key} className="flex items-center gap-2">
                                        <span className={`flex items-center gap-1.5 ${step.current ? 'text-[var(--maleq-accent)]' : step.complete ? 'text-emerald-700' : 'text-slate-400'}`} aria-current={step.current ? 'step' : undefined}>
                                            <span className={`grid h-6 w-6 place-items-center rounded-full text-[10px] font-bold ${step.current ? 'bg-[var(--color-brand-primary-hover)] text-white' : step.complete ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                                                {step.complete ? '✓' : index + 1}
                                            </span>
                                            {step.label}
                                        </span>
                                        {index < stepState.length - 1 && <span className="text-slate-300" aria-hidden="true">/</span>}
                                    </li>
                                ))}
                            </ol>
                            <button type="button" onClick={handleClose} className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary-hover)]" aria-label="Close ordering">
                                <span className="hidden sm:inline">Close</span><RailIcon name="close" />
                            </button>
                        </div>
                    </header>

                    <div className={`grid min-w-0 flex-1 ${inMenuStep ? 'md:grid-cols-[minmax(0,1fr)_280px]' : 'grid-cols-1'}`}>
                        <main className={`min-w-0 px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pt-8 ${inMenuStep ? 'md:pb-8' : 'pb-8'}`}>
                            {choosingMode && (
                                <section className="mx-auto max-w-5xl motion-safe:animate-fade-in-up motion-reduce:animate-none" aria-labelledby="fulfillment-heading">
                                    <div className="mb-7 max-w-2xl">
                                        <p className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-[var(--maleq-accent)]">Choose how to receive your order</p>
                                        <h2 id="fulfillment-heading" className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">How would you like your meal?</h2>
                                        <p className="mt-2 text-sm leading-6 text-slate-600">Select a fulfillment option to see the details and menu for your order.</p>
                                    </div>
                                    <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                                        {orderMethods.map((method, index) => (
                                            <button key={method.type} type="button" onClick={() => selectOrderType(method.type)} className="group flex min-h-[218px] flex-col items-start rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-transform duration-200 hover:-translate-y-1 hover:border-orange-200 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary-hover)] motion-reduce:transform-none">
                                                <div className="mb-6 flex w-full items-center justify-between">
                                                    <span className="grid h-12 w-12 place-items-center rounded-xl bg-orange-50 text-[var(--maleq-accent)] transition-transform duration-200 group-hover:scale-105 motion-reduce:transform-none">
                                                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">{method.icon}</svg>
                                                    </span>
                                                    <span className="text-xs font-semibold tabular-nums text-slate-400">0{index + 1}</span>
                                                </div>
                                                <span className="font-display text-xl font-bold text-slate-900 transition-colors group-hover:text-[var(--maleq-accent)]">{method.title}</span>
                                                <span className="mt-1 text-sm leading-5 text-slate-500">{method.description}</span>
                                                <span className="mt-auto flex w-full items-center justify-between pt-5 text-xs font-semibold text-[var(--maleq-accent)]">
                                                    {method.note}<span className="text-base transition-transform group-hover:translate-x-1 motion-reduce:transform-none" aria-hidden="true">→</span>
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                </section>
                            )}

                            {inMenuStep && (
                                <section className="motion-safe:animate-fade-in-up motion-reduce:animate-none" aria-labelledby="catalog-heading">
                                    <div className="mb-6 flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
                                        <div>
                                            <p className="mb-1 text-xs font-bold uppercase tracking-[.15em] text-[var(--maleq-accent)]">Menu</p>
                                            <h2 id="catalog-heading" className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                                                {orderType === 'delivery' && 'Campus delivery'}
                                                {orderType === 'pickup' && 'Counter pickup'}
                                                {orderType === 'dine_in' && 'Dine in'}
                                            </h2>
                                            <p className="mt-1 text-sm text-slate-500">Choose your dishes and add them to your order.</p>
                                        </div>
                                        <button type="button" onClick={() => { setOrderType(null); setCurrentStep('type'); }} className="inline-flex min-h-10 items-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition-colors hover:border-orange-200 hover:bg-orange-50/50 hover:text-[var(--maleq-accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary-hover)] sm:self-auto">
                                            <span aria-hidden="true">←</span> Change fulfillment
                                        </button>
                                    </div>
                                    <div className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm sm:p-5">
                                        {orderType === 'delivery' && <DeliveryFlow />}
                                        {orderType === 'pickup' && <PickupFlow />}
                                        {orderType === 'dine_in' && <DineInFlow />}
                                    </div>
                                </section>
                            )}

                            {inCheckout && (
                                <section className="mx-auto max-w-5xl motion-safe:animate-fade-in-up motion-reduce:animate-none" aria-labelledby="checkout-heading">
                                    <div className="mb-6 flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
                                        <div>
                                            <p className="mb-1 text-xs font-bold uppercase tracking-[.15em] text-[var(--maleq-accent)]">Checkout</p>
                                            <h2 id="checkout-heading" tabIndex={-1} className="font-display text-3xl font-bold tracking-tight text-slate-900 focus:outline-none sm:text-4xl">Review and confirm</h2>
                                        </div>
                                        <button type="button" onClick={() => setCurrentStep('order')} className="inline-flex min-h-10 items-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary-hover)] sm:self-auto">
                                            <span aria-hidden="true">←</span> Back to menu
                                        </button>
                                    </div>
                                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"><Checkout /></div>
                                </section>
                            )}
                        </main>

                        {inMenuStep && (
                            <aside className="hidden min-w-0 border-l border-slate-200 bg-white md:block" aria-label="Current order">
                                <div className="sticky top-[72px] flex max-h-[calc(100vh-72px)] flex-col p-4 xl:p-5 2xl:p-6">
                                    <div className="mb-4 flex items-start justify-between border-b border-slate-100 pb-4">
                                        <div>
                                            <p className="text-xs font-semibold text-slate-500">Order summary</p>
                                            <h2 className="mt-1 font-display text-xl font-bold text-slate-900">Current order</h2>
                                        </div>
                                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold tabular-nums text-slate-600">{cartCount} {cartCount === 1 ? 'item' : 'items'}</span>
                                    </div>
                                    <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                                        <Cart onProceedToCheckout={() => setCurrentStep('checkout')} />
                                    </div>
                                </div>
                            </aside>
                        )}
                    </div>
                </div>
            </div>

            {inMenuStep && (
                <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 p-3 pb-[max(.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_28px_rgba(15,23,42,.08)] backdrop-blur-sm md:hidden">
                    <button ref={trayTriggerRef} type="button" onClick={() => setTrayDrawerOpen(true)} aria-haspopup="dialog" aria-expanded={trayDrawerOpen} aria-controls={trayDrawerOpen ? 'mobile-order-dialog' : undefined} className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl bg-[var(--color-brand-primary-hover)] px-4 text-left text-white transition-colors hover:bg-[var(--maleq-accent)]">
                        <span className="flex items-center gap-2.5">
                            <RailIcon name="bag" />
                            <span className="text-sm font-semibold">Your order <span className="ml-1 rounded-full bg-white/20 px-2 py-0.5 text-xs tabular-nums">{cartCount}</span></span>
                        </span>
                        <span className="flex items-center gap-3 text-sm font-bold tabular-nums">RM {calculateTotal()} <span aria-hidden="true">↑</span></span>
                    </button>
                </div>
            )}

            {trayDrawerOpen && inMenuStep && (
                <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-0 backdrop-blur-sm sm:items-center sm:p-4 md:hidden" onMouseDown={(event) => { if (event.target === event.currentTarget) setTrayDrawerOpen(false); }}>
                    <section id="mobile-order-dialog" ref={cartDialogRef} role="dialog" aria-modal="true" aria-labelledby="mobile-cart-heading" className="max-h-[90vh] w-full overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-5 shadow-2xl motion-safe:animate-fade-in-up motion-reduce:animate-none sm:max-w-lg sm:rounded-2xl">
                        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                            <div>
                                <p className="text-xs font-semibold text-slate-500">{cartCount} {cartCount === 1 ? 'item' : 'items'}</p>
                                <h2 id="mobile-cart-heading" className="font-display text-xl font-bold text-slate-900">Current order</h2>
                            </div>
                            <button ref={cartCloseRef} type="button" onClick={() => setTrayDrawerOpen(false)} aria-label="Close current order" className="grid h-10 w-10 place-items-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-900">
                                <RailIcon name="close" />
                            </button>
                        </div>
                        <Cart onProceedToCheckout={() => { setTrayDrawerOpen(false); setCurrentStep('checkout'); }} />
                    </section>
                </div>
            )}
        </div>
    );
}
