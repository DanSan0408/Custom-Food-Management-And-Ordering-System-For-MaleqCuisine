import { useCallback, useState, useEffect, useContext, useRef } from 'react';
import { OrderContext } from '../context/orderContextValue';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const getMenuImageUrl = (path) => {
    if (!path) return '';
    if (/^https?:\/\//i.test(path)) return path;
    return `${API_BASE}${path.startsWith('/') ? '' : '/'}${path}`;
};

const QUICK_CHIPS = [
    '🌶️ Less Spicy',
    '🔥 Extra Spicy',
    '🧅 No Onions',
    '🍲 Extra Gravy',
    '🥡 Sauce Separated',
    '🍚 Less Rice'
];

export default function MenuSelector() {
    const [menuItems, setMenuItems] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [filter, setFilter] = useState('all');
    const [query, setQuery] = useState('');

    // Remarks Modal State
    const [remarksModalItem, setRemarksModalItem] = useState(null);
    const [remarksText, setRemarksText] = useState('');
    const [modalQuantity, setModalQuantity] = useState(1);
    const dialogRef = useRef(null);
    const remarksInputRef = useRef(null);

    const { addToCart, cart } = useContext(OrderContext);

    const fetchMenuItems = useCallback(async () => {
        try {
            setLoading(true);
            const response = await axios.get(`${API_BASE}/api/orders/menu`);
            setMenuItems(response.data.items || []);
            setError(null);
        } catch (err) {
            setError('Failed to load menu items');
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, []);

    const fetchCategories = useCallback(async () => {
        try {
            const response = await axios.get(`${API_BASE}/api/orders/categories`);
            setCategories(response.data.categories || []);
        } catch (err) {
            console.error('Failed to load menu sections', err);
        }
    }, []);

    useEffect(() => {
        fetchMenuItems();
        fetchCategories();
    }, [fetchMenuItems, fetchCategories]);

    useEffect(() => {
        if (!remarksModalItem) return undefined;

        const previousFocus = document.activeElement;
        const previousBodyOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const getFocusableElements = () => Array.from(
            dialogRef.current?.querySelectorAll(
                'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
            ) || []
        );

        const handleDialogKeyDown = (event) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                setRemarksModalItem(null);
                return;
            }

            if (event.key !== 'Tab') return;
            const focusableElements = getFocusableElements();
            if (focusableElements.length === 0) {
                event.preventDefault();
                dialogRef.current?.focus();
                return;
            }

            const firstElement = focusableElements[0];
            const lastElement = focusableElements[focusableElements.length - 1];
            const activeElement = document.activeElement;
            if (event.shiftKey && (activeElement === firstElement || !dialogRef.current?.contains(activeElement))) {
                event.preventDefault();
                lastElement.focus();
            } else if (!event.shiftKey && (activeElement === lastElement || !dialogRef.current?.contains(activeElement))) {
                event.preventDefault();
                firstElement.focus();
            }
        };

        document.addEventListener('keydown', handleDialogKeyDown);
        remarksInputRef.current?.focus();

        return () => {
            document.removeEventListener('keydown', handleDialogKeyDown);
            document.body.style.overflow = previousBodyOverflow;
            if (previousFocus instanceof HTMLElement && document.contains(previousFocus)) {
                previousFocus.focus();
            }
        };
    }, [remarksModalItem]);

    const getItemQuantity = (itemId) => {
        return cart.filter(i => i.id === itemId).reduce((sum, i) => sum + i.quantity, 0);
    };

    const handleOpenRemarks = (item) => {
        setRemarksModalItem(item);
        setRemarksText('');
        setModalQuantity(1);
    };

    const handleChipClick = (chip) => {
        if (!remarksText.includes(chip)) {
            setRemarksText(prev => prev ? `${prev}, ${chip}` : chip);
        }
    };

    const handleAddWithRemarks = (skip = false) => {
        if (remarksModalItem) {
            const finalRemarks = skip ? '' : remarksText;
            for (let i = 0; i < modalQuantity; i++) {
                addToCart(remarksModalItem, finalRemarks);
            }
            setRemarksModalItem(null);
            setRemarksText('');
            setModalQuantity(1);
        }
    };

    const categoryFilters = ['all', ...categories.map(c => c.name), ...new Set(menuItems.map(item => item.category?.trim() || 'Kitchen Specials'))].filter((value, index, array) => array.indexOf(value) === index);
    const normalizedQuery = query.trim().toLocaleLowerCase();
    const filteredItems = menuItems.filter((item) => {
        const itemCategory = item.category?.trim() || 'Kitchen Specials';
        const matchesCategory = filter === 'all' || itemCategory === filter;
        const searchableText = `${item.name || ''} ${item.description || ''} ${item.category || ''}`.toLocaleLowerCase();
        return matchesCategory && (!normalizedQuery || searchableText.includes(normalizedQuery));
    });

    const sortedGroups = filteredItems.reduce((groups, item) => {
        const sectionName = item.category?.trim() || 'Kitchen Specials';
        if (!groups[sectionName]) {
            groups[sectionName] = [];
        }
        groups[sectionName].push(item);
        return groups;
    }, {});

    const configuredCategoryNames = new Set(categories.map(category => category.name));
    const orderedSections = [
        ...categories.map(category => ({
            name: category.name,
            items: (sortedGroups[category.name] || []).sort((left, right) => (left.name || '').localeCompare(right.name || ''))
        })),
        ...Object.entries(sortedGroups)
            .filter(([name]) => !configuredCategoryNames.has(name))
            .map(([name, items]) => ({
                name,
                items: items.sort((left, right) => (left.name || '').localeCompare(right.name || ''))
            }))
    ].filter(section => filter === 'all' || section.name === filter);

    if (loading) {
        return (
            <div className="space-y-4">
                <div className="flex gap-2 pb-2 overflow-x-auto">
                    {[1, 2, 3, 4].map(n => (
                        <div key={n} className="h-10 w-24 rounded-lg skeleton-shimmer shrink-0" />
                    ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[1, 2, 3, 4, 5, 6].map(n => (
                        <div key={n} className="card p-3 space-y-3">
                            <div className="img skeleton-shimmer" />
                            <div className="h-5 w-3/4 skeleton-shimmer rounded" />
                            <div className="h-4 w-1/2 skeleton-shimmer rounded" />
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="text-center py-12 card border border-[var(--late)] bg-[#FCE4E1] p-6">
                <p className="text-[var(--late)] text-sm font-semibold mb-3">{error}</p>
                <button
                    onClick={fetchMenuItems}
                    className="btn accent"
                >
                    Retry loading menu
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Top Bar with Title and Search */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 style={{ fontFamily: 'var(--serif)', fontSize: '24px' }}>Our dishes</h2>
                    <p className="muted text-sm">Cooked fresh to order. Customize your dish with special notes.</p>
                </div>
                <div className="relative w-full sm:max-w-xs">
                    <input
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search menu..."
                        className="input"
                    />
                    {query && (
                        <button
                            type="button"
                            onClick={() => setQuery('')}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--ink)]"
                            aria-label="Clear menu search"
                        >
                            ✕
                        </button>
                    )}
                </div>
            </div>

            {/* Category Filter Chips */}
            {categoryFilters.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter menu by category">
                    {categoryFilters.map(category => (
                        <button
                            key={category}
                            type="button"
                            onClick={() => setFilter(category)}
                            className={`chip ${filter === category ? 'on' : ''}`}
                            aria-pressed={filter === category}
                        >
                            {category === 'all' ? 'All dishes' : category}
                        </button>
                    ))}
                </div>
            )}

            {/* Menu Items Sections */}
            <div className="space-y-8">
                {orderedSections.map(({ name: sectionName, items }) => (
                    items.length > 0 && (
                        <section key={sectionName} className="space-y-4" aria-label={`${sectionName} dishes`}>
                            <div className="flex items-end justify-between border-b border-[var(--rule)] pb-2">
                                <h3 style={{ fontSize: '18px' }}>{sectionName}</h3>
                                <span className="text-xs text-[var(--muted)]">
                                    {items.length} {items.length === 1 ? 'dish' : 'dishes'}
                                </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {items.map(item => {
                                    const qty = getItemQuantity(item.id);
                                    return (
                                        <article
                                            key={item.id}
                                            className="dish"
                                        >
                                            <div className="img">
                                                {item.image_url ? (
                                                    <img
                                                        src={getMenuImageUrl(item.image_url)}
                                                        alt={item.name}
                                                        loading="lazy"
                                                    />
                                                ) : (
                                                    <div className="text-4xl">🍛</div>
                                                )}
                                            </div>

                                            <h3>
                                                <span>{item.name}</span>
                                                <span>RM {parseFloat(item.price).toFixed(2)}</span>
                                            </h3>

                                            <p>{item.description || 'Cooked to order with fragrant spices.'}</p>

                                            <div className="row">
                                                {qty > 0 ? (
                                                    <span className="tag t2">In cart: {qty}</span>
                                                ) : (
                                                    item.category ? <span className="tag t3">{item.category}</span> : <span></span>
                                                )}

                                                <button
                                                    type="button"
                                                    onClick={() => handleOpenRemarks(item)}
                                                    className="btn outline"
                                                    aria-label={`Add ${item.name} to order`}
                                                >
                                                    + Add
                                                </button>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        </section>
                    )
                ))}
            </div>

            {filteredItems.length === 0 && (
                <div className="card p-10 text-center" role="status">
                    <p className="text-base font-semibold text-[var(--ink)]">
                        {normalizedQuery ? `No dishes match “${query.trim()}”.` : 'No dishes in this category.'}
                    </p>
                    <p className="text-sm muted mt-1">Try another category or search term.</p>
                </div>
            )}

            {/* Customization Remarks Modal */}
            {remarksModalItem && (
                <div className="scrim show flex items-center justify-center p-4" style={{ zIndex: 100 }}>
                    <div
                        ref={dialogRef}
                        tabIndex={-1}
                        className="card p-6 w-full max-w-md shadow-lg bg-white relative"
                        role="dialog"
                        aria-modal="true"
                    >
                        <div className="flex items-start justify-between gap-4 mb-4">
                            <div>
                                <span className="tag tm mb-2">Special request</span>
                                <h3 style={{ fontSize: '20px' }}>{remarksModalItem.name}</h3>
                                <p className="text-sm font-semibold text-[var(--accent)] mt-1">
                                    RM {parseFloat(remarksModalItem.price).toFixed(2)} each
                                </p>
                            </div>
                            <button
                                onClick={() => setRemarksModalItem(null)}
                                className="btn outline sm"
                                style={{ width: '32px', height: '32px', padding: 0 }}
                                aria-label="Cancel"
                            >
                                ✕
                            </button>
                        </div>

                        {/* Quick Selection Chips */}
                        <div className="space-y-2 mt-4">
                            <label className="label">Kitchen notes</label>
                            <div className="flex flex-wrap gap-2">
                                {QUICK_CHIPS.map(chip => (
                                    <button
                                        key={chip}
                                        type="button"
                                        onClick={() => handleChipClick(chip)}
                                        className="tag t3 cursor-pointer hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                                        style={{ height: '28px', padding: '0 10px', cursor: 'pointer' }}
                                    >
                                        {chip}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Notes textarea */}
                        <div className="fld mt-4">
                            <label className="label" htmlFor="modal-dish-remarks">Custom preparation notes</label>
                            <textarea
                                ref={remarksInputRef}
                                id="modal-dish-remarks"
                                value={remarksText}
                                onChange={(e) => setRemarksText(e.target.value)}
                                placeholder="E.g. Extra spicy, separate the sambal, less sweet..."
                            />
                        </div>

                        {/* Quantity selection */}
                        <div className="flex items-center justify-between p-3 rounded-lg border border-[var(--rule)] bg-[var(--ground)] mt-4">
                            <span className="text-sm font-medium">Quantity</span>
                            <div className="stepper">
                                <button
                                    type="button"
                                    onClick={() => setModalQuantity(Math.max(1, modalQuantity - 1))}
                                    aria-label="Decrease item quantity"
                                >
                                    −
                                </button>
                                <b>{modalQuantity}</b>
                                <button
                                    type="button"
                                    onClick={() => setModalQuantity(modalQuantity + 1)}
                                    aria-label="Increase item quantity"
                                >
                                    +
                                </button>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="mt-6 flex items-center gap-3">
                            <button
                                type="button"
                                onClick={() => handleAddWithRemarks(true)}
                                className="btn outline flex-1"
                            >
                                Standard
                            </button>
                            <button
                                type="button"
                                onClick={() => handleAddWithRemarks(false)}
                                className="btn accent flex-1"
                            >
                                Add (RM {(remarksModalItem.price * modalQuantity).toFixed(2)})
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
