import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { OrderContext } from '../context/orderContextValue';
import DeliveryFlow from './DeliveryFlow';
import PickupFlow from './PickupFlow';
import DineInFlow from './DineInFlow';
import Checkout from './Checkout';
import Cart from './Cart';

const orderMethods = [
  {
    type: 'delivery',
    title: 'Campus delivery',
    description: 'Choose a campus or hostel delivery session.',
    detail: 'Delivery',
    icon: <><path d="M3 6h11v11H3z" /><path d="M14 10h4l3 3v4h-7z" /><circle cx="7.5" cy="18" r="1.5" /><circle cx="17.5" cy="18" r="1.5" /></>
  },
  {
    type: 'pickup',
    title: 'Counter pickup',
    description: 'Choose an outlet and collect your order there.',
    detail: 'Pickup',
    icon: <><path d="M4 9h16l-1 11H5L4 9Z" /><path d="M8 9V6a4 4 0 0 1 8 0v3" /></>
  },
  {
    type: 'dine_in',
    title: 'Dine in',
    description: 'Reserve a table and order from your seat.',
    detail: 'Dine in',
    icon: <><path d="M3 10h18M4 14h16M6 10v10M18 10v10M12 14v6" /><path d="M5 5h14v5H5z" /></>
  }
];

function ServiceIcon({ children }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
      {children}
    </svg>
  );
}

function BasketIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <path d="M4 9h16l-1 11H5L4 9Z" />
      <path d="M8 9V6a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

