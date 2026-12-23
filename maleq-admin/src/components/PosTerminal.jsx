import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import axios from 'axios';
import food1 from '../assets/food1.jpg';
import food2 from '../assets/food2.jpeg';
import food3 from '../assets/food3.jpeg';
import food4 from '../assets/food4.jpeg';
import food5 from '../assets/food5.jpeg';
import PosReceiptPrint from './pos/PosReceiptPrint';
import PosSplitBillModal from './pos/PosSplitBillModal';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001';
const HELD_TICKETS_KEY = 'maleq_pos_held_tickets';

const QUICK_MODIFIERS = [
    'Less Spicy',
    'Extra Pedas',
    'No Veg',
    'Sambal Asing',
    'Kurang Manis',
    'Takeaway Pack'
];

const getAuthHeaders = () => {
    const token = localStorage.getItem('accessToken') || localStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
};

const getImageUrl = (path) => {
    if (!path) return food1;
    if (path.startsWith('http') || path.startsWith('data:') || path.startsWith('blob:')) return path;
    if (path.startsWith('/uploads/')) return `${API_BASE}${path}`;
    return path;
};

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

function CategoryIcon({ name }) {
    const key = String(name || '').toLowerCase();
    if (key === 'all') {
        return (
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="7" rx="1.5" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" />
            </svg>
        );
    }
    if (key.includes('noodle') || key.includes('soup') || key.includes('mee')) {
        return (
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 12h16a8 8 0 0 1-16 0Z" />
                <path d="M8 12V5M12 12V4M16 12V6" />
                <path d="M9 20h6" />
            </svg>
        );
    }
    if (key.includes('drink') || key.includes('beverage') || key.includes('tea')) {
        return (
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path d="M7 8h10l-1 11H8L7 8Z" />
                <path d="M12 8V4l4-1" />
                <path d="M7.5 12h9" />
            </svg>
        );
    }
    if (key.includes('snack') || key.includes('side') || key.includes('appetizer')) {
        return (
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3a7 7 0 0 0-7 7h14a7 7 0 0 0-7-7Z" />
                <path d="M4 14h16" />
                <path d="M6 18h12" />
            </svg>
        );
    }
    if (key.includes('dessert') || key.includes('sweet')) {
        return (
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3c2.5 0 4 2 4 4.5S14.5 12 12 12 8 10 8 7.5 9.5 3 12 3Z" />
                <path d="M8 12l4 9 4-9" />
            </svg>
        );
    }
    return (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 13h18a9 9 0 0 1-18 0Z" />
            <path d="M7 13c0-3 2.2-5 5-5s5 2 5 5" />
            <path d="M8 21h8" />
        </svg>
    );
}

