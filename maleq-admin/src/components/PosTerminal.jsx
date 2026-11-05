import { useState, useEffect, useMemo, useCallback } from 'react';
import axios from 'axios';
import food1 from '../assets/food1.jpg';
import food2 from '../assets/food2.jpeg';
import food3 from '../assets/food3.jpeg';
import food4 from '../assets/food4.jpeg';
import food5 from '../assets/food5.jpeg';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const FALLBACK_MENU = [
    {
        id: 1,
        name: 'Nasi Ayam Penyet Sambal Gesek',
        category: 'Signature & Rice',
        price: 13.90,
        description: 'Crispy smash fried chicken served with authentic spicy sambal gesek, fresh tempeh, tofu & warm rice.',
        image_url: food1,
        is_available: true,
        tag: 'Best Seller'
    },
    {
        id: 2,
        name: 'Nasi Ayam Bakar Madu Berempah',
        category: 'Signature & Rice',
        price: 14.50,
        description: 'Char-grilled chicken thigh glazed with caramelized wild honey and fragrant lemongrass spices.',
        image_url: food2,
        is_available: true,
        tag: 'Chef Choice'
    },
    {
        id: 3,
        name: 'Mee Goreng Mamak Special',
        category: 'Noodles & Soups',
        price: 9.90,
        description: 'Wok-tossed yellow noodles with savory sambal paste, bean curd, prawn fritters and fresh calamansi.',
        image_url: food3,
        is_available: true,
        tag: 'Popular'
    },
    {
        id: 4,
        name: 'Kuey Teow Goreng Kerang Basah',
        category: 'Noodles & Soups',
        price: 10.50,
        description: 'Silky flat rice noodles stir-fried with cockles, garlic chives, crunchy bean sprouts, and dark soy.',
        image_url: food4,
        is_available: true,
        tag: 'Signature'
    },
    {
        id: 5,
        name: 'Nasi Lemak Pandan Sambal Sotong',
        category: 'Signature & Rice',
        price: 15.90,
        description: 'Fragrant natural pandan coconut rice with slow-braised spicy squid sambal, peanuts, egg and anchovies.',
        image_url: food5,
        is_available: true,
        tag: 'Hot Item'
    },
    {
        id: 6,
        name: 'Sup Daging Berempah Kelantan',
        category: 'Noodles & Soups',
        price: 12.90,
        description: 'Aromatic Kelantanese beef soup infused with cardamom, cinnamon, fried shallots, and chili padi.',
        image_url: food1,
        is_available: true,
        tag: 'Hearty'
    },
    {
        id: 7,
        name: 'Keropok Lekor Terengganu Crispy',
        category: 'Sides & Snacks',
        price: 6.50,
        description: 'Crispy fish sausages freshly fried to golden crunch, served with homemade sweet chili dip.',
        image_url: food2,
        is_available: true,
        tag: 'Snack'
    },
    {
        id: 8,
        name: 'Pisang Goreng Sambal Kicap',
        category: 'Sides & Snacks',
        price: 5.50,
        description: 'Crispy batter-fried local bananas with spicy Johor-style sweet dark soy chili dip.',
        image_url: food3,
        is_available: true,
        tag: 'Sweet & Spicy'
    },
    {
        id: 9,
        name: 'Teh Tarik Kaw Pandan',
        category: 'Drinks & Beverages',
        price: 4.50,
        description: 'Frothy pulled milk tea brewed with premium Ceylon black tea leaves and fresh pandan aroma.',
        image_url: food4,
        is_available: true,
        tag: 'Must Try'
    },
    {
        id: 10,
        name: 'Sirap Bandung Cincau Ais',
        category: 'Drinks & Beverages',
        price: 4.90,
        description: 'Rose syrup milk cooler loaded with freshly shredded cooling grass jelly cubes and evaporated milk.',
        image_url: food5,
        is_available: true,
        tag: 'Refreshing'
    },
    {
        id: 11,
        name: 'Milo Dinosaur Tabur',
        category: 'Drinks & Beverages',
        price: 5.90,
        description: 'Iced malt chocolate beverage crowned with generous heaping mound of raw Milo chocolate powder.',
        image_url: food1,
        is_available: true,
        tag: 'Popular'
    },
    {
        id: 12,
        name: 'Cendol Durian Pulut Santan',
        category: 'Desserts',
        price: 8.90,
        description: 'Shaved ice with fragrant Gula Melaka syrup, fresh coconut milk, pandan jelly, red beans, and pulut.',
        image_url: food2,
        is_available: true,
        tag: 'Dessert'
    }
];

