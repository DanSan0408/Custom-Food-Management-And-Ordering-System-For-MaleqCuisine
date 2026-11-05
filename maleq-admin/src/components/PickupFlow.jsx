import { useCallback, useState, useEffect, useContext } from 'react';
import { OrderContext } from '../context/orderContextValue';
import MenuSelector from './MenuSelector';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export default function PickupFlow() {
    const [branches, setBranches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showMap, setShowMap] = useState(null);
    
    const { selectedBranch, setSelectedBranch, setCurrentStep } = useContext(OrderContext);

    const fetchBranches = useCallback(async () => {
        try {
            setLoading(true);
            const response = await axios.get(`${API_BASE}/api/orders/branches`);
            setBranches(response.data.branches || []);
            setError(null);
        } catch (err) {
            setError('Failed to load restaurant branches');
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchBranches();
    }, [fetchBranches]);

    const handleSelectBranch = (branchId) => {
        setSelectedBranch(branchId);
    };

    const handleProceedToCheckout = () => {
        if (!selectedBranch) {
            alert('Please select a restaurant branch for counter pickup');
            return;
        }
        setCurrentStep('checkout');
    };

    const getMapEmbedUrl = (latitude, longitude) => {
        return `https://www.openstreetmap.org/export/embed.html?bbox=${longitude - 0.01},${latitude - 0.01},${longitude + 0.01},${latitude + 0.01}&layer=mapnik&marker=${latitude},${longitude}`;
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center py-12">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--accent)] border-t-transparent"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <span className="tag tm mb-2">Counter pickup</span>
                <h2 style={{ fontSize: '24px' }}>Select pickup location</h2>
                <p className="muted text-sm mt-1">
                    Choose the outlet where you will collect your order.
                </p>
            </div>

            {error && (
                <div className="card p-4 border border-[var(--late)] bg-[#FCE4E1] text-[var(--late)] text-sm">
                    {error}
                </div>
            )}

            {/* Branch Selection Cards */}
            <div className="space-y-3">
                {branches.map(branch => {
                    const isSelected = selectedBranch === branch.id;
                    return (
                        <div
                            key={branch.id}
                            className={`card p-4 cursor-pointer transition-all ${
                                isSelected ? 'border-[var(--accent)] shadow-sm' : 'hover:border-[#bdb5a9]'
                            }`}
                            onClick={() => handleSelectBranch(branch.id)}
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 style={{ fontSize: '17px' }}>{branch.name}</h3>
                                        {isSelected && <span className="tag t2">Selected</span>}
                                    </div>
                                    <p className="muted text-sm mt-1">{branch.address}</p>
                                    {branch.phone && (
                                        <p className="muted text-xs mt-1">Contact: {branch.phone}</p>
                                    )}
                                </div>
                                <div className="flex items-center gap-2">
                                    {branch.latitude && branch.longitude && (
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setShowMap(showMap === branch.id ? null : branch.id);
                                            }}
                                            className="btn outline sm"
                                        >
                                            {showMap === branch.id ? 'Hide map' : 'Map'}
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        className={`btn sm ${isSelected ? 'accent' : 'outline'}`}
                                    >
                                        {isSelected ? 'Selected' : 'Choose'}
                                    </button>
                                </div>
                            </div>

                            {/* Map Container */}
                            {showMap === branch.id && branch.latitude && branch.longitude && (
                                <div className="mt-3 pt-3 border-t border-[var(--rule)]">
                                    <iframe
                                        width="100%"
                                        height="220"
                                        frameBorder="0"
                                        scrolling="no"
                                        marginHeight="0"
                                        marginWidth="0"
                                        src={getMapEmbedUrl(branch.latitude, branch.longitude)}
                                        className="rounded border border-[var(--rule)]"
                                        title={`Map for ${branch.name}`}
                                    />
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {branches.length === 0 && (
                <div className="card p-12 text-center muted">
                    No restaurant branches available.
                </div>
            )}

            {/* Menu Selector */}
            <div className="pt-4 border-t border-[var(--rule)]">
                <MenuSelector />
            </div>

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