const loadHeldTickets = () => {
    try {
        const raw = localStorage.getItem(HELD_TICKETS_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
};

export default function PosTerminal({
    onOrderPlaced,
    initialTable,
    recalledTableOrder,
    onClearRecalledOrder,
    onOpenKitchen,
    onOpenTables
}) {
    const searchInputRef = useRef(null);

    const [menuItems, setMenuItems] = useState([]);
    const [categories, setCategories] = useState([]);
    const [branches, setBranches] = useState([]);
    const [sessions, setSessions] = useState([]);
    const [floorTables, setFloorTables] = useState([]);
    const [activeKitchenOrders, setActiveKitchenOrders] = useState([]);
    const [loadingMenu, setLoadingMenu] = useState(true);

    // Filters
    const [activeCategory, setActiveCategory] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');

    // Order ticket state
    const [ticketNumber, setTicketNumber] = useState(() => Math.floor(1000 + Math.random() * 9000));
    const [orderType, setOrderType] = useState('dine_in'); // 'dine_in' | 'pickup' | 'delivery'
    const [tableNumber, setTableNumber] = useState(initialTable || 'T-01');
    const [dineInPax, setDineInPax] = useState(2);
    const [customerName, setCustomerName] = useState('Walk-in Customer');
    const [customerPhone, setCustomerPhone] = useState('012-3456789');
    const [deliveryAddress, setDeliveryAddress] = useState('Campus Residential Hall B, Room 302');
    const [deliverySessionId, setDeliverySessionId] = useState(null);
    const [branchId, setBranchId] = useState(1);
    const [showOrderDetailsEdit, setShowOrderDetailsEdit] = useState(false);

    // Local recalled tab (can come from prop `recalledTableOrder` or clicking "Load Open Tab")
    const [localRecalledOrder, setLocalRecalledOrder] = useState(null);
    const activeRecalledOrder = localRecalledOrder || recalledTableOrder || null;

    // Cart items (new round items when in recalled mode, or full draft ticket otherwise)
    const [orderSlip, setOrderSlip] = useState([]);
    const [expandedNoteItemId, setExpandedNoteItemId] = useState(null);

    // Held / parked tickets
    const [heldTickets, setHeldTickets] = useState(() => loadHeldTickets());

    // Discount state (presets + custom % or RM)
    const [discountMode, setDiscountMode] = useState('pct'); // 'pct' | 'rm'
    const [discountValue, setDiscountValue] = useState(0);
    const [discountLabel, setDiscountLabel] = useState('');
    const [showCustomDiscount, setShowCustomDiscount] = useState(false);

    // Payment state
    const [paymentMethod, setPaymentMethod] = useState('cash'); // 'cash' | 'gateway' | 'qr_code'
    const [cashTendered, setCashTendered] = useState('');
    const [markPaidToggle, setMarkPaidToggle] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitSuccess, setSubmitSuccess] = useState(null);
    const [errorMessage, setErrorMessage] = useState('');

    // Split bill modal
    const [showSplitBill, setShowSplitBill] = useState(false);

    // Persist held tickets
    useEffect(() => {
        try {
            localStorage.setItem(HELD_TICKETS_KEY, JSON.stringify(heldTickets));
        } catch {
            // Ignore storage quota errors
        }
    }, [heldTickets]);

    // Sync initialTable prop during render (avoids cascading setState-in-effect)
    const [prevInitialTable, setPrevInitialTable] = useState(initialTable);
    if (initialTable !== prevInitialTable) {
        setPrevInitialTable(initialTable);
        if (initialTable) {
            setTableNumber(initialTable);
            setOrderType('dine_in');
        }
    }

    // Sync recalledTableOrder prop during render
    const [prevRecalledOrderId, setPrevRecalledOrderId] = useState(recalledTableOrder?.id || null);
    if ((recalledTableOrder?.id || null) !== prevRecalledOrderId) {
        setPrevRecalledOrderId(recalledTableOrder?.id || null);
        if (recalledTableOrder) {
            setLocalRecalledOrder(recalledTableOrder);
            setOrderType('dine_in');
            if (recalledTableOrder.table_number) {
                setTableNumber(recalledTableOrder.table_number);
            }
            if (recalledTableOrder.customer_name) {
                setCustomerName(recalledTableOrder.customer_name);
            }
            if (recalledTableOrder.dine_in_pax) {
                setDineInPax(Number(recalledTableOrder.dine_in_pax));
            }
            setOrderSlip([]);
            setErrorMessage('');
        }
    }

    const fetchActiveOrders = useCallback(async () => {
        try {
            const headers = getAuthHeaders();
            if (!headers.Authorization) return;
            const res = await axios.get(`${API_BASE}/api/admin/orders`, { headers });
            const orders = (res.data?.orders || []).filter(
                (o) => o.status === 'pending' || o.status === 'preparing' || o.status === 'ready'
            );
            setActiveKitchenOrders(orders.slice(0, 6));
        } catch {
            // Quiet fallback when offline
        }
    }, []);

    const fetchFloorTables = useCallback(async () => {
        try {
            const headers = getAuthHeaders();
            if (!headers.Authorization) return;
            const res = await axios.get(`${API_BASE}/api/admin/pos/tables`, { headers });
            if (Array.isArray(res.data?.tables)) {
                setFloorTables(res.data.tables);
            }
        } catch {
            // Quiet fallback to DEFAULT_TABLES
        }
    }, []);

    const fetchCatalog = useCallback(async () => {
        try {
            const headers = getAuthHeaders();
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
                setCategories(catRes.value.data.categories.map((c) => c.name));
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
        let cancelled = false;
        const init = async () => {
            if (cancelled) return;
            await Promise.all([fetchCatalog(), fetchActiveOrders(), fetchFloorTables()]);
        };
        init();
        return () => {
            cancelled = true;
        };
    }, [fetchCatalog, fetchActiveOrders, fetchFloorTables]);

    // Derived category tabs with live item counts
    const categoryStats = useMemo(() => {
        const counts = new Map();
        menuItems.forEach((item) => {
            const cat = (item.category || 'Kitchen').trim();
            counts.set(cat, (counts.get(cat) || 0) + 1);
        });
        categories.forEach((cat) => {
            const trimmed = cat.trim();
            if (!counts.has(trimmed)) counts.set(trimmed, 0);
        });
        return [
            { name: 'All', count: menuItems.length },
            ...Array.from(counts.entries()).map(([name, count]) => ({ name, count }))
        ];
    }, [menuItems, categories]);

    // Filtered items
    const filteredItems = useMemo(() => {
        let list = menuItems;
        if (activeCategory !== 'All') {
            list = list.filter((item) => (item.category || 'Kitchen').trim().toLowerCase() === activeCategory.toLowerCase());
        }
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            list = list.filter(
                (item) =>
                    (item.name || '').toLowerCase().includes(q) ||
                    (item.description || '').toLowerCase().includes(q) ||
                    (item.category || '').toLowerCase().includes(q)
            );
        }
        return list;
    }, [menuItems, activeCategory, searchQuery]);

    // Selected table metadata from live DB floorTables
    const selectedTableInfo = useMemo(
        () => floorTables.find((t) => t.id === tableNumber) || null,
        [floorTables, tableNumber]
    );

    const tableOptions = useMemo(() => {
        if (floorTables.length > 0) return floorTables;
        return DEFAULT_TABLES.map((id) => ({ id, effectiveStatus: 'available', activeOrder: null }));
    }, [floorTables]);

    // Existing recalled items subtotal
    const recalledSubtotal = useMemo(() => {
        if (!activeRecalledOrder) return 0;
        if (activeRecalledOrder.subtotal !== undefined && activeRecalledOrder.subtotal !== null) {
            return Number(activeRecalledOrder.subtotal);
        }
        return (activeRecalledOrder.items || []).reduce(
            (sum, i) => sum + Number(i.price || 0) * Number(i.quantity || 1),
            0
        );
    }, [activeRecalledOrder]);

    // New slip items subtotal
    const newSlipSubtotal = useMemo(
        () => orderSlip.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0),
        [orderSlip]
    );

    const combinedSubtotal = activeRecalledOrder ? recalledSubtotal + newSlipSubtotal : newSlipSubtotal;

    const discountAmount = useMemo(() => {
        if (combinedSubtotal <= 0) return 0;
        const val = Math.max(0, Number(discountValue) || 0);
        if (val <= 0) {
            return activeRecalledOrder ? Number(activeRecalledOrder.discount_amount || 0) : 0;
        }
        if (discountMode === 'rm') {
            return Math.min(combinedSubtotal, val);
        }
        return Math.min(combinedSubtotal, Number(((combinedSubtotal * val) / 100).toFixed(2)));
    }, [combinedSubtotal, discountMode, discountValue, activeRecalledOrder]);

    const resolvedDiscountLabel = useMemo(() => {
        const val = Math.max(0, Number(discountValue) || 0);
        if (val <= 0) {
            return activeRecalledOrder?.discount_label || '';
        }
        if (discountLabel.trim()) return discountLabel.trim();
        return discountMode === 'rm' ? `Custom RM ${val.toFixed(2)}` : `${val}% Discount`;
    }, [discountMode, discountValue, discountLabel, activeRecalledOrder]);

    const grandTotal = useMemo(
        () => Math.max(0, combinedSubtotal - discountAmount),
        [combinedSubtotal, discountAmount]
    );

    const cashTenderedNum = Number(cashTendered) || 0;
    const changeDue = Math.max(0, cashTenderedNum - grandTotal);
    const isCashSufficient = paymentMethod !== 'cash' || cashTenderedNum >= grandTotal;

    const combinedItemsForSplit = useMemo(() => {
        if (!activeRecalledOrder) return orderSlip;
        return [...(activeRecalledOrder.items || []), ...orderSlip];
    }, [activeRecalledOrder, orderSlip]);

    const addItemToSlip = (item) => {
        setErrorMessage('');
        setOrderSlip((prev) => {
            const idx = prev.findIndex((i) => i.menu_item_id === item.id);
            if (idx > -1) {
                const next = [...prev];
                next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
                return next;
            }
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
        });
    };

    const updateItemQuantity = (menu_item_id, delta) => {
        setOrderSlip((prev) =>
            prev
                .map((item) => {
                    if (item.menu_item_id === menu_item_id) {
                        const newQty = item.quantity + delta;
                        return newQty > 0 ? { ...item, quantity: newQty } : null;
                    }
                    return item;
                })
                .filter(Boolean)
        );
    };

    const updateItemRemarks = (menu_item_id, remarks) => {
        setOrderSlip((prev) =>
            prev.map((item) =>
                item.menu_item_id === menu_item_id ? { ...item, remarks } : item
            )
        );
    };

    const toggleQuickModifier = (item, chip) => {
        const current = (item.remarks || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
        const exists = current.some((c) => c.toLowerCase() === chip.toLowerCase());
        const next = exists
            ? current.filter((c) => c.toLowerCase() !== chip.toLowerCase())
            : [...current, chip];
        updateItemRemarks(item.menu_item_id, next.join(', '));
    };

    const getItemQuantityInSlip = (itemId) => {
        const found = orderSlip.find((i) => i.menu_item_id === itemId);
        return found ? found.quantity : 0;
    };

    const resetDraftState = useCallback(() => {
        setOrderSlip([]);
        setExpandedNoteItemId(null);
        setTicketNumber(Math.floor(1000 + Math.random() * 9000));
        setCashTendered('');
        setDiscountMode('pct');
        setDiscountValue(0);
        setDiscountLabel('');
        setShowCustomDiscount(false);
        setErrorMessage('');
    }, []);

    const handleClearSlip = () => {
        if (orderSlip.length > 0 && !window.confirm('Clear all items from current order ticket?')) {
            return;
        }
        resetDraftState();
    };

    const handleExitRecalledOrder = () => {
        setLocalRecalledOrder(null);
        onClearRecalledOrder?.();
        resetDraftState();
    };

    const handleParkTicket = useCallback(() => {
        if (activeRecalledOrder || orderSlip.length === 0) return;
        const held = {
            id: `HOLD-${Date.now()}`,
            parkedAt: new Date().toISOString(),
            ticketNumber,
            orderType,
            tableNumber,
            dineInPax,
            customerName,
            customerPhone,
            deliveryAddress,
            items: orderSlip,
            discountMode,
            discountValue,
            discountLabel,
            total: grandTotal
        };
        setHeldTickets((prev) => [held, ...prev].slice(0, 8));
        resetDraftState();
    }, [
        activeRecalledOrder,
        orderSlip,
        ticketNumber,
        orderType,
        tableNumber,
        dineInPax,
        customerName,
        customerPhone,
        deliveryAddress,
        discountMode,
        discountValue,
        discountLabel,
        grandTotal,
        resetDraftState
    ]);

    const handleRestoreHeldTicket = (held) => {
        if (activeRecalledOrder) {
            setLocalRecalledOrder(null);
            onClearRecalledOrder?.();
        }
        setTicketNumber(held.ticketNumber || ticketNumber);
        setOrderType(held.orderType || 'dine_in');
        if (held.tableNumber) setTableNumber(held.tableNumber);
        if (held.dineInPax) setDineInPax(held.dineInPax);
        if (held.customerName) setCustomerName(held.customerName);
        if (held.customerPhone) setCustomerPhone(held.customerPhone);
        if (held.deliveryAddress) setDeliveryAddress(held.deliveryAddress);
        setOrderSlip(held.items || []);
        setDiscountMode(held.discountMode || 'pct');
        setDiscountValue(held.discountValue || 0);
        setDiscountLabel(held.discountLabel || '');
        setHeldTickets((prev) => prev.filter((t) => t.id !== held.id));
        setErrorMessage('');
    };

    const handleRemoveHeldTicket = (heldId) => {
        setHeldTickets((prev) => prev.filter((t) => t.id !== heldId));
    };

    // Append new items to an existing recalled table order
    const handleSendAdditionalItems = async () => {
        if (!activeRecalledOrder?.id || orderSlip.length === 0) return;
        setIsSubmitting(true);
        setErrorMessage('');
        try {
            const headers = getAuthHeaders();
            const res = await axios.post(
                `${API_BASE}/api/admin/orders/${activeRecalledOrder.id}/items`,
                {
                    items: orderSlip.map((item) => ({
                        menu_item_id: item.menu_item_id,
                        quantity: item.quantity,
                        remarks: item.remarks || undefined
                    }))
                },
                { headers }
            );

            const updatedOrder = res.data?.order || activeRecalledOrder;
            const receiptData = {
                headline: 'Additional Items Sent to Kitchen',
                defaultTab: 'kot',
                orderId: updatedOrder.id,
                orderNumber: updatedOrder.order_number || activeRecalledOrder.order_number,
                orderType: 'dine_in',
                tableNumber: updatedOrder.table_number || tableNumber,
                dineInPax,
                customerName: updatedOrder.customer_name || customerName,
                items: [...orderSlip],
                subtotal: newSlipSubtotal,
                discount: 0,
                grandTotal: newSlipSubtotal,
                paymentMethod,
                isPaid: false,
                createdAt: new Date().toISOString()
            };

            setLocalRecalledOrder(updatedOrder);
            setOrderSlip([]);
            setSubmitSuccess(receiptData);
            await Promise.all([fetchActiveOrders(), fetchFloorTables()]);
            onOrderPlaced?.(receiptData);
        } catch (err) {
            setErrorMessage(err.response?.data?.message || 'Failed to add items to open tab.');
        } finally {
            setIsSubmitting(false);
        }
    };

    // Settle & Close a recalled table order (append new items first if any)
    const handleSettleRecalledOrder = useCallback(async () => {
        if (!activeRecalledOrder?.id) return;
        if (paymentMethod === 'cash' && cashTenderedNum < grandTotal) {
            setErrorMessage(`Insufficient cash tendered. Total is RM ${grandTotal.toFixed(2)}.`);
            return;
        }

        setIsSubmitting(true);
        setErrorMessage('');
        try {
            const headers = getAuthHeaders();
            if (orderSlip.length > 0) {
                await axios.post(
                    `${API_BASE}/api/admin/orders/${activeRecalledOrder.id}/items`,
                    {
                        items: orderSlip.map((item) => ({
                            menu_item_id: item.menu_item_id,
                            quantity: item.quantity,
                            remarks: item.remarks || undefined
                        }))
                    },
                    { headers }
                );
            }

            await axios.post(
                `${API_BASE}/api/admin/orders/${activeRecalledOrder.id}/settle`,
                {
                    paymentMethod,
                    discountAmount,
                    discountLabel: resolvedDiscountLabel,
                    completeOrder: true
                },
                { headers }
            );

            const receiptData = {
                headline: `Table ${activeRecalledOrder.table_number || tableNumber} Settled & Closed`,
                defaultTab: 'receipt',
                orderId: activeRecalledOrder.id,
                orderNumber: activeRecalledOrder.order_number || `#${activeRecalledOrder.id}`,
                orderType: 'dine_in',
                tableNumber: activeRecalledOrder.table_number || tableNumber,
                dineInPax,
                customerName: activeRecalledOrder.customer_name || customerName,
                items: combinedItemsForSplit,
                subtotal: combinedSubtotal,
                discount: discountAmount,
                discountLabel: resolvedDiscountLabel,
                grandTotal,
                paymentMethod,
                cashTendered: cashTenderedNum,
                changeDue,
                isPaid: true,
                paymentStatus: 'paid',
                createdAt: new Date().toISOString()
            };

            setSubmitSuccess(receiptData);
            setLocalRecalledOrder(null);
            onClearRecalledOrder?.();
            resetDraftState();
            await Promise.all([fetchActiveOrders(), fetchFloorTables()]);
            onOrderPlaced?.(receiptData);
        } catch (err) {
            setErrorMessage(err.response?.data?.message || 'Failed to settle table order.');
        } finally {
            setIsSubmitting(false);
        }
    }, [
        activeRecalledOrder,
        paymentMethod,
        cashTenderedNum,
        grandTotal,
        orderSlip,
        discountAmount,
        resolvedDiscountLabel,
        tableNumber,
        dineInPax,
        customerName,
        combinedItemsForSplit,
        combinedSubtotal,
        changeDue,
        onClearRecalledOrder,
        resetDraftState,
        fetchActiveOrders,
        fetchFloorTables,
        onOrderPlaced
    ]);

    // Create a brand new order (either Open Tab `markPaid: false` or Charge & Settle `markPaid: true`)
    const handleCreateOrder = useCallback(
        async (markPaid) => {
            if (orderSlip.length === 0) {
                setErrorMessage('Order ticket is empty. Select a dish to begin.');
                return;
            }
            if (markPaid && paymentMethod === 'cash' && cashTenderedNum < grandTotal) {
                setErrorMessage(`Insufficient cash tendered. Total is RM ${grandTotal.toFixed(2)}.`);
                return;
            }

            setIsSubmitting(true);
            setErrorMessage('');

            try {
                const headers = getAuthHeaders();
                const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                const payload = {
                    orderType,
                    customerName: customerName || (orderType === 'dine_in' ? `${tableNumber} Guest` : 'Walk-in Guest'),
                    customerPhone: customerPhone || '012-3456789',
                    customerEmail: 'cashier@maleqcuisine.com',
                    items: orderSlip.map((item) => ({
                        menu_item_id: item.menu_item_id,
                        quantity: item.quantity,
                        remarks: item.remarks || undefined
                    })),
                    branchId: branchId || 1,
                    tableNumber: orderType === 'dine_in' ? tableNumber : undefined,
                    dineInTime: orderType === 'dine_in' ? nowTime : undefined,
                    dineInPax: orderType === 'dine_in' ? Number(dineInPax) : undefined,
                    deliverySessionId: orderType === 'delivery' ? deliverySessionId || 1 : undefined,
                    deliveryAddress: orderType === 'delivery' ? deliveryAddress : undefined,
                    paymentMethod: paymentMethod === 'cash' ? 'cash' : paymentMethod === 'qr_code' ? 'qr_code' : 'gateway',
                    discountAmount,
                    discountLabel: resolvedDiscountLabel,
                    markPaid: Boolean(markPaid)
                };

                const response = await axios.post(`${API_BASE}/api/orders/create`, payload, { headers });

                const receiptData = {
                    headline: markPaid ? 'Order Paid & Sent to Kitchen' : 'Open Tab Sent to Kitchen',
                    defaultTab: markPaid ? 'receipt' : 'kot',
                    orderId: response.data?.orderId || ticketNumber,
                    orderNumber: response.data?.orderNumber || `#${ticketNumber}`,
                    trackingToken: response.data?.trackingToken || `TK-${ticketNumber}`,
                    ticketNumber,
                    orderType,
                    tableNumber: orderType === 'dine_in' ? tableNumber : null,
                    dineInPax,
                    customerName: payload.customerName,
                    customerPhone: payload.customerPhone,
                    items: [...orderSlip],
                    subtotal: newSlipSubtotal,
                    discount: discountAmount,
                    discountLabel: resolvedDiscountLabel,
                    grandTotal,
                    paymentMethod,
                    cashTendered: markPaid ? cashTenderedNum : 0,
                    changeDue: markPaid ? changeDue : 0,
                    isPaid: Boolean(markPaid),
                    paymentStatus: markPaid ? 'paid' : 'unpaid',
                    createdAt: new Date().toISOString()
                };

                setSubmitSuccess(receiptData);
                await Promise.all([fetchActiveOrders(), fetchFloorTables()]);
                onOrderPlaced?.(receiptData);
            } catch (err) {
                console.error('POS Checkout submission error:', err);
                setErrorMessage(err.response?.data?.message || err.message || 'Failed to submit order.');
            } finally {
                setIsSubmitting(false);
            }
        },
        [
            orderSlip,
            paymentMethod,
            cashTenderedNum,
            grandTotal,
            orderType,
            customerName,
            tableNumber,
            customerPhone,
            branchId,
            dineInPax,
            deliverySessionId,
            deliveryAddress,
            discountAmount,
            resolvedDiscountLabel,
            ticketNumber,
            newSlipSubtotal,
            changeDue,
            fetchActiveOrders,
            fetchFloorTables,
            onOrderPlaced
        ]
    );

    const handleStartNewOrder = () => {
        setSubmitSuccess(null);
        resetDraftState();
    };

    // Keyboard shortcuts: / search, 1-9 categories, F2 park, Escape clear, Cmd/Ctrl+Enter charge
    useEffect(() => {
        const onKeyDown = (e) => {
            const tag = (e.target?.tagName || '').toLowerCase();
            const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable;

            if (e.key === 'Escape') {
                if (showSplitBill) setShowSplitBill(false);
                if (submitSuccess) setSubmitSuccess(null);
                if (expandedNoteItemId) setExpandedNoteItemId(null);
                if (document.activeElement === searchInputRef.current) {
                    searchInputRef.current.blur();
                }
                return;
            }

            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                if (isSubmitting) return;
                if (activeRecalledOrder) {
                    if (isCashSufficient) handleSettleRecalledOrder();
                } else if (orderSlip.length > 0 && isCashSufficient) {
                    const shouldMarkPaid = orderType === 'dine_in' ? true : paymentMethod === 'cash' || markPaidToggle;
                    handleCreateOrder(shouldMarkPaid);
                }
                return;
            }

            if (isTyping) return;

            if (e.key === '/') {
                e.preventDefault();
                searchInputRef.current?.focus();
            } else if (e.key === 'F2') {
                e.preventDefault();
                handleParkTicket();
            } else if (e.key >= '1' && e.key <= '9') {
                const idx = Number(e.key) - 1;
                if (categoryStats[idx]) {
                    setActiveCategory(categoryStats[idx].name);
                }
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [
        showSplitBill,
        submitSuccess,
        expandedNoteItemId,
        isSubmitting,
        activeRecalledOrder,
        isCashSufficient,
        orderSlip.length,
        orderType,
        paymentMethod,
        markPaidToggle,
        categoryStats,
        handleParkTicket,
        handleSettleRecalledOrder,
        handleCreateOrder
    ]);

    const orderHeaderTitle = activeRecalledOrder
        ? `Tab ${activeRecalledOrder.order_number || `#${activeRecalledOrder.id}`}`
        : orderType === 'dine_in'
        ? `Table ${tableNumber}`
        : orderType === 'pickup'
        ? 'Take Away'
        : 'Delivery Order';

    const orderHeaderSub = activeRecalledOrder
        ? `${activeRecalledOrder.table_number || tableNumber} · ${activeRecalledOrder.customer_name || 'Dine-in Guest'}`
        : orderType === 'dine_in'
        ? `${customerName} · ${dineInPax} guests`
        : orderType === 'pickup'
        ? `${customerName} · ${customerPhone}`
        : `${customerName} · ${deliveryAddress || 'Campus drop-off'}`;

    const applyPresetDiscount = (pct, label) => {
        setDiscountMode('pct');
        setDiscountValue(pct);
        setDiscountLabel(label);
        setShowCustomDiscount(false);
    };

    return (
        <div className="flex flex-col xl:flex-row gap-5 h-full min-h-[calc(100vh-118px)]">
            {/* CENTER WORKSPACE: SEARCH, HELD TICKETS, CATEGORIES, DISH GRID & LIVE QUEUE */}
            <div className="flex-1 min-w-0 flex flex-col gap-3.5">
                {/* Search, Shortcut Hint & Controls Row */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="relative flex-1 min-w-[220px] max-w-xl">
                        <svg
                            className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            strokeWidth="1.75"
                        >
                            <circle cx="11" cy="11" r="7" />
                            <path strokeLinecap="round" d="m20 20-3.5-3.5" />
                        </svg>
                        <input
                            ref={searchInputRef}
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search dish name or category..."
                            className="w-full h-11 pl-10 pr-9 rounded-xl border border-[var(--rule)] bg-white text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)] outline-none transition-all"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                aria-label="Clear search"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded flex items-center justify-center text-[var(--muted)] hover:text-[var(--ink)]"
                            >
                                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M18 6 6 18M6 6l12 12" />
                                </svg>
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="hidden 2xl:inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-white border border-[var(--rule)] text-[11px] text-[var(--muted)]">
                            <kbd className="font-mono font-semibold text-[var(--ink)]">/</kbd> Search
                            <span>·</span>
                            <kbd className="font-mono font-semibold text-[var(--ink)]">F2</kbd> Park
                            <span>·</span>
                            <kbd className="font-mono font-semibold text-[var(--ink)]">⌘↵</kbd> Charge
                        </span>

                        {onOpenTables && (
                            <button
                                type="button"
                                onClick={onOpenTables}
                                className="h-11 px-3 rounded-xl border border-[var(--rule)] bg-white hover:bg-[#F4F1EC] text-xs font-medium text-[var(--ink)] transition-colors"
                            >
                                Floor Plan
                            </button>
                        )}

                        {branches.length > 1 && (
                            <select
                                value={branchId}
                                onChange={(e) => setBranchId(Number(e.target.value))}
                                aria-label="Active outlet"
                                className="h-11 px-3 rounded-xl border border-[var(--rule)] bg-white text-xs font-medium text-[var(--ink)] focus:border-[var(--accent)] outline-none"
                            >
                                {branches.map((b) => (
                                    <option key={b.id} value={b.id}>
                                        {b.name}
                                    </option>
                                ))}
                            </select>
                        )}

                        <button
                            type="button"
                            onClick={() => {
                                fetchCatalog();
                                fetchFloorTables();
                                fetchActiveOrders();
                            }}
                            title="Refresh menu & tables"
                            aria-label="Refresh menu and tables"
                            className="h-11 w-11 rounded-xl border border-[var(--rule)] bg-white hover:bg-[#F4F1EC] text-[var(--ink)] flex items-center justify-center transition-colors"
                        >
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
                                <path d="M21 3v5h-5" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Held / Parked Tickets Strip */}
                {heldTickets.length > 0 && (
                    <div className="bg-white border border-[var(--rule)] rounded-xl px-3 py-2 flex items-center gap-2 overflow-x-auto shrink-0">
                        <span className="text-[11px] font-semibold text-[var(--muted)] shrink-0 pr-2 border-r border-[var(--rule)]">
                            Held ({heldTickets.length})
                        </span>
                        {heldTickets.map((held) => {
                            const count = (held.items || []).reduce((s, i) => s + Number(i.quantity || 1), 0);
                            return (
                                <div
                                    key={held.id}
                                    className="flex items-center gap-1.5 pl-2.5 pr-1 py-1 rounded-lg bg-[var(--ground)] border border-[var(--rule)] shrink-0"
                                >
                                    <button
                                        type="button"
                                        onClick={() => handleRestoreHeldTicket(held)}
                                        className="text-left text-xs text-[var(--ink)] hover:text-[var(--accent)] transition-colors tabular-nums"
                                    >
                                        <span className="font-semibold">
                                            {held.orderType === 'dine_in' ? held.tableNumber : held.customerName || 'Walk-in'}
                                        </span>
                                        <span className="text-[var(--muted)] ml-1.5">
                                            {count} items · RM {Number(held.total || 0).toFixed(2)}
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveHeldTicket(held.id)}
                                        aria-label="Discard held ticket"
                                        className="w-6 h-6 rounded flex items-center justify-center text-[var(--muted)] hover:text-[var(--late)]"
                                    >
                                        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M18 6 6 18M6 6l12 12" />
                                        </svg>
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Category Cards Row */}
                <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1">
                    {categoryStats.map((cat, idx) => {
                        const isActive = activeCategory === cat.name;
                        return (
                            <button
                                key={cat.name}
                                type="button"
                                onClick={() => setActiveCategory(cat.name)}
                                className={`min-w-[116px] max-w-[155px] shrink-0 rounded-xl p-3 text-left border transition-all duration-150 flex flex-col justify-between gap-2 ${
                                    isActive
                                        ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                                        : 'bg-white border-[var(--rule)] text-[var(--ink)] hover:border-[#CFC9C0]'
                                }`}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <div
                                        className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                                            isActive ? 'bg-white text-[var(--accent)]' : 'bg-[var(--ground)] text-[var(--muted)]'
                                        }`}
                                    >
                                        <CategoryIcon name={cat.name} />
                                    </div>
                                    {idx < 9 && (
                                        <span className="text-[10px] font-mono text-[var(--muted)] tabular-nums">
                                            {idx + 1}
                                        </span>
                                    )}
                                </div>
                                <div>
                                    <div className="text-[13px] font-semibold leading-tight truncate">{cat.name}</div>
                                    <div
                                        className={`text-[11px] mt-0.5 tabular-nums ${
                                            isActive ? 'text-[var(--accent)]/80 font-medium' : 'text-[var(--muted)]'
                                        }`}
                                    >
                                        {cat.count} {cat.count === 1 ? 'item' : 'items'}
                                    </div>
                                </div>
                            </button>
                        );
                    })}
                </div>

                {/* Dish Grid */}
                <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
                    {loadingMenu ? (
                        <div className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-4 gap-3.5">
                            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                                <div key={n} className="bg-white border border-[var(--rule)] rounded-xl p-3 space-y-2.5">
                                    <div className="aspect-[4/3] rounded-lg skeleton-shimmer" />
                                    <div className="h-4 rounded w-4/5 skeleton-shimmer" />
                                    <div className="h-3 rounded w-2/5 skeleton-shimmer" />
                                    <div className="h-9 rounded-lg w-full skeleton-shimmer" />
                                </div>
                            ))}
                        </div>
                    ) : filteredItems.length === 0 ? (
                        <div className="bg-white border border-[var(--rule)] rounded-xl p-12 text-center text-[var(--muted)]">
                            <p className="text-sm font-semibold text-[var(--ink)]">No dishes match your filter</p>
                            <p className="text-xs mt-1">Try selecting another category or clearing the search term.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-4 gap-3.5 pb-2">
                            {filteredItems.map((dish) => {
                                const inCartQty = getItemQuantityInSlip(dish.id);
                                const isSelected = inCartQty > 0;
                                return (
                                    <article
                                        key={dish.id}
                                        className={`bg-white rounded-xl p-3 flex flex-col justify-between transition-all duration-150 ${
                                            isSelected
                                                ? 'border border-[var(--accent)] shadow-sm'
                                                : 'border border-[var(--rule)] hover:border-[#CFC9C0]'
                                        }`}
                                    >
                                        <div>
                                            <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-[#F4F1EC] group">
                                                <img
                                                    src={getImageUrl(dish.image_url)}
                                                    alt={dish.name}
                                                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                                    loading="lazy"
                                                    onError={(e) => {
                                                        e.currentTarget.src = food1;
                                                    }}
                                                />
                                                {dish.tag && (
                                                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#14110F]/80 text-white text-[10px] font-medium">
                                                        {dish.tag}
                                                    </span>
                                                )}
                                                {isSelected && (
                                                    <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[var(--accent)] text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                                                        {inCartQty}
                                                    </span>
                                                )}
                                            </div>

                                            <h4
                                                className="mt-2.5 text-[14px] font-semibold text-[var(--ink)] line-clamp-2 min-h-[2.4rem] leading-snug"
                                                title={dish.name}
                                            >
                                                {dish.name}
                                            </h4>

                                            <div className="flex items-center justify-between gap-2 mt-1.5 mb-2.5">
                                                <span className="text-[14px] font-semibold text-[var(--accent)] tabular-nums">
                                                    RM {Number(dish.price).toFixed(2)}
                                                </span>
                                                <span className="text-[11px] text-[var(--muted)] truncate max-w-[100px]">
                                                    {dish.category || 'Kitchen'}
                                                </span>
                                            </div>
                                        </div>

                                        {isSelected ? (
                                            <div className="h-9 rounded-lg border border-[var(--rule)] bg-[#FAF9F7] px-1.5 flex items-center justify-between">
                                                <button
                                                    type="button"
                                                    onClick={() => updateItemQuantity(dish.id, -1)}
                                                    aria-label={`Remove one ${dish.name}`}
                                                    className="w-7 h-7 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white flex items-center justify-center text-sm font-semibold transition-colors"
                                                >
                                                    −
                                                </button>
                                                <b className="text-sm font-semibold text-[var(--ink)] tabular-nums">{inCartQty}</b>
                                                <button
                                                    type="button"
                                                    onClick={() => addItemToSlip(dish)}
                                                    aria-label={`Add one ${dish.name}`}
                                                    className="w-7 h-7 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white flex items-center justify-center text-sm font-semibold transition-colors"
                                                >
                                                    +
                                                </button>
                                            </div>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => addItemToSlip(dish)}
                                                className="h-9 w-full rounded-lg bg-[var(--accent-soft)] hover:bg-[var(--accent)] text-[var(--accent)] hover:text-white text-[13px] font-semibold transition-colors"
                                            >
                                                Add Dish
                                            </button>
                                        )}
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Bottom Live Kitchen Orders Strip */}
                <div className="bg-white border border-[var(--rule)] rounded-xl px-3.5 py-2.5 flex items-center gap-3 overflow-x-auto shrink-0">
                    <div className="flex items-center gap-2 pr-3 border-r border-[var(--rule)] shrink-0">
                        <span className="w-2 h-2 rounded-full bg-[var(--accent)]" />
                        <span className="text-xs font-semibold text-[var(--ink)] whitespace-nowrap">Live Kitchen</span>
                    </div>

                    {activeKitchenOrders.length === 0 ? (
                        <span className="text-xs text-[var(--muted)]">
                            No active tickets in the kitchen queue right now.
                        </span>
                    ) : (
                        <div className="flex items-center gap-2.5 flex-1 overflow-x-auto">
                            {activeKitchenOrders.map((ord) => {
                                const badgeCode = ord.table_number || ord.order_number || `#${ord.id}`;
                                const statusLabel =
                                    ord.status === 'ready'
                                        ? 'Ready'
                                        : ord.status === 'preparing'
                                        ? 'Cooking'
                                        : 'New';
                                const statusClass =
                                    ord.status === 'ready' ? 't2' : ord.status === 'preparing' ? 't1' : 't0';
                                return (
                                    <button
                                        key={ord.id}
                                        type="button"
                                        onClick={() => onOpenKitchen?.()}
                                        className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg border border-[var(--rule)] hover:border-[var(--accent)] bg-[var(--ground)]/60 shrink-0 transition-colors text-left"
                                    >
                                        <span className="w-8 h-8 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                                            {String(badgeCode).slice(0, 4)}
                                        </span>
                                        <div className="min-w-0">
                                            <div className="text-xs font-semibold text-[var(--ink)] truncate max-w-[110px]">
                                                {ord.customer_name || 'Guest'}
                                            </div>
                                            <div className="text-[11px] text-[var(--muted)] tabular-nums">
                                                {ord.items?.length || 1} items · Kitchen
                                            </div>
                                        </div>
                                        <span className={`tag ${statusClass} text-[11px]`}>{statusLabel}</span>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* RIGHT SIDEBAR: ORDER TICKET & PAYMENT */}
            <aside className="w-full xl:w-[400px] shrink-0 bg-white border border-[var(--rule)] rounded-xl p-4 flex flex-col gap-3 xl:max-h-[calc(100vh-118px)]">
                {/* Recalled Open Table Banner */}
                {activeRecalledOrder && (
                    <div className="p-2.5 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/40 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                            <p className="text-xs font-semibold text-[var(--accent)] truncate">
                                Existing Tab {activeRecalledOrder.order_number || `#${activeRecalledOrder.id}`} · {activeRecalledOrder.table_number || tableNumber}
                            </p>
                            <p className="text-[11px] text-[var(--ink)]/80">
                                Add new round items or settle &amp; close table.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={handleExitRecalledOrder}
                            className="h-8 px-2.5 rounded-lg bg-white border border-[var(--accent)]/40 text-[11px] font-semibold text-[var(--accent)] shrink-0 hover:bg-[var(--ground)]"
                        >
                            + New Ticket
                        </button>
                    </div>
                )}

                {/* Header with Park / Edit / Clear */}
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <h2 className="text-lg font-semibold text-[var(--ink)] truncate">{orderHeaderTitle}</h2>
                            {!activeRecalledOrder && (
                                <span className="text-[11px] font-medium text-[var(--muted)] tabular-nums">#{ticketNumber}</span>
                            )}
                        </div>
                        <p className="text-xs text-[var(--muted)] truncate mt-0.5">{orderHeaderSub}</p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                        {!activeRecalledOrder && orderSlip.length > 0 && (
                            <button
                                type="button"
                                onClick={handleParkTicket}
                                title="Park ticket (F2)"
                                className="h-9 px-2.5 rounded-lg border border-[var(--rule)] bg-[var(--ground)] text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)] transition-colors"
                            >
                                Park (F2)
                            </button>
                        )}
                        {!activeRecalledOrder && (
                            <button
                                type="button"
                                onClick={() => setShowOrderDetailsEdit((v) => !v)}
                                title="Edit table & guest details"
                                aria-label="Edit table and guest details"
                                className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors ${
                                    showOrderDetailsEdit
                                        ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                                        : 'border-[var(--rule)] bg-[var(--ground)] text-[var(--ink)] hover:border-[#CFC9C0]'
                                }`}
                            >
                                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M12 20h9" />
                                    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                                </svg>
                            </button>
                        )}
                        {orderSlip.length > 0 && (
                            <button
                                type="button"
                                onClick={handleClearSlip}
                                className="h-9 px-2.5 rounded-lg border border-[var(--rule)] text-xs font-medium text-[var(--muted)] hover:text-[var(--late)] hover:border-[#FCE4E1] transition-colors"
                            >
                                Clear
                            </button>
                        )}
                    </div>
                </div>

                {/* Order Type Segmented Pill Switcher (hidden while editing a recalled dine-in tab) */}
                {!activeRecalledOrder && (
                    <div className="bg-[var(--ground)] p-1 rounded-full grid grid-cols-3 gap-1 border border-[var(--rule)]">
                        {[
                            { id: 'dine_in', label: 'Dine in' },
                            { id: 'pickup', label: 'Take Away' },
                            { id: 'delivery', label: 'Delivery' }
                        ].map((t) => {
                            const active = orderType === t.id;
                            return (
                                <button
                                    key={t.id}
                                    type="button"
                                    onClick={() => setOrderType(t.id)}
                                    className={`h-8 rounded-full text-xs font-semibold transition-all ${
                                        active
                                            ? 'bg-[var(--accent)] text-white'
                                            : 'text-[var(--muted)] hover:text-[var(--ink)]'
                                    }`}
                                >
                                    {t.label}
                                </button>
                            );
                        })}
                    </div>
                )}

                {/* Occupied Table 1-Click Recall Banner (when selecting an occupied table in Dine-In) */}
                {!activeRecalledOrder && orderType === 'dine_in' && selectedTableInfo?.activeOrder && (
                    <div className="p-2.5 rounded-xl bg-[#FBF0D3] border border-[#7A5300]/25 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#7A5300] truncate">
                                {tableNumber} has open tab {selectedTableInfo.activeOrder.order_number}
                            </p>
                            <p className="text-[11px] text-[#7A5300]/80 tabular-nums">
                                RM {Number(selectedTableInfo.activeOrder.total || 0).toFixed(2)} running
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setLocalRecalledOrder(selectedTableInfo.activeOrder)}
                            className="h-8 px-2.5 rounded-lg bg-white border border-[#7A5300]/30 text-[11px] font-semibold text-[#7A5300] shrink-0 hover:bg-[var(--ground)]"
                        >
                            Load Open Tab
                        </button>
                    </div>
                )}

                {/* Collapsible Context Editor */}
                {!activeRecalledOrder && (showOrderDetailsEdit || orderType === 'delivery') && (
                    <div className="p-3 rounded-xl bg-[var(--ground)] border border-[var(--rule)] space-y-2.5 text-xs">
                        {orderType === 'dine_in' && (
                            <div className="grid grid-cols-2 gap-2">
                                <label className="space-y-1">
                                    <span className="text-[11px] font-medium text-[var(--muted)]">Table</span>
                                    <select
                                        value={tableNumber}
                                        onChange={(e) => setTableNumber(e.target.value)}
                                        className="w-full h-9 px-2 rounded-lg border border-[var(--rule)] bg-white text-xs font-medium text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                                    >
                                        {tableOptions.map((t) => (
                                            <option key={t.id} value={t.id}>
                                                {t.activeOrder
                                                    ? `${t.id} (Occupied · ${t.activeOrder.order_number})`
                                                    : t.id}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <div className="space-y-1">
                                    <span className="text-[11px] font-medium text-[var(--muted)] block">Guests</span>
                                    <div className="h-9 rounded-lg border border-[var(--rule)] bg-white flex items-center justify-between px-1">
                                        <button
                                            type="button"
                                            onClick={() => setDineInPax((p) => Math.max(1, p - 1))}
                                            className="w-7 h-7 rounded hover:bg-[var(--ground)] font-semibold"
                                        >
                                            −
                                        </button>
                                        <b className="tabular-nums">{dineInPax}</b>
                                        <button
                                            type="button"
                                            onClick={() => setDineInPax((p) => p + 1)}
                                            className="w-7 h-7 rounded hover:bg-[var(--ground)] font-semibold"
                                        >
                                            +
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="grid grid-cols-2 gap-2">
                            <input
                                type="text"
                                value={customerName}
                                onChange={(e) => setCustomerName(e.target.value)}
                                placeholder="Customer name"
                                className="h-9 px-2.5 rounded-lg border border-[var(--rule)] bg-white text-xs outline-none focus:border-[var(--accent)]"
                            />
                            <input
                                type="text"
                                value={customerPhone}
                                onChange={(e) => setCustomerPhone(e.target.value)}
                                placeholder="Phone number"
                                className="h-9 px-2.5 rounded-lg border border-[var(--rule)] bg-white text-xs outline-none focus:border-[var(--accent)]"
                            />
                        </div>

                        {orderType === 'delivery' && (
                            <div className="space-y-2">
                                <select
                                    value={deliverySessionId || ''}
                                    onChange={(e) => setDeliverySessionId(Number(e.target.value))}
                                    className="w-full h-9 px-2 rounded-lg border border-[var(--rule)] bg-white text-xs font-medium outline-none focus:border-[var(--accent)]"
                                >
                                    {sessions.length > 0 ? (
                                        sessions.map((s) => (
                                            <option key={s.id} value={s.id}>
                                                {s.name || s.session_type || `Slot #${s.id}`}
                                            </option>
                                        ))
                                    ) : (
                                        <option value="1">Lunch Dispatch (11:30–13:00)</option>
                                    )}
                                </select>
                                <input
                                    type="text"
                                    value={deliveryAddress}
                                    onChange={(e) => setDeliveryAddress(e.target.value)}
                                    placeholder="Delivery block & room"
                                    className="w-full h-9 px-2.5 rounded-lg border border-[var(--rule)] bg-white text-xs outline-none focus:border-[var(--accent)]"
                                />
                            </div>
                        )}
                    </div>
                )}

                {/* Order Items List (Existing Recalled Items + New Round Items) */}
                <div className="flex-1 min-h-[140px] overflow-y-auto space-y-2 pr-0.5">
                    {activeRecalledOrder && (activeRecalledOrder.items || []).length > 0 && (
                        <div className="rounded-xl border border-[var(--rule)] bg-[var(--ground)]/70 p-2.5 space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--muted)]">
                                <span>Already Ordered</span>
                                <span className="tabular-nums text-[var(--ink)]">RM {recalledSubtotal.toFixed(2)}</span>
                            </div>
                            {(activeRecalledOrder.items || []).map((item, idx) => (
                                <div
                                    key={`existing-${item.id || idx}`}
                                    className="flex items-start justify-between gap-2 text-xs text-[var(--ink)] pt-1 border-t border-[var(--rule)]/70 first:border-t-0 first:pt-0"
                                >
                                    <div className="min-w-0">
                                        <span className="font-medium tabular-nums">{item.quantity}x </span>
                                        <span className="truncate">{item.name}</span>
                                        {item.remarks && (
                                            <p className="text-[10px] text-[var(--muted)]">{item.remarks}</p>
                                        )}
                                    </div>
                                    <span className="tabular-nums font-medium shrink-0">
                                        RM {(Number(item.price || 0) * Number(item.quantity || 1)).toFixed(2)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}

                    {activeRecalledOrder && orderSlip.length > 0 && (
                        <p className="text-[11px] font-semibold text-[var(--accent)] px-0.5">
                            New Round Items ({orderSlip.reduce((s, i) => s + i.quantity, 0)})
                        </p>
                    )}

                    {orderSlip.length === 0 && !activeRecalledOrder ? (
                        <div className="h-full min-h-[150px] rounded-xl border border-dashed border-[var(--rule)] bg-[var(--ground)]/50 flex flex-col items-center justify-center text-center p-6">
                            <p className="text-xs font-semibold text-[var(--ink)]">Ticket is empty</p>
                            <p className="text-[11px] text-[var(--muted)] mt-1">
                                Tap any dish card on the left to add it to this order.
                            </p>
                        </div>
                    ) : (
                        orderSlip.map((item) => {
                            const isNoteOpen = expandedNoteItemId === item.menu_item_id;
                            return (
                                <div
                                    key={item.menu_item_id}
                                    className="rounded-xl border border-[var(--rule)] p-2.5 bg-white hover:border-[#CFC9C0] transition-colors space-y-2"
                                >
                                    <div className="flex items-center gap-2.5">
                                        <img
                                            src={getImageUrl(item.image_url)}
                                            alt={item.name}
                                            className="w-11 h-11 rounded-lg object-cover bg-[#F4F1EC] shrink-0"
                                            onError={(e) => {
                                                e.currentTarget.src = food1;
                                            }}
                                        />

                                        <div className="min-w-0 flex-1">
                                            <div className="text-[13px] font-semibold text-[var(--ink)] truncate">{item.name}</div>
                                            <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[var(--muted)] tabular-nums">
                                                <span>RM {item.price.toFixed(2)}</span>
                                                <span>× {item.quantity}</span>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setExpandedNoteItemId(isNoteOpen ? null : item.menu_item_id)
                                                    }
                                                    className="text-[var(--accent)] hover:underline font-medium"
                                                >
                                                    {isNoteOpen ? 'Hide note' : item.remarks ? 'Edit note' : '+ Note'}
                                                </button>
                                            </div>
                                            {item.remarks && !isNoteOpen && (
                                                <div className="text-[11px] text-[var(--accent)] font-medium truncate mt-0.5">
                                                    {item.remarks}
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                                            <span className="text-[13px] font-semibold text-[var(--accent)] tabular-nums">
                                                RM {(item.price * item.quantity).toFixed(2)}
                                            </span>
                                            <div className="flex items-center gap-1 border border-[var(--rule)] rounded-md bg-[var(--ground)] px-1 h-7">
                                                <button
                                                    type="button"
                                                    onClick={() => updateItemQuantity(item.menu_item_id, -1)}
                                                    aria-label="Decrease quantity"
                                                    className="w-5 text-xs font-semibold text-[var(--ink)] hover:text-[var(--accent)]"
                                                >
                                                    −
                                                </button>
                                                <span className="text-[11px] font-semibold min-w-[14px] text-center tabular-nums">
                                                    {item.quantity}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => updateItemQuantity(item.menu_item_id, 1)}
                                                    aria-label="Increase quantity"
                                                    className="w-5 text-xs font-semibold text-[var(--ink)] hover:text-[var(--accent)]"
                                                >
                                                    +
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    {/* 1-Tap Inline Quick Modifiers */}
                                    {isNoteOpen && (
                                        <div className="pt-2 border-t border-[var(--rule)] space-y-2">
                                            <div className="flex flex-wrap gap-1">
                                                {QUICK_MODIFIERS.map((chip) => {
                                                    const active = (item.remarks || '')
                                                        .toLowerCase()
                                                        .includes(chip.toLowerCase());
                                                    return (
                                                        <button
                                                            key={chip}
                                                            type="button"
                                                            onClick={() => toggleQuickModifier(item, chip)}
                                                            className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                                                                active
                                                                    ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                                                                    : 'bg-[var(--ground)] border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
                                                            }`}
                                                        >
                                                            {chip}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                            <input
                                                type="text"
                                                value={item.remarks || ''}
                                                onChange={(e) => updateItemRemarks(item.menu_item_id, e.target.value)}
                                                placeholder="Custom kitchen note..."
                                                className="w-full h-8 px-2.5 rounded-lg border border-[var(--rule)] bg-[var(--ground)] text-xs outline-none focus:border-[var(--accent)] focus:bg-white"
                                            />
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>

                {/* Discount Controls & Totals */}
                <div className="pt-2.5 border-t border-[var(--rule)] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[var(--muted)]">Discount</span>
                        <div className="flex items-center gap-1">
                            {[
                                { pct: 0, label: 'None', name: '' },
                                { pct: 5, label: '5%', name: 'Student 5%' },
                                { pct: 10, label: '10%', name: 'Staff 10%' }
                            ].map((d) => {
                                const active = !showCustomDiscount && discountMode === 'pct' && Number(discountValue) === d.pct;
                                return (
                                    <button
                                        key={d.pct}
                                        type="button"
                                        onClick={() => applyPresetDiscount(d.pct, d.name)}
                                        className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                                            active
                                                ? 'bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/40'
                                                : 'bg-[var(--ground)] text-[var(--muted)] border border-transparent hover:text-[var(--ink)]'
                                        }`}
                                    >
                                        {d.label}
                                    </button>
                                );
                            })}
                            <button
                                type="button"
                                onClick={() => setShowCustomDiscount((v) => !v)}
                                className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                                    showCustomDiscount
                                        ? 'bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/40'
                                        : 'bg-[var(--ground)] text-[var(--muted)] border border-transparent hover:text-[var(--ink)]'
                                }`}
                            >
                                Custom
                            </button>
                        </div>
                    </div>

                    {showCustomDiscount && (
                        <div className="p-2 rounded-lg bg-[var(--ground)] border border-[var(--rule)] flex items-center gap-1.5">
                            <div className="flex rounded-md border border-[var(--rule)] bg-white overflow-hidden shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setDiscountMode('pct')}
                                    className={`px-2 h-8 text-[11px] font-semibold ${
                                        discountMode === 'pct' ? 'bg-[var(--ink)] text-white' : 'text-[var(--muted)]'
                                    }`}
                                >
                                    %
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setDiscountMode('rm')}
                                    className={`px-2 h-8 text-[11px] font-semibold ${
                                        discountMode === 'rm' ? 'bg-[var(--ink)] text-white' : 'text-[var(--muted)]'
                                    }`}
                                >
                                    RM
                                </button>
                            </div>
                            <input
                                type="number"
                                min="0"
                                step="0.50"
                                value={discountValue}
                                onChange={(e) => setDiscountValue(e.target.value)}
                                placeholder="0"
                                className="w-16 h-8 px-2 rounded-md border border-[var(--rule)] bg-white text-xs font-semibold tabular-nums outline-none focus:border-[var(--accent)]"
                            />
                            <input
                                type="text"
                                value={discountLabel}
                                onChange={(e) => setDiscountLabel(e.target.value)}
                                placeholder="Reason (optional)"
                                className="flex-1 min-w-0 h-8 px-2 rounded-md border border-[var(--rule)] bg-white text-xs outline-none focus:border-[var(--accent)]"
                            />
                        </div>
                    )}

                    <div className="space-y-1 text-xs">
                        <div className="flex justify-between text-[var(--muted)]">
                            <span>Sub Total</span>
                            <span className="tabular-nums font-medium text-[var(--ink)]">RM {combinedSubtotal.toFixed(2)}</span>
                        </div>
                        {discountAmount > 0 && (
                            <div className="flex justify-between text-[var(--accent)]">
                                <span>Discount{resolvedDiscountLabel ? ` (${resolvedDiscountLabel})` : ''}</span>
                                <span className="tabular-nums font-medium">− RM {discountAmount.toFixed(2)}</span>
                            </div>
                        )}
                        <div className="flex justify-between items-center pt-2 border-t border-dashed border-[var(--rule)] text-base font-semibold text-[var(--ink)]">
                            <div className="flex items-center gap-2">
                                <span>Total</span>
                                {grandTotal > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setShowSplitBill(true)}
                                        className="px-2 py-0.5 rounded-md border border-[var(--rule)] bg-[var(--ground)] hover:border-[var(--accent)] text-[11px] font-medium text-[var(--ink)]"
                                    >
                                        Split Bill
                                    </button>
                                )}
                            </div>
                            <span className="tabular-nums text-lg">RM {grandTotal.toFixed(2)}</span>
                        </div>
                    </div>
                </div>

                {/* Payment Method Cards */}
                <div className="space-y-2">
                    <div className="grid grid-cols-3 gap-2">
                        {[
                            {
                                id: 'cash',
                                label: 'Cash',
                                icon: (
                                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                                        <rect x="2" y="6" width="20" height="12" rx="2" />
                                        <circle cx="12" cy="12" r="2.5" />
                                        <path d="M6 12h.01M18 12h.01" />
                                    </svg>
                                )
                            },
                            {
                                id: 'gateway',
                                label: 'Card / FPX',
                                icon: (
                                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                                        <rect x="2" y="5" width="20" height="14" rx="2" />
                                        <path d="M2 10h20M6 15h4" />
                                    </svg>
                                )
                            },
                            {
                                id: 'qr_code',
                                label: 'DuitNow QR',
                                icon: (
                                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                                        <rect x="3" y="3" width="7" height="7" rx="1" />
                                        <rect x="14" y="3" width="7" height="7" rx="1" />
                                        <rect x="3" y="14" width="7" height="7" rx="1" />
                                        <path d="M14 14h3v3h-3zM17 17h4v4h-4zM14 21h3" />
                                    </svg>
                                )
                            }
                        ].map((pm) => {
                            const active = paymentMethod === pm.id;
                            return (
                                <button
                                    key={pm.id}
                                    type="button"
                                    onClick={() => setPaymentMethod(pm.id)}
                                    className={`rounded-xl py-2 px-2 border flex flex-col items-center justify-center gap-1 transition-all ${
                                        active
                                            ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)] font-semibold'
                                            : 'bg-white border-[var(--rule)] text-[var(--muted)] hover:text-[var(--ink)] hover:border-[#CFC9C0]'
                                    }`}
                                >
                                    {pm.icon}
                                    <span className="text-[11px]">{pm.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    {paymentMethod === 'cash' && grandTotal > 0 && (
                        <div className="p-2.5 rounded-xl bg-[var(--ground)] border border-[var(--rule)] space-y-2">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs text-[var(--muted)] font-medium">Cash Received</span>
                                <input
                                    type="number"
                                    step="0.50"
                                    value={cashTendered}
                                    onChange={(e) => setCashTendered(e.target.value)}
                                    placeholder={grandTotal.toFixed(2)}
                                    className="w-28 h-8 px-2.5 text-right rounded-lg border border-[var(--rule)] bg-white text-xs font-semibold tabular-nums focus:border-[var(--accent)] outline-none"
                                />
                            </div>
                            <div className="grid grid-cols-4 gap-1">
                                {[
                                    { label: 'Exact', val: grandTotal.toFixed(2) },
                                    { label: 'RM 20', val: '20' },
                                    { label: 'RM 50', val: '50' },
                                    { label: 'RM 100', val: '100' }
                                ].map((preset) => (
                                    <button
                                        key={preset.label}
                                        type="button"
                                        onClick={() => setCashTendered(preset.val)}
                                        className="py-1 rounded-md bg-white border border-[var(--rule)] hover:border-[var(--accent)] text-[11px] font-medium text-[var(--ink)]"
                                    >
                                        {preset.label}
                                    </button>
                                ))}
                            </div>
                            <div className="flex justify-between text-xs pt-1 border-t border-[var(--rule)]">
                                <span className="text-[var(--muted)]">Change due</span>
                                <span className="font-semibold text-[var(--ready)] tabular-nums">RM {changeDue.toFixed(2)}</span>
                            </div>
                        </div>
                    )}

                    {/* Counter Payment Collected Toggle for Takeaway / Delivery QR or Card */}
                    {!activeRecalledOrder && orderType !== 'dine_in' && paymentMethod !== 'cash' && (
                        <label className="flex items-center justify-between px-3 py-2 rounded-lg bg-[var(--ground)] border border-[var(--rule)] text-xs cursor-pointer">
                            <span className="font-medium text-[var(--ink)]">Payment collected at counter</span>
                            <input
                                type="checkbox"
                                checked={markPaidToggle}
                                onChange={(e) => setMarkPaidToggle(e.target.checked)}
                                className="w-4 h-4 accent-[var(--accent)]"
                            />
                        </label>
                    )}
                </div>

                {errorMessage && (
                    <div className="tag tl text-xs py-2 px-3 rounded-lg w-full justify-center" role="alert">
                        {errorMessage}
                    </div>
                )}

                {/* Action Buttons */}
                {activeRecalledOrder ? (
                    <div className="space-y-2">
                        {orderSlip.length > 0 && (
                            <button
                                type="button"
                                onClick={handleSendAdditionalItems}
                                disabled={isSubmitting}
                                className="h-10 w-full rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] hover:bg-[var(--accent)] text-[var(--accent)] hover:text-white font-semibold text-xs transition-colors"
                            >
                                {isSubmitting ? 'Sending...' : `+ Send New Items to Kitchen (${orderSlip.reduce((s, i) => s + i.quantity, 0)})`}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={handleSettleRecalledOrder}
                            disabled={isSubmitting || !isCashSufficient}
                            className="h-12 w-full rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-45 text-white font-semibold text-sm transition-colors tabular-nums"
                        >
                            {isSubmitting ? 'Settling Table...' : `Settle & Close Table · RM ${grandTotal.toFixed(2)}`}
                        </button>
                    </div>
                ) : orderType === 'dine_in' ? (
                    <div className="space-y-2">
                        <button
                            type="button"
                            onClick={() => handleCreateOrder(false)}
                            disabled={orderSlip.length === 0 || isSubmitting}
                            className="h-10 w-full rounded-xl border border-[var(--rule)] bg-white hover:bg-[#F4F1EC] disabled:opacity-45 text-[var(--ink)] font-semibold text-xs transition-colors"
                        >
                            {isSubmitting ? 'Sending...' : 'Send to Kitchen (Open Tab)'}
                        </button>
                        <button
                            type="button"
                            onClick={() => handleCreateOrder(true)}
                            disabled={orderSlip.length === 0 || isSubmitting || !isCashSufficient}
                            className="h-12 w-full rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-45 text-white font-semibold text-sm transition-colors tabular-nums"
                        >
                            {isSubmitting ? 'Processing...' : `Charge & Settle · RM ${grandTotal.toFixed(2)}`}
                        </button>
                    </div>
                ) : (
                    <button
                        type="button"
                        onClick={() => handleCreateOrder(paymentMethod === 'cash' || markPaidToggle)}
                        disabled={orderSlip.length === 0 || isSubmitting || !isCashSufficient}
                        className="h-12 w-full rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-45 text-white font-semibold text-sm transition-colors tabular-nums"
                    >
                        {isSubmitting ? 'Sending to Kitchen...' : `Charge & Place Order · RM ${grandTotal.toFixed(2)}`}
                    </button>
                )}
            </aside>

            {/* SPLIT BILL MODAL */}
            <PosSplitBillModal
                isOpen={showSplitBill}
                onClose={() => setShowSplitBill(false)}
                items={combinedItemsForSplit}
                subtotal={combinedSubtotal}
                discountAmount={discountAmount}
                grandTotal={grandTotal}
            />

            {/* 80MM THERMAL RECEIPT & KOT MODAL */}
            <PosReceiptPrint
                receipt={submitSuccess}
                onClose={() => setSubmitSuccess(null)}
                onNextOrder={handleStartNewOrder}
            />
        </div>
    );
}