export default function CustomerOrderingSystem() {
  const {
    orderType,
    currentStep,
    setOrderType,
    setCurrentStep,
    cart,
    calculateTotal
  } = useContext(OrderContext);
  const [cartOpen, setCartOpen] = useState(false);
  const cartDialogRef = useRef(null);
  const cartCloseRef = useRef(null);

  const itemCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const choosingMode = !orderType || currentStep === 'landing' || currentStep === 'type';
  const inMenuStep = Boolean(orderType) && currentStep === 'order';
  const inCheckout = currentStep === 'checkout';
  const currentMethod = orderMethods.find((method) => method.type === orderType);

  const selectOrderType = (type) => {
    setOrderType(type);
    setCurrentStep('order');
  };

  const openCurrentOrder = () => {
    if (!orderType) {
      setCurrentStep('type');
      return;
    }
    setCurrentStep('order');
    if (window.matchMedia('(max-width: 800px)').matches) {
      setCartOpen(true);
      return;
    }
    setCartOpen(false);
    window.requestAnimationFrame(() => document.querySelector('.customer-order-summary')?.scrollIntoView({ block: 'start' }));
  };

  useEffect(() => {
    if (!cartOpen) return undefined;

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cartCloseRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setCartOpen(false);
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
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [cartOpen]);

  useEffect(() => {
    if (currentStep === 'checkout') document.getElementById('customer-checkout-heading')?.focus();
  }, [currentStep]);

  return (
    <div className="customer-order-page min-h-screen overflow-x-clip">
      <header className="customer-order-header">
        <div className="customer-order-header-inner">
          <Link to="/customer/dashboard" className="customer-order-brand" aria-label="Maleq Cuisine home">
            <span className="customer-order-brand-mark" aria-hidden="true">M</span>
            <span>Maleq<span className="customer-order-brand-dot">.</span><small>Cuisine</small></span>
          </Link>

          <nav className="customer-order-nav" aria-label="Customer navigation">
            <Link to="/customer/dashboard">Home</Link>
            <Link to="/customer/story">Our story</Link>
            <Link to="/track-order">Track an order</Link>
          </nav>

          <div className="customer-order-header-actions">
            {itemCount > 0 && (
              <button
                type="button"
                onClick={openCurrentOrder}
                className="customer-order-cart-link"
                aria-label={`Open order with ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}
              >
                <BasketIcon /><span>Order</span><b>{itemCount}</b>
              </button>
            )}
            <Link to="/customer/dashboard" className="customer-order-back-link">Back to home</Link>
          </div>
        </div>
      </header>

      <main>
        {choosingMode && (
            <section id="order-methods" className="customer-order-methods" aria-labelledby="order-methods-heading">
              <div className="customer-order-section-intro">
                <p className="customer-order-section-kicker">Set the table</p>
                <h2 id="order-methods-heading">How would you like to order?</h2>
                <p>Choose an option to see the menu and the details for your order.</p>
              </div>
              <div className="customer-order-method-grid">
                {orderMethods.map((method, index) => (
                  <button key={method.type} type="button" onClick={() => selectOrderType(method.type)} className="customer-order-method-card">
                    <span className="customer-order-method-number">0{index + 1}</span>
                    <span className="customer-order-method-icon"><ServiceIcon>{method.icon}</ServiceIcon></span>
                    <span className="customer-order-method-copy">
                      <strong>{method.title}</strong>
                      <small>{method.description}</small>
                    </span>
                    <span className="customer-order-method-arrow" aria-hidden="true">↗</span>
                  </button>
                ))}
              </div>
              <div className="customer-order-method-trim" aria-hidden="true" />
            </section>
        )}

        {inMenuStep && (
          <section className="customer-order-main" aria-labelledby="customer-menu-title">
            <div className="customer-order-page-intro">
              <div>
                <p className="customer-order-section-kicker">{currentMethod?.detail || 'Your order'}</p>
                <h1 id="customer-menu-title">Choose your dishes</h1>
                <p>Browse the menu, add a kitchen note, and shape your meal.</p>
              </div>
              <button type="button" className="customer-order-change-method" onClick={() => { setOrderType(null); setCurrentStep('type'); }}>
                Change order type <span aria-hidden="true">↗</span>
              </button>
            </div>

            <div className="customer-order-content-grid">
              <div className="customer-order-flow-card">
                {orderType === 'delivery' && <DeliveryFlow />}
                {orderType === 'pickup' && <PickupFlow />}
                {orderType === 'dine_in' && <DineInFlow />}
              </div>
              <aside className="customer-order-summary" aria-label="Current order">
                <div className="customer-order-summary-heading">
                  <div>
                    <p>Your selection</p>
                    <h2>Order basket</h2>
                  </div>
                  <span>{itemCount} {itemCount === 1 ? 'item' : 'items'}</span>
                </div>
                <Cart onProceedToCheckout={() => setCurrentStep('checkout')} />
              </aside>
            </div>
          </section>
        )}

        {inCheckout && (
          <section className="customer-checkout" aria-labelledby="customer-checkout-heading">
            <div className="customer-order-page-intro">
              <div>
                <p className="customer-order-section-kicker">Step 3 · Checkout</p>
                <h1 id="customer-checkout-heading" tabIndex={-1}>Review your order</h1>
                <p>Check your details and confirm your order.</p>
              </div>
              <button type="button" className="customer-order-change-method" onClick={() => setCurrentStep('order')}>
                Back to menu <span aria-hidden="true">↗</span>
              </button>
            </div>
            <div className="customer-checkout-panel"><Checkout /></div>
          </section>
        )}
      </main>

      <footer className="customer-order-footer">
        <Link to="/customer/dashboard" className="customer-order-footer-brand">Maleq<span>.</span></Link>
        <p>Coast, kampung, kitchen — follow the story behind the menu.</p>
        <nav aria-label="Footer navigation">
          <Link to="/customer/story">Our story</Link>
          <Link to="/track-order">Track an order</Link>
        </nav>
      </footer>

      {inMenuStep && (
        <div className="customer-order-mobile-bar">
          <button type="button" aria-haspopup="dialog" aria-expanded={cartOpen} aria-controls={cartOpen ? 'customer-order-cart-dialog' : undefined} onClick={() => setCartOpen(true)}>
            <span className="customer-order-mobile-label"><BasketIcon /> Your order <b>{itemCount}</b></span>
            <span className="customer-order-mobile-total">RM {calculateTotal()} <span aria-hidden="true">↑</span></span>
          </button>
        </div>
      )}

      {cartOpen && inMenuStep && (
        <div className="customer-order-drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setCartOpen(false); }}>
          <section id="customer-order-cart-dialog" ref={cartDialogRef} role="dialog" aria-modal="true" aria-labelledby="customer-order-cart-title" className="customer-order-drawer">
            <div className="customer-order-drawer-heading">
              <div><p>{itemCount} {itemCount === 1 ? 'item' : 'items'}</p><h2 id="customer-order-cart-title">Your order</h2></div>
              <button ref={cartCloseRef} type="button" onClick={() => setCartOpen(false)} aria-label="Close order basket">×</button>
            </div>
            <Cart onProceedToCheckout={() => { setCartOpen(false); setCurrentStep('checkout'); }} />
          </section>
        </div>
      )}
    </div>
  );
}
