import { useContext, useState } from 'react';
import { OrderContext } from '../context/orderContextValue';
import MenuSelector from './MenuSelector';

const TIME_SLOTS = [
    '10:00 AM',
    '11:00 AM',
    '12:00 PM',
    '1:00 PM',
    '2:00 PM',
    '3:00 PM',
    '4:00 PM'
];

const SPECIAL_TIME_SLOTS = [
    '8:00 AM',
    '9:00 AM',
    '5:00 PM',
    '6:00 PM',
    '7:00 PM',
    '8:00 PM',
    '9:00 PM'
];

const GUEST_COUNTS = [1, 2, 3, 4, 5, 6, 7, 8, '10+'];

export default function DineInFlow() {
    const {
        tableNumber,
        setTableNumber,
        dineInTime,
        setDineInTime,
        dineInPax,
        setDineInPax,
        setCurrentStep,
        cart
    } = useContext(OrderContext);

    const [step, setStep] = useState(dineInTime && dineInPax ? 'menu' : 'booking');
    const [error, setError] = useState('');

    const handleContinueToMenu = () => {
        if (!dineInTime) {
            setError('Please select an arrival time slot.');
            return;
        }
        if (!dineInPax) {
            setError('Please select the number of guests.');
            return;
        }
        setError('');
        setStep('menu');
    };

    const handleProceedToCheckout = () => {
        if (cart.length === 0) {
            alert('Your order is empty. Please add at least one dish from the menu.');
            return;
        }
        setCurrentStep('checkout');
    };

    return (
        <div className="space-y-6">
            {step === 'booking' ? (
                <div className="card p-6 space-y-6">
                    <div>
                        <span className="tag tm mb-2">Dine-in reservation</span>
                        <h2 style={{ fontSize: '24px' }}>Book your table</h2>
                        <p className="muted text-sm mt-1">
                            Choose your arrival time and guest count before pre-ordering your food.
                        </p>
                    </div>

                    {error && (
                        <div className="card p-3 border border-[var(--late)] bg-[#FCE4E1] text-[var(--late)] text-sm">
                            {error}
                        </div>
                    )}

                    {/* Arrival Time Selection */}
                    <div className="space-y-2">
                        <label className="label">Select arrival time</label>
                        <div className="chips">
                            {TIME_SLOTS.map((time) => (
                                <button
                                    key={time}
                                    type="button"
                                    onClick={() => {
                                        setDineInTime(time);
                                        setError('');
                                    }}
                                    className={`chip ${dineInTime === time ? 'on' : ''}`}
                                >
                                    {time}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Extended hours */}
                    <div className="space-y-2">
                        <label className="label">Morning / Evening hours</label>
                        <div className="chips">
                            {SPECIAL_TIME_SLOTS.map((time) => (
                                <button
                                    key={time}
                                    type="button"
                                    onClick={() => {
                                        setDineInTime(time);
                                        setError('');
                                    }}
                                    className={`chip ${dineInTime === time ? 'on' : ''}`}
                                >
                                    {time}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Number of Guests */}
                    <div className="space-y-2">
                        <label className="label">Number of guests</label>
                        <div className="chips">
                            {GUEST_COUNTS.map((count) => (
                                <button
                                    key={count}
                                    type="button"
                                    onClick={() => {
                                        setDineInPax(count);
                                        setError('');
                                    }}
                                    className={`chip ${dineInPax === count ? 'on' : ''}`}
                                >
                                    {count} {typeof count === 'number' && count === 1 ? 'guest' : 'guests'}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Optional Table Number */}
                    <div className="fld max-w-xs">
                        <label className="label" htmlFor="table-num">Table number (optional if already seated)</label>
                        <input
                            id="table-num"
                            type="text"
                            placeholder="e.g. Table 4"
                            value={tableNumber || ''}
                            onChange={(e) => setTableNumber(e.target.value)}
                        />
                    </div>

                    {/* Continue Button */}
                    <button
                        type="button"
                        onClick={handleContinueToMenu}
                        className="btn accent lg w-full"
                    >
                        Continue to menu
                    </button>
                </div>
            ) : (
                <div className="space-y-6">
                    {/* Booking summary banner */}
                    <div className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <span className="tag tm mb-1">Dine in details</span>
                            <div className="font-semibold text-[var(--ink)] text-base">
                                {dineInTime} · {dineInPax} {dineInPax === 1 ? 'Guest' : 'Guests'}
                                {tableNumber ? ` · ${tableNumber}` : ''}
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setStep('booking')}
                            className="btn outline sm self-start sm:self-auto"
                        >
                            Change details
                        </button>
                    </div>

                    {/* Menu Selector */}
                    <MenuSelector />

                    {/* Proceed Button */}
                    <button
                        type="button"
                        onClick={handleProceedToCheckout}
                        className="btn accent lg w-full"
                    >
                        Proceed to checkout
                    </button>
                </div>
            )}
        </div>
    );
}