const DEFAULT_TABLES = [
    'T-01', 'T-02', 'T-03', 'T-04', 'T-05', 'T-06',
    'T-07', 'T-08', 'T-09', 'T-10', 'T-11', 'T-12'
];

export default function PosTerminal({ onOrderPlaced }) {
    // Menu & categories state
    const [menuItems, setMenuItems] = useState([]);
    const [categories, setCategories] = useState([]);
    const [branches, setBranches] = useState([]);
    const [sessions, setSessions] = useState([]);
    const [loadingMenu, setLoadingMenu] = useState(true);

    // Filters
    const [activeCategory, setActiveCategory] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');

    // Order ticket state
    const [ticketNumber, setTicketNumber] = useState(() => Math.floor(1000 + Math.random() * 9000));
    const [orderType, setOrderType] = useState('dine_in'); // 'dine_in' | 'pickup' | 'delivery'
    const [tableNumber, setTableNumber] = useState('T-01');
    const [dineInPax, setDineInPax] = useState(2);
    const [customerName, setCustomerName] = useState('Walk-in Customer');
    const [customerPhone, setCustomerPhone] = useState('012-3456789');
    const [deliveryAddress, setDeliveryAddress] = useState('Campus Residential Hall B, Room 302');
    const [deliverySessionId, setDeliverySessionId] = useState(null);
    const [branchId, setBranchId] = useState(1);

    // Ordered cart items: array of { id, menu_item_id, name, price, quantity, remarks, image_url }
    const [orderSlip, setOrderSlip] = useState([]);

    // Payment state
    const [paymentMethod, setPaymentMethod] = useState('cash'); // 'cash' | 'qr_code' | 'gateway'
    const [cashTendered, setCashTendered] = useState('');
    const [discountType, setDiscountType] = useState(0); // 0, 5%, 10%
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitSuccess, setSubmitSuccess] = useState(null); // holds receipt info
    const [errorMessage, setErrorMessage] = useState('');

    // Quick notes modal for a specific item
    const [editingRemarksItem, setEditingRemarksItem] = useState(null);
    const [remarksInput, setRemarksInput] = useState('');

    // Live clock
    const [currentTime, setCurrentTime] = useState(() => new Date());

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    // Load menu, categories, branches, sessions
    const fetchCatalog = useCallback(async () => {
        try {
            setLoadingMenu(true);
            const token = localStorage.getItem('accessToken') || localStorage.getItem('token');
            const headers = token ? { Authorization: `Bearer ${token}` } : {};

            const [menuRes, catRes, branchRes, sessionRes] = await Promise.allSettled([
                axios.get(`${API_BASE}/api/orders/menu`, { headers }),
                axios.get(`${API_BASE}/api/orders/categories`, { headers }),
                axios.get(`${API_BASE}/api/orders/branches`, { headers }),
                axios.get(`${API_BASE}/api/orders/delivery-sessions`, { headers })
            ]);

            if (menuRes.status === 'fulfilled' && menuRes.value.data?.items?.length > 0) {
                setMenuItems(menuRes.value.data.items);
            } else {
                setMenuItems(FALLBACK_MENU);
            }

            if (catRes.status === 'fulfilled' && catRes.value.data?.categories?.length > 0) {
                setCategories(catRes.value.data.categories.map(c => c.name));
            }

            if (branchRes.status === 'fulfilled' && branchRes.value.data?.branches?.length > 0) {
                setBranches(branchRes.value.data.branches);
                setBranchId(branchRes.value.data.branches[0].id);
            }

            if (sessionRes.status === 'fulfilled' && sessionRes.value.data?.sessions?.length > 0) {
                setSessions(sessionRes.value.data.sessions);
                setDeliverySessionId(sessionRes.value.data.sessions[0].id);
            }
        } catch (err) {
            console.error('POS Catalog load error:', err);
            setMenuItems(FALLBACK_MENU);
        } finally {
            setLoadingMenu(false);
        }
    }, []);

    useEffect(() => {
        fetchCatalog();
    }, [fetchCatalog]);

    // Derived category tabs
    const categoryList = useMemo(() => {
        const set = new Set();
        menuItems.forEach(item => {
            if (item.category) set.add(item.category.trim());
        });
        categories.forEach(cat => set.add(cat.trim()));
        return ['All', ...Array.from(set)];
    }, [menuItems, categories]);

    // Filtered items
    const filteredItems = useMemo(() => {
        let list = menuItems;
        if (activeCategory !== 'All') {
            list = list.filter(item => (item.category || '').toLowerCase() === activeCategory.toLowerCase());
        }
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            list = list.filter(item =>
                (item.name || '').toLowerCase().includes(q) ||
                (item.description || '').toLowerCase().includes(q) ||
                (item.category || '').toLowerCase().includes(q)
            );
        }
        return list;
    }, [menuItems, activeCategory, searchQuery]);

    // Cart calculations
    const subtotal = useMemo(() => {
        return orderSlip.reduce((sum, item) => sum + (Number(item.price) * item.quantity), 0);
    }, [orderSlip]);

    const discountAmount = useMemo(() => {
        if (!discountType || subtotal <= 0) return 0;
        return (subtotal * discountType) / 100;
    }, [subtotal, discountType]);

    const sstTax = useMemo(() => {
        return 0; // Tax inclusive
    }, []);

    const grandTotal = useMemo(() => {
        const total = subtotal - discountAmount + sstTax;
        return Math.max(0, total);
    }, [subtotal, discountAmount, sstTax]);

    // Cash change calculation
    const cashTenderedNum = Number(cashTendered) || 0;
    const changeDue = Math.max(0, cashTenderedNum - grandTotal);
    const isCashSufficient = paymentMethod !== 'cash' || cashTenderedNum >= grandTotal;

    // Cart operations
    const addItemToSlip = (item) => {
        setOrderSlip(prev => {
            const existingIndex = prev.findIndex(i => i.menu_item_id === item.id);
            if (existingIndex > -1) {
                const next = [...prev];
                next[existingIndex] = {
                    ...next[existingIndex],
                    quantity: next[existingIndex].quantity + 1
                };
                return next;
            } else {
                return [
                    ...prev,
                    {
                        menu_item_id: item.id,
                        name: item.name,
                        price: Number(item.price),
                        quantity: 1,
                        remarks: '',
                        image_url: item.image_url || food1
                    }
                ];
            }
        });
    };

    const updateItemQuantity = (menu_item_id, delta) => {
        setOrderSlip(prev => {
            return prev
                .map(item => {
                    if (item.menu_item_id === menu_item_id) {
                        const newQty = item.quantity + delta;
                        return newQty > 0 ? { ...item, quantity: newQty } : null;
                    }
                    return item;
                })
                .filter(Boolean);
        });
    };

    const removeItemFromSlip = (menu_item_id) => {
        setOrderSlip(prev => prev.filter(i => i.menu_item_id !== menu_item_id));
    };

    const getItemQuantityInSlip = (itemId) => {
        const found = orderSlip.find(i => i.menu_item_id === itemId);
        return found ? found.quantity : 0;
    };

    const handleSaveRemarks = () => {
        if (!editingRemarksItem) return;
        setOrderSlip(prev =>
            prev.map(item =>
                item.menu_item_id === editingRemarksItem.menu_item_id
                    ? { ...item, remarks: remarksInput }
                    : item
            )
        );
        setEditingRemarksItem(null);
        setRemarksInput('');
    };

    const handleClearSlip = () => {
        if (orderSlip.length > 0 && !window.confirm('Clear all items from current order ticket?')) {
            return;
        }
        setOrderSlip([]);
        setTicketNumber(Math.floor(1000 + Math.random() * 9000));
        setCashTendered('');
        setDiscountType(0);
        setErrorMessage('');
    };

    // Submit order to backend
    const handleChargeAndSubmit = async () => {
        if (orderSlip.length === 0) {
            setErrorMessage('Order ticket is empty. Please add items to proceed.');
            return;
        }

        if (paymentMethod === 'cash' && cashTenderedNum < grandTotal) {
            setErrorMessage(`Insufficient cash tendered. Total is RM ${grandTotal.toFixed(2)}.`);
            return;
        }

        setIsSubmitting(true);
        setErrorMessage('');

        try {
            const token = localStorage.getItem('accessToken') || localStorage.getItem('token');
            const headers = token ? { Authorization: `Bearer ${token}` } : {};

            const payload = {
                orderType,
                customerName: customerName || (orderType === 'dine_in' ? `${tableNumber} Guest` : 'Walk-in Guest'),
                customerPhone: customerPhone || '012-3456789',
                customerEmail: 'cashier@maleqcuisine.com',
                items: orderSlip.map(item => ({
                    menu_item_id: item.menu_item_id,
                    quantity: item.quantity,
                    remarks: item.remarks || undefined
                })),
                branchId: branchId || 1,
                tableNumber: orderType === 'dine_in' ? tableNumber : undefined,
                dineInTime: orderType === 'dine_in' ? currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : undefined,
                dineInPax: orderType === 'dine_in' ? Number(dineInPax) : undefined,
                deliverySessionId: orderType === 'delivery' ? (deliverySessionId || 1) : undefined,
                deliveryAddress: orderType === 'delivery' ? deliveryAddress : undefined,
                paymentMethod: paymentMethod === 'cash' ? 'cash' : (paymentMethod === 'qr_code' ? 'qr_code' : 'gateway')
            };

            const response = await axios.post(`${API_BASE}/api/orders/create`, payload, { headers });

            const receiptData = {
                orderId: response.data?.orderId || ticketNumber,
                trackingToken: response.data?.trackingToken || `TK-${ticketNumber}`,
                ticketNumber,
                orderType,
                tableNumber: orderType === 'dine_in' ? tableNumber : null,
                customerName: payload.customerName,
                customerPhone: payload.customerPhone,
                items: [...orderSlip],
                subtotal,
                discount: discountAmount,
                grandTotal,
                paymentMethod,
                cashTendered: cashTenderedNum,
                changeDue,
                createdAt: new Date().toISOString()
            };

            setSubmitSuccess(receiptData);

            if (onOrderPlaced) {
                onOrderPlaced(receiptData);
            }
        } catch (err) {
            console.error('POS Checkout submission error:', err);
            const msg = err.response?.data?.message || err.message || 'Failed to submit order to kitchen';
            setErrorMessage(msg);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleStartNewOrder = () => {
        setSubmitSuccess(null);
        setOrderSlip([]);
        setTicketNumber(Math.floor(1000 + Math.random() * 9000));
        setCashTendered('');
        setDiscountType(0);
        setErrorMessage('');
    };

    return (
        <div className="flex flex-col xl:flex-row gap-6 min-h-[calc(100vh-140px)]">

            {/* LEFT / MAIN WORKSPACE: DISH SELECTION & SEGMENT */}
            <div className="flex-1 min-w-0 flex flex-col gap-5">
                
                {/* Header bar matching reference.html .top and .seg */}
                <div className="card p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <h1 className="text-xl font-semibold text-[var(--ink)] tracking-tight">Point of sale</h1>
                            <p className="text-xs text-[var(--muted)]">Terminal #1 · {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                        </div>

                        {/* Order Type Segment buttons matching .seg */}
                        <div className="seg">
                            <button
                                type="button"
                                onClick={() => setOrderType('dine_in')}
                                className={orderType === 'dine_in' ? 'on' : ''}
                            >
                                Dine in
                            </button>
                            <button
                                type="button"
                                onClick={() => setOrderType('pickup')}
                                className={orderType === 'pickup' ? 'on' : ''}
                            >
                                Take away
                            </button>
                            <button
                                type="button"
                                onClick={() => setOrderType('delivery')}
                                className={orderType === 'delivery' ? 'on' : ''}
                            >
                                Delivery
                            </button>
                        </div>
                    </div>

                    {/* Order Context Details */}
                    {orderType === 'dine_in' && (
                        <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-[var(--rule)] text-sm">
                            <label className="flex items-center gap-2">
                                <span className="text-xs text-[var(--muted)] font-medium">Table:</span>
                                <select
                                    value={tableNumber}
                                    onChange={(e) => setTableNumber(e.target.value)}
                                    className="h-9 px-3 rounded-lg border border-[var(--rule)] bg-white text-xs font-medium focus:border-[var(--accent)] outline-none"
                                >
                                    {DEFAULT_TABLES.map(t => (
                                        <option key={t} value={t}>{t}</option>
                                    ))}
                                </select>
                            </label>

                            <div className="flex items-center gap-2">
                                <span className="text-xs text-[var(--muted)] font-medium">Guests:</span>
                                <div className="stepper">
                                    <button
                                        type="button"
                                        onClick={() => setDineInPax(p => Math.max(1, p - 1))}
                                        aria-label="Fewer guests"
                                    >
                                        −
                                    </button>
                                    <b>{dineInPax}</b>
                                    <button
                                        type="button"
                                        onClick={() => setDineInPax(p => p + 1)}
                                        aria-label="More guests"
                                    >
                                        +
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {orderType === 'pickup' && (
                        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[var(--rule)] text-sm">
                            <input
                                type="text"
                                value={customerName}
                                onChange={(e) => setCustomerName(e.target.value)}
                                placeholder="Customer name"
                                className="h-9 px-3 rounded-lg border border-[var(--rule)] bg-white text-xs focus:border-[var(--accent)] outline-none w-48"
                            />
                            <input
                                type="text"
                                value={customerPhone}
                                onChange={(e) => setCustomerPhone(e.target.value)}
                                placeholder="Phone number"
                                className="h-9 px-3 rounded-lg border border-[var(--rule)] bg-white text-xs focus:border-[var(--accent)] outline-none w-40"
                            />
                        </div>
                    )}

                    {orderType === 'delivery' && (
                        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[var(--rule)] text-sm">
                            <input
                                type="text"
                                value={customerName}
                                onChange={(e) => setCustomerName(e.target.value)}
                                placeholder="Recipient name"
                                className="h-9 px-3 rounded-lg border border-[var(--rule)] bg-white text-xs focus:border-[var(--accent)] outline-none w-44"
                            />
                            <select
                                value={deliverySessionId || ''}
                                onChange={(e) => setDeliverySessionId(Number(e.target.value))}
                                className="h-9 px-3 rounded-lg border border-[var(--rule)] bg-white text-xs font-medium focus:border-[var(--accent)] outline-none"
                            >
                                {sessions.length > 0 ? (
                                    sessions.map(s => (
                                        <option key={s.id} value={s.id}>
                                            {s.name || s.session_type || `Slot #${s.id}`}
                                        </option>
                                    ))
                                ) : (
                                    <option value="1">Lunch Dispatch (12:30 PM)</option>
                                )}
                            </select>
                            <input
                                type="text"
                                value={deliveryAddress}
                                onChange={(e) => setDeliveryAddress(e.target.value)}
                                placeholder="Hostel block & room"
                                className="flex-1 min-w-[200px] h-9 px-3 rounded-lg border border-[var(--rule)] bg-white text-xs focus:border-[var(--accent)] outline-none"
                            />
                        </div>
                    )}
                </div>

                {/* Search & Category Chips */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                        {categoryList.map(cat => (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => setActiveCategory(cat)}
                                className={`chip ${activeCategory === cat ? 'on' : ''}`}
                            >
                                {cat}
                                {cat === 'All' && ` (${menuItems.length})`}
                            </button>
                        ))}
                    </div>

                    <div className="relative shrink-0">
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Filter dishes..."
                            className="h-10 pl-9 pr-8 rounded-lg border border-[var(--rule)] bg-white text-sm focus:border-[var(--accent)] outline-none w-full sm:w-60"
                        />
                        <svg className="w-4 h-4 text-[var(--muted)] absolute left-3 top-3 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                className="absolute right-2.5 top-2.5 text-xs text-[var(--muted)] hover:text-[var(--ink)]"
                            >
                                ✕
                            </button>
                        )}
                    </div>
                </div>

                {/* Dish Grid matching reference.html .menu and .item */}
                {loadingMenu ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
                        {[1, 2, 3, 4, 5, 6, 7, 8].map(n => (
                            <div key={n} className="card p-3 animate-pulse space-y-2">
                                <div className="aspect-[4/3] bg-[#EAE6DF] rounded-lg" />
                                <div className="h-4 bg-[#EAE6DF] rounded w-3/4" />
                                <div className="h-3 bg-[#EAE6DF] rounded w-1/2" />
                            </div>
                        ))}
                    </div>
                ) : filteredItems.length === 0 ? (
                    <div className="card p-12 text-center text-[var(--muted)]">
                        <p className="text-base font-medium">No dishes match your filter</p>
                        <p className="text-xs mt-1">Try another category or search term.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 2xl:grid-cols-4 gap-3.5">
                        {filteredItems.map(dish => {
                            const inCartQty = getItemQuantityInSlip(dish.id);
                            return (
                                <article
                                    key={dish.id}
                                    className={`card item ${inCartQty ? 'sel' : ''}`}
                                >
                                    <div className="img">
                                        <img
                                            src={dish.image_url || food1}
                                            alt={dish.name}
                                            className="w-full h-full object-cover"
                                            loading="lazy"
                                            onError={(e) => { e.currentTarget.src = food1; }}
                                        />
                                    </div>
                                    <h4 className="truncate" title={dish.name}>{dish.name}</h4>
                                    <div className="pr">RM {Number(dish.price).toFixed(2)}</div>

                                    {inCartQty > 0 ? (
                                        <div className="stepper w-full justify-between">
                                            <button
                                                type="button"
                                                onClick={() => updateItemQuantity(dish.id, -1)}
                                                aria-label="Remove one"
                                            >
                                                −
                                            </button>
                                            <b>{inCartQty}</b>
                                            <button
                                                type="button"
                                                onClick={() => addItemToSlip(dish)}
                                                aria-label="Add one"
                                            >
                                                +
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => addItemToSlip(dish)}
                                            className="btn outline"
                                        >
                                            Add item
                                        </button>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* RIGHT ORDER TICKET matching reference.html aside.card.ticket */}
            <aside className="w-full xl:w-[380px] shrink-0 card ticket">
                <div className="flex items-center justify-between pb-3 border-b border-[var(--rule)]">
                    <div>
                        <b style={{ fontSize: '16px', color: 'var(--ink)' }}>Order summary</b>
                        <div className="text-xs text-[var(--muted)] mt-0.5">
                            #{ticketNumber} · {orderType === 'dine_in' ? tableNumber : (orderType === 'pickup' ? 'Take away' : 'Delivery')}
                        </div>
                    </div>

                    {orderSlip.length > 0 && (
                        <button
                            type="button"
                            onClick={handleClearSlip}
                            className="text-xs text-[var(--muted)] hover:text-red-600 transition-colors"
                        >
                            Clear
                        </button>
                    )}
                </div>

                {/* Items List */}
                <div className="lines min-h-[160px] max-h-[320px]">
                    {orderSlip.length === 0 ? (
                        <p className="text-xs text-[var(--muted)] py-8 text-center">
                            No items yet. Select a dish to add it.
                        </p>
                    ) : (
                        orderSlip.map(item => (
                            <div key={item.menu_item_id} className="lrow justify-between py-1 border-b border-[#F0EDE8]">
                                <div className="min-w-0 flex-1 pr-2">
                                    <div className="text-sm font-medium text-[var(--ink)] truncate">
                                        {item.name}
                                    </div>
                                    <div className="text-xs text-[var(--muted)]">
                                        RM {item.price.toFixed(2)} × {item.quantity}
                                    </div>
                                    {item.remarks && (
                                        <div className="text-[11px] text-[var(--accent)] font-medium truncate mt-0.5">
                                            Note: {item.remarks}
                                        </div>
                                    )}
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setEditingRemarksItem(item);
                                            setRemarksInput(item.remarks || '');
                                        }}
                                        className="text-[11px] text-[var(--muted)] hover:text-[var(--ink)]"
                                        title="Add note"
                                    >
                                        ✎
                                    </button>

                                    <div className="stepper" style={{ height: '32px' }}>
                                        <button
                                            type="button"
                                            style={{ width: '30px', height: '30px', fontSize: '15px' }}
                                            onClick={() => updateItemQuantity(item.menu_item_id, -1)}
                                        >
                                            −
                                        </button>
                                        <b style={{ minWidth: '24px', fontSize: '13px' }}>{item.quantity}</b>
                                        <button
                                            type="button"
                                            style={{ width: '30px', height: '30px', fontSize: '15px' }}
                                            onClick={() => updateItemQuantity(item.menu_item_id, 1)}
                                        >
                                            +
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Discount options */}
                <div className="flex items-center gap-1.5 pt-2 border-t border-[var(--rule)]">
                    <span className="text-xs text-[var(--muted)] font-medium mr-1">Discount:</span>
                    <button
                        type="button"
                        onClick={() => setDiscountType(discountType === 5 ? 0 : 5)}
                        className={`tag ${discountType === 5 ? 'tm' : 't3'} cursor-pointer`}
                    >
                        Student 5%
                    </button>
                    <button
                        type="button"
                        onClick={() => setDiscountType(discountType === 10 ? 0 : 10)}
                        className={`tag ${discountType === 10 ? 'tm' : 't3'} cursor-pointer`}
                    >
                        Staff 10%
                    </button>
                </div>

                {/* Totals Summary */}
                <div className="sum">
                    <div>
                        <span>Subtotal</span>
                        <span>RM {subtotal.toFixed(2)}</span>
                    </div>
                    {discountAmount > 0 && (
                        <div>
                            <span>Discount ({discountType}%)</span>
                            <span className="text-[var(--accent)]">- RM {discountAmount.toFixed(2)}</span>
                        </div>
                    )}
                    <div>
                        <span>Service tax 6%</span>
                        <span>RM 0.00</span>
                    </div>
                    <div className="tot">
                        <span>Total</span>
                        <span>RM {grandTotal.toFixed(2)}</span>
                    </div>
                </div>

                {/* Payment Selection */}
                <div className="space-y-2 pt-2">
                    <div className="grid grid-cols-3 gap-1.5">
                        <button
                            type="button"
                            onClick={() => setPaymentMethod('cash')}
                            className={`chip justify-center text-xs ${paymentMethod === 'cash' ? 'on' : ''}`}
                            style={{ height: '36px' }}
                        >
                            Cash
                        </button>
                        <button
                            type="button"
                            onClick={() => setPaymentMethod('qr_code')}
                            className={`chip justify-center text-xs ${paymentMethod === 'qr_code' ? 'on' : ''}`}
                            style={{ height: '36px' }}
                        >
                            DuitNow QR
                        </button>
                        <button
                            type="button"
                            onClick={() => setPaymentMethod('gateway')}
                            className={`chip justify-center text-xs ${paymentMethod === 'gateway' ? 'on' : ''}`}
                            style={{ height: '36px' }}
                        >
                            Card / FPX
                        </button>
                    </div>

                    {paymentMethod === 'cash' && grandTotal > 0 && (
                        <div className="p-3 bg-[var(--ground)] rounded-lg space-y-2 border border-[var(--rule)]">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs text-[var(--muted)] font-medium">Cash Tendered:</span>
                                <input
                                    type="number"
                                    step="0.50"
                                    value={cashTendered}
                                    onChange={(e) => setCashTendered(e.target.value)}
                                    placeholder={grandTotal.toFixed(2)}
                                    className="w-28 h-8 px-2 text-right rounded border border-[var(--rule)] bg-white text-xs font-semibold focus:border-[var(--accent)] outline-none"
                                />
                            </div>

                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    onClick={() => setCashTendered(grandTotal.toFixed(2))}
                                    className="flex-1 py-1 text-[11px] rounded bg-white border border-[var(--rule)] hover:bg-[#F0EDE8]"
                                >
                                    Exact
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setCashTendered('20')}
                                    className="flex-1 py-1 text-[11px] rounded bg-white border border-[var(--rule)] hover:bg-[#F0EDE8]"
                                >
                                    RM 20
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setCashTendered('50')}
                                    className="flex-1 py-1 text-[11px] rounded bg-white border border-[var(--rule)] hover:bg-[#F0EDE8]"
                                >
                                    RM 50
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setCashTendered('100')}
                                    className="flex-1 py-1 text-[11px] rounded bg-white border border-[var(--rule)] hover:bg-[#F0EDE8]"
                                >
                                    RM 100
                                </button>
                            </div>

                            <div className="flex justify-between text-xs pt-1 border-t border-[var(--rule)]">
                                <span className="text-[var(--muted)]">Change due:</span>
                                <span className="font-semibold text-[var(--ready)]">RM {changeDue.toFixed(2)}</span>
                            </div>
                        </div>
                    )}
                </div>

                {errorMessage && (
                    <div className="tag tl text-xs py-1.5 px-3 rounded w-full justify-center">
                        {errorMessage}
                    </div>
                )}

                {/* Primary CTA Buttons */}
                <button
                    type="button"
                    onClick={handleChargeAndSubmit}
                    disabled={orderSlip.length === 0 || isSubmitting || !isCashSufficient}
                    className="btn accent lg w-full"
                >
                    {isSubmitting ? 'Sending to Kitchen…' : `Pay RM ${grandTotal.toFixed(2)}`}
                </button>
            </aside>

            {/* SPECIAL REMARKS MODAL */}
            {editingRemarksItem && (
                <div className="scrim show flex items-center justify-center p-4" style={{ zIndex: 100 }}>
                    <div className="card p-6 max-w-sm w-full space-y-4 shadow-xl">
                        <div className="flex items-center justify-between">
                            <h4 className="font-semibold text-sm text-[var(--ink)]">Special Cooking Instruction</h4>
                            <button
                                type="button"
                                onClick={() => setEditingRemarksItem(null)}
                                className="text-xs text-[var(--muted)] hover:text-[var(--ink)]"
                            >
                                ✕
                            </button>
                        </div>
                        <p className="text-xs text-[var(--muted)]">
                            Item: <strong className="text-[var(--ink)]">{editingRemarksItem.name}</strong>
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                            {['Less Spicy', 'No Onions', 'Extra Sambal', 'Sauce Separated', 'Extra Crispy'].map(chip => (
                                <button
                                    key={chip}
                                    type="button"
                                    onClick={() => setRemarksInput(prev => prev ? `${prev}, ${chip}` : chip)}
                                    className="tag t3 hover:bg-[#EAE6DF] cursor-pointer"
                                >
                                    + {chip}
                                </button>
                            ))}
                        </div>
                        <label className="fld">
                            Custom remarks
                            <input
                                type="text"
                                value={remarksInput}
                                onChange={(e) => setRemarksInput(e.target.value)}
                                placeholder="e.g. Sambal asing, kurang manis"
                            />
                        </label>
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setEditingRemarksItem(null)}
                                className="btn outline"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleSaveRemarks}
                                className="btn accent"
                            >
                                Save Note
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* THERMAL RECEIPT SUCCESS MODAL */}
            {submitSuccess && (
                <div className="scrim show flex items-center justify-center p-4" style={{ zIndex: 100 }}>
                    <div className="card p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5">
                        <div className="text-center space-y-1">
                            <div className="w-12 h-12 rounded-full bg-[#DDF1E5] text-[var(--ready)] flex items-center justify-center text-xl font-bold mx-auto mb-2">
                                ✓
                            </div>
                            <h3 className="font-semibold text-xl text-[var(--ink)]">Order Dispatched</h3>
                            <p className="text-xs text-[var(--muted)]">Sent straight to kitchen queue.</p>
                        </div>

                        {/* Thermal ticket */}
                        <div className="bg-[var(--ground)] border border-dashed border-[var(--rule)] rounded-lg p-4 font-mono text-xs space-y-3">
                            <div className="text-center pb-2 border-b border-dashed border-[var(--rule)]">
                                <p className="font-semibold text-sm uppercase text-[var(--ink)]">MALEQ CUISINE POS</p>
                                <p className="text-[11px] text-[var(--muted)] mt-0.5">
                                    Ticket #{submitSuccess.ticketNumber} · {new Date(submitSuccess.createdAt).toLocaleTimeString()}
                                </p>
                            </div>

                            <div className="space-y-1 text-[var(--muted)]">
                                <div className="flex justify-between">
                                    <span>Type:</span>
                                    <span className="font-semibold text-[var(--ink)] uppercase">{submitSuccess.orderType}</span>
                                </div>
                                {submitSuccess.tableNumber && (
                                    <div className="flex justify-between">
                                        <span>Table:</span>
                                        <span className="font-semibold text-[var(--ink)]">{submitSuccess.tableNumber}</span>
                                    </div>
                                )}
                                <div className="flex justify-between">
                                    <span>Customer:</span>
                                    <span>{submitSuccess.customerName}</span>
                                </div>
                            </div>

                            <div className="border-t border-dashed border-[var(--rule)] pt-2 space-y-1">
                                {submitSuccess.items.map(i => (
                                    <div key={i.menu_item_id} className="flex justify-between text-[var(--ink)]">
                                        <span className="truncate max-w-[200px]">{i.quantity}× {i.name}</span>
                                        <span>RM {(i.price * i.quantity).toFixed(2)}</span>
                                    </div>
                                ))}
                            </div>

                            <div className="border-t border-dashed border-[var(--rule)] pt-2 space-y-1 font-semibold">
                                <div className="flex justify-between text-[var(--muted)]">
                                    <span>Subtotal:</span>
                                    <span>RM {submitSuccess.subtotal.toFixed(2)}</span>
                                </div>
                                {submitSuccess.discount > 0 && (
                                    <div className="flex justify-between text-[var(--accent)]">
                                        <span>Discount:</span>
                                        <span>- RM {submitSuccess.discount.toFixed(2)}</span>
                                    </div>
                                )}
                                <div className="flex justify-between text-sm text-[var(--ink)] pt-1 border-t border-[var(--rule)]">
                                    <span>TOTAL:</span>
                                    <span>RM {submitSuccess.grandTotal.toFixed(2)}</span>
                                </div>
                            </div>

                            <div className="text-center pt-2 border-t border-dashed border-[var(--rule)] text-[11px] text-[var(--muted)]">
                                Token: <span className="font-semibold text-[var(--ink)]">{submitSuccess.trackingToken}</span>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={() => window.print()}
                                className="btn outline flex-1"
                            >
                                Print receipt
                            </button>
                            <button
                                type="button"
                                onClick={handleStartNewOrder}
                                className="btn accent flex-1"
                            >
                                Next order
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}
