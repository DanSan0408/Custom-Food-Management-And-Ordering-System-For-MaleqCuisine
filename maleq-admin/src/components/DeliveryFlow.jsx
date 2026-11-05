import { useCallback, useState, useEffect, useContext } from 'react';
import { OrderContext } from '../context/orderContextValue';
import MenuSelector from './MenuSelector';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export default function DeliveryFlow() {
    const [sessions, setSessions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showSessions, setShowSessions] = useState(true);
    
    const { deliverySessionId, setDeliverySessionId, setCurrentStep } = useContext(OrderContext);

    const fetchDeliverySessions = useCallback(async () => {
        try {
            setLoading(true);
            const response = await axios.get(`${API_BASE}/api/orders/delivery-sessions`);
            setSessions(response.data.sessions || []);
            setError(null);
        } catch (err) {
            setError('Failed to load delivery sessions');
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDeliverySessions();
    }, [fetchDeliverySessions]);

    const canSelectSession = (session) => {
        return session.current_orders < session.max_orders;
    };

    const handleSelectSession = (sessionId) => {
        setDeliverySessionId(sessionId);
        setShowSessions(false);
    };

    const handleBackToSessions = () => {
        setShowSessions(true);
    };

    const handleProceedToCheckout = () => {
        if (!deliverySessionId) {
            alert('Please select a delivery session');
            return;
        }
        setCurrentStep('checkout');
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center py-12">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--accent)] border-t-transparent"></div>
            </div>
        );
    }

    if (showSessions) {
        return (
            <div className="space-y-6">
                <div>
                    <span className="tag tm mb-2">Campus delivery</span>
                    <h2 style={{ fontSize: '24px' }}>Choose a delivery session</h2>
                    <p className="muted text-sm mt-1">
                        Select a morning or evening delivery slot for your campus location.
                    </p>
                </div>
                
                {error && (
                    <div className="card p-4 border border-[var(--late)] bg-[#FCE4E1] text-[var(--late)] text-sm">
                        {error}
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {sessions.map(session => {
                        const available = canSelectSession(session);
                        const isSelected = deliverySessionId === session.id;
                        const spotsLeft = session.max_orders - session.current_orders;

                        return (
                            <div
                                key={session.id}
                                className={`card p-5 flex flex-col justify-between transition-all ${
                                    isSelected ? 'border-[var(--accent)] shadow-sm' : ''
                                } ${!available ? 'opacity-50' : ''}`}
                            >
                                <div>
                                    <div className="flex justify-between items-start mb-2">
                                        <h3 style={{ fontSize: '18px' }}>
                                            {session.session_type === 'morning' ? '🌅 Morning' : '🌙 Evening'} session
                                        </h3>
                                        <span className={`tag ${available ? 't2' : 'tl'}`}>
                                            {available ? `${spotsLeft} spots left` : 'Full'}
                                        </span>
                                    </div>
                                    <p className="muted text-sm">
                                        Time window: {session.start_time} – {session.end_time}
                                    </p>
                                </div>

                                <div className="mt-4 pt-3 border-t border-[var(--rule)]">
                                    <button
                                        type="button"
                                        onClick={() => handleSelectSession(session.id)}
                                        disabled={!available}
                                        className={`btn w-full ${isSelected ? 'accent' : available ? 'outline' : 'outline'}`}
                                    >
                                        {available ? (isSelected ? 'Selected' : 'Select session') : 'Session full'}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {sessions.length === 0 && (
                    <div className="card p-12 text-center muted">
                        No delivery sessions available for today.
                    </div>
                )}
            </div>
        );
    }

    const currentSession = sessions.find(s => s.id === deliverySessionId);

    return (
        <div className="space-y-6">
            {/* Selected Session Banner */}
            {currentSession && (
                <div className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <span className="tag tm mb-1">Selected delivery session</span>
                        <div className="font-semibold text-[var(--ink)] text-base">
                            {currentSession.session_type === 'morning' ? 'Morning Session' : 'Evening Session'} ({currentSession.start_time} – {currentSession.end_time})
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={handleBackToSessions}
                        className="btn outline sm self-start sm:self-auto"
                    >
                        Change session
                    </button>
                </div>
            )}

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
    );
}
