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
        tag: 'Best Seller 🔥'
    },
    {
        id: 2,
        name: 'Nasi Ayam Bakar Madu Berempah',
        category: 'Signature & Rice',
        price: 14.50,
        description: 'Char-grilled chicken thigh glazed with caramelized wild honey and fragrant lemongrass spices.',
        image_url: food2,
        is_available: true,
        tag: 'Chef Choice ⭐'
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
        tag: 'Kids & Students'
    },
    {
        id: 12,
        name: 'Cendol Durian Pulut Santan',
        category: 'Desserts',
        price: 8.90,
        description: 'Shaved ice with fragrant Gula Melaka syrup, fresh coconut milk, pandan jelly, red beans, and pulut.',
        image_url: food2,
        is_available: true,
        tag: 'Sweet Tooth'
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

    // Order slip state (The DineSync ticket)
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

    // Quick notes modal / popup for a specific item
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

    // Malaysian SST 6% (or 0 for express kiosk)
    const sstTax = useMemo(() => {
        return 0; // Tax inclusive in pricing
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
            setErrorMessage(`Insufficient cash tendered. Grand total is RM ${grandTotal.toFixed(2)}.`);
            return;
        }

        setIsSubmitting(true);
        setErrorMessage('');

        try {
            const token = localStorage.getItem('accessToken') || localStorage.getItem('token');
            const headers = token ? { Authorization: `Bearer ${token}` } : {};

            const payload = {
                orderType,
                customerName: customerName || (orderType === 'dine_in' ? `Table ${tableNumber} Guest` : 'Walk-in Guest'),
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
        <div className="flex-1 flex flex-col xl:flex-row h-full min-h-[calc(100vh-6rem)] overflow-hidden bg-[#f6f3ed] rounded-2xl border border-stone-200 shadow-sm relative">

            {/* ======================================================== */}
            {/* COLUMN 2: CENTER MAIN WORKSPACE (CATALOG & SELECTION)   */}
            {/* ======================================================== */}
            <section className="flex-1 flex flex-col min-w-0 h-full overflow-hidden border-b xl:border-b-0 xl:border-r border-stone-200">
                
                {/* Top Control Bar: Search + Order Mode Segmented Switch + Clock */}
                <header className="p-4 sm:p-5 bg-white border-b border-stone-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3.5 shrink-0">
                    
                    {/* Search Bar */}
                    <div className="relative flex-1 max-w-md">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                        </div>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search dishes, drinks, sets..."
                            className="w-full pl-10 pr-9 py-2.5 rounded-2xl bg-stone-100 hover:bg-stone-100/80 focus:bg-white text-xs font-semibold text-stone-900 placeholder:text-stone-400 border border-transparent focus:border-[#a84c3b] focus:ring-2 focus:ring-[#a84c3b]/10 transition-colors outline-none"
                        />
                        {searchQuery && (
                            <button
                                onClick={() => setSearchQuery('')}
                                className="absolute inset-y-0 right-0 pr-3 flex items-center text-stone-400 hover:text-stone-600"
                            >
                                <span className="text-xs font-bold">✕</span>
                            </button>
                        )}
                    </div>

                    {/* DineSync Order Type Segmented Control */}
                    <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-2xl border border-stone-200/80 self-start sm:self-auto shrink-0">
                        <button
                            onClick={() => setOrderType('dine_in')}
                            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                                orderType === 'dine_in'
                                    ? 'bg-[#a84c3b] text-white shadow-sm'
                                    : 'text-stone-600 hover:text-stone-900'
                            }`}
                        >
                            <span>🍽️</span>
                            <span>Dine In</span>
                        </button>
                        <button
                            onClick={() => setOrderType('pickup')}
                            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                                orderType === 'pickup'
                                    ? 'bg-[#a84c3b] text-white shadow-sm'
                                    : 'text-stone-600 hover:text-stone-900'
                            }`}
                        >
                            <span>🛍️</span>
                            <span>Take Away</span>
                        </button>
                        <button
                            onClick={() => setOrderType('delivery')}
                            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                                orderType === 'delivery'
                                    ? 'bg-[#a84c3b] text-white shadow-sm'
                                    : 'text-stone-600 hover:text-stone-900'
                            }`}
                        >
                            <span>🚚</span>
                            <span>Delivery</span>
                        </button>
                    </div>

                    {/* Live Clock & Outlet Badge */}
                    <div className="hidden lg:flex items-center gap-3 shrink-0">
                        <div className="text-right">
                            <p className="text-[11px] font-bold text-stone-900 tabular-num">
                                {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                            </p>
                            <p className="text-[9px] font-bold text-stone-400 uppercase tracking-wider">
                                Campus Terminal #1
                            </p>
                        </div>
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" title="System Online" />
                    </div>

                </header>

                {/* Horizontal Category Filter Pills */}
                <div className="px-4 py-3 bg-white border-b border-stone-200 overflow-x-auto flex items-center gap-2 shrink-0 scrollbar-none">
                    {categoryList.map(category => (
                        <button
                            key={category}
                            onClick={() => setActiveCategory(category)}
                            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                                activeCategory === category
                                    ? 'bg-[#a84c3b] text-white shadow-sm'
                                    : 'bg-stone-100 hover:bg-stone-200/80 text-stone-700'
                            }`}
                        >
                            <span>{category}</span>
                            {category === 'All' && (
                                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/20 text-white font-mono">
                                    {menuItems.length}
                                </span>
                            )}
                        </button>
                    ))}
                </div>

                {/* Menu Product Grid */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-5">
                    {loadingMenu ? (
                        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                            {[1, 2, 3, 4, 5, 6, 7, 8].map(n => (
                                <div key={n} className="bg-white rounded-2xl p-3 border border-stone-200 animate-pulse space-y-3">
                                    <div className="w-full h-32 bg-stone-200 rounded-2xl" />
                                    <div className="h-4 bg-stone-200 rounded w-3/4" />
                                    <div className="h-3 bg-stone-100 rounded w-1/2" />
                                    <div className="h-8 bg-stone-100 rounded-xl" />
                                </div>
                            ))}
                        </div>
                    ) : filteredItems.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-center p-8 text-stone-400">
                            <span className="text-4xl mb-3">🍽️</span>
                            <h3 className="font-bold text-stone-700 text-sm">No items found</h3>
                            <p className="text-xs text-stone-400 mt-1">Try another search term or switch categories.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 2xl:grid-cols-4 gap-3.5">
                            {filteredItems.map(item => {
                                const inCartQty = getItemQuantityInSlip(item.id);
                                return (
                                    <div
                                        key={item.id}
                                        className={`group bg-white rounded-2xl p-3 border transition-colors flex flex-col justify-between hover:shadow-md relative ${
                                            inCartQty > 0
                                                ? 'border-[#a84c3b] ring-2 ring-[#a84c3b]/10'
                                                : 'border-stone-200 hover:border-stone-300'
                                        }`}
                                    >
                                        {/* Dish Image */}
                                        <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden bg-stone-100 mb-2.5">
                                            <img
                                                src={item.image_url || food1}
                                                alt={item.name}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                                loading="lazy"
                                                onError={(e) => { e.currentTarget.src = food1; }}
                                            />
                                            {item.tag && (
                                                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-stone-900/80 backdrop-blur-sm text-white text-[10px] font-bold shadow-sm">
                                                    {item.tag}
                                                </span>
                                            )}
                                            {inCartQty > 0 && (
                                                <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#a84c3b] text-white text-[11px] font-black shadow-md tabular-num">
                                                    {inCartQty}x
                                                </span>
                                            )}
                                        </div>

                                        {/* Dish Info */}
                                        <div className="space-y-1 mb-3">
                                            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400 line-clamp-1">
                                                {item.category || 'Specialty'}
                                            </p>
                                            <h4 className="font-bold text-xs sm:text-sm text-stone-900 line-clamp-2 leading-snug">
                                                {item.name}
                                            </h4>
                                        </div>

                                        {/* Price & Action Button */}
                                        <div className="flex items-center justify-between pt-2 border-t border-stone-100 gap-2">
                                            <div>
                                                <span className="text-[10px] font-semibold text-stone-400">RM</span>
                                                <span className="text-sm sm:text-base font-black text-stone-900 ml-1 tabular-num">
                                                    {Number(item.price).toFixed(2)}
                                                </span>
                                            </div>

                                            {inCartQty > 0 ? (
                                                <div className="flex items-center gap-1.5 bg-[#f7eeea] border border-[#e5c9bf] rounded-xl p-1">
                                                    <button
                                                        onClick={() => updateItemQuantity(item.id, -1)}
                                                        className="w-6 h-6 rounded-lg bg-white text-[#a84c3b] font-black text-xs flex items-center justify-center hover:bg-[#f7eeea] shadow-2xs transition-colors"
                                                        aria-label="Decrease quantity"
                                                    >
                                                        -
                                                    </button>
                                                    <span className="text-xs font-black text-stone-900 w-4 text-center tabular-num">
                                                        {inCartQty}
                                                    </span>
                                                    <button
                                                        onClick={() => addItemToSlip(item)}
                                                        className="w-6 h-6 rounded-lg bg-[#a84c3b] text-white font-black text-xs flex items-center justify-center hover:bg-[#843a30] shadow-2xs transition-colors"
                                                        aria-label="Increase quantity"
                                                    >
                                                        +
                                                    </button>
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={() => addItemToSlip(item)}
                                                    className="w-8 h-8 rounded-xl bg-[#f7eeea] hover:bg-[#a84c3b] hover:text-white text-[#a84c3b] font-black text-base flex items-center justify-center transition-colors active:scale-95 border border-[#e5c9bf] hover:border-transparent shadow-2xs"
                                                    aria-label={`Add ${item.name} to order ticket`}
                                                >
                                                    +
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </section>

            {/* ======================================================== */}
            {/* COLUMN 3: RIGHT DEDICATED DINESYNC ORDER SLIP PANEL     */}
            {/* ======================================================== */}
            <aside className="w-full xl:w-[410px] 2xl:w-[440px] shrink-0 bg-white flex flex-col h-full overflow-hidden z-20">
                
                {/* Order Slip Header */}
                <div className="p-4 sm:p-5 border-b border-stone-200 shrink-0">
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="font-display font-black text-xl text-stone-900">
                                    Current Order
                                </h3>
                                <span className="px-2 py-0.5 rounded-md bg-[#f7eeea] text-[#a84c3b] text-[11px] font-black font-mono">
                                    #{ticketNumber}
                                </span>
                            </div>
                            <p className="text-[11px] font-medium text-stone-400 mt-0.5">
                                {orderType === 'dine_in' && `Dine-In • ${tableNumber}`}
                                {orderType === 'pickup' && 'Take Away Express'}
                                {orderType === 'delivery' && 'Campus Delivery'}
                            </p>
                        </div>

                        {orderSlip.length > 0 && (
                            <button
                                onClick={handleClearSlip}
                                className="text-stone-400 hover:text-red-600 p-2 rounded-xl hover:bg-red-50 transition-colors"
                                title="Clear Order Slip"
                                aria-label="Clear order slip"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                            </button>
                        )}
                    </div>

                    {/* Dining Context Details (Table selector or Customer input) */}
                    <div className="mt-3.5 pt-3 border-t border-stone-100">
                        {orderType === 'dine_in' && (
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                                        Table Number
                                    </label>
                                    <select
                                        value={tableNumber}
                                        onChange={(e) => setTableNumber(e.target.value)}
                                        className="w-full text-xs font-bold py-1.5 px-2.5 rounded-xl bg-stone-100 border border-stone-200 text-stone-800 focus:outline-none focus:border-[#a84c3b]"
                                    >
                                        {DEFAULT_TABLES.map(t => (
                                            <option key={t} value={t}>{t}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                                        Guests (Pax)
                                    </label>
                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            onClick={() => setDineInPax(p => Math.max(1, p - 1))}
                                            className="w-7 h-7 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs"
                                        >
                                            -
                                        </button>
                                        <span className="flex-1 text-center font-bold text-xs tabular-num">
                                            {dineInPax} Pax
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setDineInPax(p => p + 1)}
                                            className="w-7 h-7 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs"
                                        >
                                            +
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {orderType === 'pickup' && (
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                                        Guest Name
                                    </label>
                                    <input
                                        type="text"
                                        value={customerName}
                                        onChange={(e) => setCustomerName(e.target.value)}
                                        className="w-full text-xs font-bold py-1.5 px-2.5 rounded-xl bg-stone-100 border border-stone-200 text-stone-800 focus:outline-none focus:border-[#a84c3b]"
                                        placeholder="Customer name"
                                    />
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                                        Phone No.
                                    </label>
                                    <input
                                        type="text"
                                        value={customerPhone}
                                        onChange={(e) => setCustomerPhone(e.target.value)}
                                        className="w-full text-xs font-bold py-1.5 px-2.5 rounded-xl bg-stone-100 border border-stone-200 text-stone-800 focus:outline-none focus:border-[#a84c3b]"
                                        placeholder="012-XXXXXXX"
                                    />
                                </div>
                            </div>
                        )}

                        {orderType === 'delivery' && (
                            <div className="space-y-2">
                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                                            Recipient Name
                                        </label>
                                        <input
                                            type="text"
                                            value={customerName}
                                            onChange={(e) => setCustomerName(e.target.value)}
                                            className="w-full text-xs font-bold py-1.5 px-2.5 rounded-xl bg-stone-100 border border-stone-200 text-stone-800 focus:outline-none focus:border-[#a84c3b]"
                                            placeholder="Student name"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                                            Delivery Slot
                                        </label>
                                        <select
                                            value={deliverySessionId || ''}
                                            onChange={(e) => setDeliverySessionId(Number(e.target.value))}
                                            className="w-full text-xs font-bold py-1.5 px-2.5 rounded-xl bg-stone-100 border border-stone-200 text-stone-800 focus:outline-none focus:border-[#a84c3b]"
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
                                    </div>
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                                        Campus Room / Address
                                    </label>
                                    <input
                                        type="text"
                                        value={deliveryAddress}
                                        onChange={(e) => setDeliveryAddress(e.target.value)}
                                        className="w-full text-xs font-bold py-1.5 px-2.5 rounded-xl bg-stone-100 border border-stone-200 text-stone-800 focus:outline-none focus:border-[#a84c3b]"
                                        placeholder="Hostel block & room"
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Scrollable Order Items List */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {orderSlip.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-center p-6 text-stone-400">
                            <div className="w-14 h-14 rounded-2xl bg-stone-100 flex items-center justify-center text-2xl mb-3">
                                🧾
                            </div>
                            <p className="font-bold text-stone-700 text-xs">No dishes in current order</p>
                            <p className="text-[11px] text-stone-400 mt-1 max-w-[200px]">
                                Tap any dish from the center menu grid to add it to this ticket.
                            </p>
                        </div>
                    ) : (
                        orderSlip.map(item => (
                            <div
                                key={item.menu_item_id}
                                className="bg-stone-50 p-3 rounded-2xl border border-stone-200/80 space-y-2 hover:border-stone-300 transition-colors"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <img
                                            src={item.image_url || food1}
                                            alt={item.name}
                                            className="w-10 h-10 rounded-xl object-cover shrink-0 bg-white"
                                            onError={(e) => { e.currentTarget.src = food1; }}
                                        />
                                        <div className="min-w-0">
                                            <h5 className="font-bold text-xs text-stone-900 truncate">
                                                {item.name}
                                            </h5>
                                            <p className="text-[10px] text-stone-500 font-medium tabular-num">
                                                RM {item.price.toFixed(2)} each
                                            </p>
                                        </div>
                                    </div>

                                    <div className="text-right shrink-0">
                                        <p className="font-black text-xs text-stone-900 tabular-num">
                                            RM {(item.price * item.quantity).toFixed(2)}
                                        </p>
                                        <button
                                            onClick={() => removeItemFromSlip(item.menu_item_id)}
                                            className="text-[10px] font-bold text-red-500 hover:text-red-700 transition-colors"
                                        >
                                            Remove
                                        </button>
                                    </div>
                                </div>

                                {/* Controls: Stepper + Quick Notes */}
                                <div className="flex items-center justify-between pt-1 border-t border-stone-200/60">
                                    <button
                                        onClick={() => {
                                            setEditingRemarksItem(item);
                                            setRemarksInput(item.remarks || '');
                                        }}
                                        className="text-[10px] font-bold text-stone-500 hover:text-[#a84c3b] flex items-center gap-1 transition-colors"
                                    >
                                        <span>📝</span>
                                        <span>{item.remarks ? `Note: "${item.remarks}"` : '+ Add note'}</span>
                                    </button>

                                    <div className="flex items-center gap-1.5 bg-white border border-stone-200 rounded-lg p-0.5">
                                        <button
                                            onClick={() => updateItemQuantity(item.menu_item_id, -1)}
                                            className="w-5 h-5 rounded bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs flex items-center justify-center transition-colors"
                                        >
                                            -
                                        </button>
                                        <span className="text-xs font-black text-stone-900 w-5 text-center tabular-num">
                                            {item.quantity}
                                        </span>
                                        <button
                                            onClick={() => updateItemQuantity(item.menu_item_id, 1)}
                                            className="w-5 h-5 rounded bg-[#a84c3b] hover:bg-[#843a30] text-white font-bold text-xs flex items-center justify-center transition-colors"
                                        >
                                            +
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Calculation Summary & Checkout Drawer */}
                <div className="p-4 bg-stone-50 border-t border-stone-200 space-y-3 shrink-0">
                    
                    {/* Error Banner */}
                    {errorMessage && (
                        <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[11px] font-bold flex items-center gap-2">
                            <span>⚠️</span>
                            <span className="flex-1">{errorMessage}</span>
                        </div>
                    )}

                    {/* Financial Breakdown */}
                    <div className="space-y-1.5 text-xs">
                        <div className="flex items-center justify-between text-stone-500">
                            <span>Subtotal</span>
                            <span className="font-bold text-stone-800 tabular-num">RM {subtotal.toFixed(2)}</span>
                        </div>
                        {discountAmount > 0 && (
                            <div className="flex items-center justify-between text-emerald-600 font-semibold">
                                <span>Discount ({discountType}%)</span>
                                <span className="tabular-num">- RM {discountAmount.toFixed(2)}</span>
                            </div>
                        )}
                        <div className="flex items-center justify-between text-stone-500">
                            <span>Service & Tax (SST)</span>
                            <span className="font-bold text-stone-800 tabular-num">Included</span>
                        </div>

                        {/* Quick Discount Pill Buttons */}
                        <div className="flex items-center gap-1.5 pt-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Promo:</span>
                            <button
                                type="button"
                                onClick={() => setDiscountType(discountType === 5 ? 0 : 5)}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors ${
                                    discountType === 5 ? 'bg-[#a84c3b] text-white' : 'bg-stone-200/80 text-stone-700 hover:bg-stone-300'
                                }`}
                            >
                                Student 5%
                            </button>
                            <button
                                type="button"
                                onClick={() => setDiscountType(discountType === 10 ? 0 : 10)}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors ${
                                    discountType === 10 ? 'bg-[#a84c3b] text-white' : 'bg-stone-200/80 text-stone-700 hover:bg-stone-300'
                                }`}
                            >
                                Staff 10%
                            </button>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-stone-200 text-sm font-black text-stone-900">
                            <span>Grand Total</span>
                            <span className="text-xl font-black text-[#a84c3b] tabular-num">
                                RM {grandTotal.toFixed(2)}
                            </span>
                        </div>
                    </div>

                    {/* Payment Method Selector */}
                    <div className="pt-2 border-t border-stone-200">
                        <div className="grid grid-cols-3 gap-1.5">
                            <button
                                type="button"
                                onClick={() => setPaymentMethod('cash')}
                                className={`py-2 px-1 rounded-xl text-[11px] font-bold flex flex-col items-center gap-1 transition-colors ${
                                    paymentMethod === 'cash'
                                        ? 'bg-[#a84c3b] text-white shadow-sm'
                                        : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100'
                                }`}
                            >
                                <span>💵</span>
                                <span>Cash</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setPaymentMethod('qr_code')}
                                className={`py-2 px-1 rounded-xl text-[11px] font-bold flex flex-col items-center gap-1 transition-colors ${
                                    paymentMethod === 'qr_code'
                                        ? 'bg-[#a84c3b] text-white shadow-sm'
                                        : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100'
                                }`}
                            >
                                <span>📱</span>
                                <span>DuitNow QR</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setPaymentMethod('gateway')}
                                className={`py-2 px-1 rounded-xl text-[11px] font-bold flex flex-col items-center gap-1 transition-colors ${
                                    paymentMethod === 'gateway'
                                        ? 'bg-[#a84c3b] text-white shadow-sm'
                                        : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100'
                                }`}
                            >
                                <span>💳</span>
                                <span>FPX Card</span>
                            </button>
                        </div>

                        {/* Cash Tendered & Change Due Calculator */}
                        {paymentMethod === 'cash' && grandTotal > 0 && (
                            <div className="mt-3 p-2.5 rounded-xl bg-white border border-stone-200 space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                    <label className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                                        Cash Tendered
                                    </label>
                                    <div className="flex items-center gap-1">
                                        <span className="text-xs font-bold text-stone-400">RM</span>
                                        <input
                                            type="number"
                                            step="0.10"
                                            value={cashTendered}
                                            onChange={(e) => setCashTendered(e.target.value)}
                                            placeholder={grandTotal.toFixed(2)}
                                            className="w-24 text-right text-xs font-black py-1 px-2 rounded-lg bg-stone-100 border border-stone-200 focus:outline-none focus:border-[#a84c3b]"
                                        />
                                    </div>
                                </div>

                                {/* Quick Cash Tender Buttons */}
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={() => setCashTendered(grandTotal.toFixed(2))}
                                        className="flex-1 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-[10px] font-bold text-stone-700 transition-colors"
                                    >
                                        Exact
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setCashTendered('10')}
                                        className="flex-1 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-[10px] font-bold text-stone-700 transition-colors"
                                    >
                                        RM10
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setCashTendered('20')}
                                        className="flex-1 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-[10px] font-bold text-stone-700 transition-colors"
                                    >
                                        RM20
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setCashTendered('50')}
                                        className="flex-1 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-[10px] font-bold text-stone-700 transition-colors"
                                    >
                                        RM50
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setCashTendered('100')}
                                        className="flex-1 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-[10px] font-bold text-stone-700 transition-colors"
                                    >
                                        RM100
                                    </button>
                                </div>

                                {/* Change Due */}
                                <div className="flex items-center justify-between pt-1 border-t border-stone-100 text-xs">
                                    <span className="text-stone-500 font-medium">Change to Return:</span>
                                    <span className={`font-black tabular-num ${
                                        cashTenderedNum >= grandTotal ? 'text-emerald-600' : 'text-stone-400'
                                    }`}>
                                        RM {changeDue.toFixed(2)}
                                    </span>
                                </div>
                            </div>
                        )}

                        {paymentMethod === 'qr_code' && (
                            <div className="mt-2.5 p-3 rounded-xl bg-[#f7eeea] border border-[#e5c9bf] text-center">
                                <p className="text-[11px] font-bold text-stone-800">
                                    DuitNow Dynamic QR Ready
                                </p>
                                <p className="text-[10px] text-stone-500 mt-0.5">
                                    Customer can scan customer-facing QR display to pay instantly.
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Master Action CTA Button */}
                    <button
                        onClick={handleChargeAndSubmit}
                        disabled={orderSlip.length === 0 || isSubmitting || !isCashSufficient}
                        className={`w-full py-3.5 px-4 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors shadow-md ${
                            orderSlip.length === 0 || !isCashSufficient
                                ? 'bg-stone-200 text-stone-400 cursor-not-allowed'
                                : 'bg-[#a84c3b] hover:bg-[#843a30] text-white active:scale-[0.98]'
                        }`}
                    >
                        {isSubmitting ? (
                            <>
                                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                <span>Sending to Kitchen...</span>
                            </>
                        ) : (
                            <>
                                <span>Charge RM {grandTotal.toFixed(2)}</span>
                                <span>→</span>
                            </>
                        )}
                    </button>
                </div>
            </aside>

            {/* ======================================================== */}
            {/* REMARKS MODAL / POPUP                                    */}
            {/* ======================================================== */}
            {editingRemarksItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 backdrop-blur-xs p-4">
                    <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4 animate-fade-in-up">
                        <div className="flex items-center justify-between">
                            <h4 className="font-bold text-sm text-stone-900">
                                Special Cooking Instruction
                            </h4>
                            <button
                                onClick={() => setEditingRemarksItem(null)}
                                className="text-stone-400 hover:text-stone-600 text-xs font-bold"
                            >
                                ✕
                            </button>
                        </div>
                        <p className="text-xs text-stone-500">
                            Notes for <strong className="text-stone-800">{editingRemarksItem.name}</strong>:
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                            {['Less Spicy 🌶️', 'No Onions 🧅', 'Extra Gravy 🍲', 'Sauce Separated 🥡', 'Crispy Extra'].map(chip => (
                                <button
                                    key={chip}
                                    type="button"
                                    onClick={() => setRemarksInput(prev => prev ? `${prev}, ${chip}` : chip)}
                                    className="px-2 py-1 rounded-lg bg-stone-100 hover:bg-[#f7eeea] hover:text-[#a84c3b] text-[10px] font-bold text-stone-700 transition-colors"
                                >
                                    + {chip}
                                </button>
                            ))}
                        </div>
                        <textarea
                            value={remarksInput}
                            onChange={(e) => setRemarksInput(e.target.value)}
                            placeholder="e.g. Kurang manis, sambal asing..."
                            rows="2"
                            className="w-full p-2.5 rounded-xl bg-stone-50 border border-stone-200 text-xs font-medium focus:outline-none focus:border-[#a84c3b]"
                        />
                        <div className="flex items-center justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setEditingRemarksItem(null)}
                                className="px-3 py-1.5 rounded-xl text-xs font-bold text-stone-500 hover:bg-stone-100"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleSaveRemarks}
                                className="px-4 py-1.5 rounded-xl text-xs font-bold bg-[#a84c3b] text-white hover:bg-[#843a30]"
                            >
                                Save Note
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ======================================================== */}
            {/* DINESYNC THERMAL RECEIPT MODAL                           */}
            {/* ======================================================== */}
            {submitSuccess && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/70 backdrop-blur-sm p-4 overflow-y-auto">
                    <div className="bg-white rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5 animate-pop">
                        
                        {/* Success Icon */}
                        <div className="text-center space-y-1">
                            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-2xl mx-auto">
                                ✓
                            </div>
                            <h3 className="font-display font-black text-2xl text-stone-900">
                                Order Dispatched!
                            </h3>
                            <p className="text-xs text-stone-500">
                                Ticket sent straight to kitchen dispatch display.
                            </p>
                        </div>

                        {/* Thermal Receipt Box */}
                        <div className="bg-stone-50 border border-dashed border-stone-300 rounded-2xl p-4 font-mono text-xs space-y-3">
                            <div className="text-center pb-2 border-b border-dashed border-stone-300">
                                <p className="font-black text-sm uppercase tracking-wider text-stone-900">
                                    MALEQ CUISINE POS
                                </p>
                                <p className="text-[10px] text-stone-400">Campus Central Dining • Tax Invoice</p>
                                <p className="text-[10px] text-stone-400 mt-1">
                                    Ticket: #{submitSuccess.ticketNumber} • {new Date(submitSuccess.createdAt).toLocaleTimeString()}
                                </p>
                            </div>

                            <div className="space-y-1">
                                <div className="flex justify-between font-bold text-stone-800">
                                    <span>Mode:</span>
                                    <span className="uppercase">{submitSuccess.orderType}</span>
                                </div>
                                {submitSuccess.tableNumber && (
                                    <div className="flex justify-between font-bold text-stone-800">
                                        <span>Table:</span>
                                        <span>{submitSuccess.tableNumber}</span>
                                    </div>
                                )}
                                <div className="flex justify-between text-stone-600">
                                    <span>Customer:</span>
                                    <span>{submitSuccess.customerName}</span>
                                </div>
                            </div>

                            <div className="border-t border-dashed border-stone-300 pt-2 space-y-1.5">
                                {submitSuccess.items.map(i => (
                                    <div key={i.menu_item_id} className="flex justify-between text-stone-700">
                                        <span className="truncate max-w-[200px]">
                                            {i.quantity}x {i.name}
                                        </span>
                                        <span className="tabular-num">
                                            RM {(i.price * i.quantity).toFixed(2)}
                                        </span>
                                    </div>
                                ))}
                            </div>

                            <div className="border-t border-dashed border-stone-300 pt-2 space-y-1 font-bold">
                                <div className="flex justify-between text-stone-600">
                                    <span>Subtotal:</span>
                                    <span>RM {submitSuccess.subtotal.toFixed(2)}</span>
                                </div>
                                {submitSuccess.discount > 0 && (
                                    <div className="flex justify-between text-emerald-600">
                                        <span>Discount:</span>
                                        <span>- RM {submitSuccess.discount.toFixed(2)}</span>
                                    </div>
                                )}
                                <div className="flex justify-between text-sm text-stone-900 font-black pt-1 border-t border-stone-200">
                                    <span>TOTAL:</span>
                                    <span>RM {submitSuccess.grandTotal.toFixed(2)}</span>
                                </div>
                                {submitSuccess.paymentMethod === 'cash' && (
                                    <>
                                        <div className="flex justify-between text-stone-500 text-[11px] font-normal">
                                            <span>Cash Paid:</span>
                                            <span>RM {submitSuccess.cashTendered.toFixed(2)}</span>
                                        </div>
                                        <div className="flex justify-between text-emerald-700 text-[11px]">
                                            <span>Change Due:</span>
                                            <span>RM {submitSuccess.changeDue.toFixed(2)}</span>
                                        </div>
                                    </>
                                )}
                            </div>

                            <div className="text-center pt-2 border-t border-dashed border-stone-300 text-[10px] text-stone-400">
                                Tracking Token: <span className="font-bold text-stone-700">{submitSuccess.trackingToken}</span>
                                <br />
                                Terima Kasih • Please Come Again
                            </div>
                        </div>

                        {/* Modal Action Buttons */}
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => window.print()}
                                className="flex-1 py-2.5 px-4 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-xs transition-colors"
                            >
                                🖨️ Print Receipt
                            </button>
                            <button
                                onClick={handleStartNewOrder}
                                className="flex-1 py-2.5 px-4 rounded-xl bg-[#a84c3b] hover:bg-[#843a30] text-white font-black text-xs transition-colors shadow-sm"
                            >
                                + Next Order
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}
