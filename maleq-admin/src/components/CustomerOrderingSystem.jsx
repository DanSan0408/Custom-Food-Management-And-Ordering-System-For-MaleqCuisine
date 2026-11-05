import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { OrderContext } from '../context/orderContextValue';
import Header from './Header';
import DeliveryFlow from './DeliveryFlow';
import PickupFlow from './PickupFlow';
import DineInFlow from './DineInFlow';
import Checkout from './Checkout';
import Cart from './Cart';

const orderMethods = [
  {
    type: 'delivery',
    title: 'Campus delivery',
    description: 'Direct delivery to your hostel, faculty, or campus spot.',
    icon: (
      <svg className="ic w-6 h-6" viewBox="0 0 24 24">
        <path d="M3 6h11v11H3z" />
        <path d="M14 10h4l3 3v4h-7z" />
        <circle cx="7.5" cy="18" r="1.5" />
        <circle cx="17.5" cy="18" r="1.5" />
      </svg>
    )
  },
  {
    type: 'pickup',
    title: 'Counter pickup',
    description: 'Order ahead and collect quickly from the pickup counter.',
    icon: (
      <svg className="ic w-6 h-6" viewBox="0 0 24 24">
        <path d="M4 9h16l-1 11H5L4 9Z" />
        <path d="M8 9V6a4 4 0 0 1 8 0v3" />
      </svg>
    )
  },
  {
    type: 'dine_in',
    title: 'Dine in',
    description: 'Take a table and order your meal from your seat.',
    icon: (
      <svg className="ic w-6 h-6" viewBox="0 0 24 24">
        <path d="M3 10h18M4 14h16M6 10v10M18 10v10M12 14v6" />
        <path d="M5 5h14v5H5z" />
      </svg>
    )
  }
];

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

  const itemCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const choosingMode = !orderType || currentStep === 'landing' || currentStep === 'type';
  const inMenuStep = Boolean(orderType) && currentStep === 'order';
  const inCheckout = currentStep === 'checkout';

  const selectOrderType = (type) => {
    setOrderType(type);
    setCurrentStep('order');
  };

  return (
    <div className="min-h-screen bg-[var(--ground)] text-[var(--text)] flex flex-col">
      <Header />

      <main className="w-full flex-1 max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {choosingMode && (
          <section className="space-y-6">
            <div>
              <span className="tag tm mb-2">Order fulfillment</span>
              <h1 style={{ fontSize: '28px' }}>How would you like to order?</h1>
              <p className="muted text-sm mt-1">Choose an option to begin browsing the menu.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {orderMethods.map((method, index) => (
                <button
                  key={method.type}
                  type="button"
                  onClick={() => selectOrderType(method.type)}
                  className="card p-6 text-left hover:border-[var(--accent)] hover:shadow-sm transition-all flex flex-col justify-between min-h-[180px]"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-10 h-10 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
                        {method.icon}
                      </div>
                      <span className="text-xs muted font-mono">0{index + 1}</span>
                    </div>
                    <h3 style={{ fontSize: '18px' }} className="mb-1 text-[var(--ink)]">
                      {method.title}
                    </h3>
                    <p className="muted text-xs leading-relaxed">{method.description}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[var(--rule)] flex items-center justify-between text-xs font-semibold text-[var(--accent)]">
                    <span>Select</span>
                    <span>→</span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {inMenuStep && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--rule)] pb-4">
              <div>
                <span className="tag tm mb-1 capitalize">{orderType?.replace('_', ' ')}</span>
                <h1 style={{ fontSize: '24px' }}>Choose your dishes</h1>
                <p className="muted text-sm">Select items and customize with kitchen notes.</p>
              </div>
              <button
                type="button"
                className="btn outline sm self-start sm:self-auto"
                onClick={() => {
                  setOrderType(null);
                  setCurrentStep('type');
                }}
              >
                Change order type
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-8">
                {orderType === 'delivery' && <DeliveryFlow />}
                {orderType === 'pickup' && <PickupFlow />}
                {orderType === 'dine_in' && <DineInFlow />}
              </div>

              {/* Right Order Summary sidebar for desktop */}
              <aside className="hidden lg:block lg:col-span-4 sticky top-20">
                <div className="card p-6">
                  <Cart onProceedToCheckout={() => setCurrentStep('checkout')} />
                </div>
              </aside>
            </div>
          </section>
        )}

        {inCheckout && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--rule)] pb-4">
              <div>
                <span className="tag tm mb-1">Final step</span>
                <h1 style={{ fontSize: '24px' }}>Review your order</h1>
                <p className="muted text-sm">Provide your details and complete payment.</p>
              </div>
              <button
                type="button"
                className="btn outline sm self-start sm:self-auto"
                onClick={() => setCurrentStep('order')}
              >
                ← Back to menu
              </button>
            </div>

            <Checkout />
          </section>
        )}
      </main>

      {/* Footer matching reference.html style */}
      <footer className="mt-16 py-8 px-4 border-t border-[var(--rule)] bg-white text-center text-xs text-[var(--muted)] space-y-2">
        <div className="flex items-center justify-center gap-6 font-medium">
          <Link to="/customer/dashboard" className="text-[var(--ink)] hover:text-[var(--accent)] font-semibold">Maleq Cuisine</Link>
          <Link to="/customer/story" className="text-[var(--muted)] hover:text-[var(--ink)]">Our story</Link>
          <Link to="/track-order" className="text-[var(--muted)] hover:text-[var(--ink)]">Track an order</Link>
        </div>
        <p>Coast, kampung, kitchen — follow the story behind the menu.</p>
      </footer>

      {/* Mobile Cart Floating Trigger */}
      {inMenuStep && itemCount > 0 && (
        <div className="lg:hidden fixed bottom-4 left-4 right-4 z-40">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="btn primary w-full py-3.5 shadow-lg flex items-center justify-between"
          >
            <span>Your order ({itemCount})</span>
            <span>RM {calculateTotal()} ↑</span>
          </button>
        </div>
      )}

      {/* Mobile Cart Modal */}
      {cartOpen && inMenuStep && (
        <div className="scrim show flex items-end sm:items-center justify-center p-0 sm:p-4 z-50">
          <div className="card w-full max-w-lg p-6 rounded-b-none sm:rounded-lg max-h-[85vh] overflow-y-auto bg-white">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-[var(--rule)]">
              <h2 style={{ fontSize: '18px' }}>Your order</h2>
              <button className="btn outline sm" onClick={() => setCartOpen(false)}>
                Close
              </button>
            </div>
            <Cart onProceedToCheckout={() => {
              setCartOpen(false);
              setCurrentStep('checkout');
            }} />
          </div>
        </div>
      )}
    </div>
  );
}
