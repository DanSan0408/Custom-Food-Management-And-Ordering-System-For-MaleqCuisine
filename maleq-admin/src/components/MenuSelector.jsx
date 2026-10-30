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
                        <div key={n} className="h-9 w-24 rounded-full skeleton-shimmer shrink-0" />
                    ))}
                </div>
                <div className="order-catalog-grid grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                    {[1, 2, 3, 4].map(n => (
                        <div key={n} className="rounded-2xl border border-slate-200 bg-white p-3 space-y-3">
                            <div className="aspect-[4/3] rounded-xl skeleton-shimmer" />
                            <div className="h-4 w-3/4 skeleton-shimmer rounded" />
                            <div className="h-3 w-1/2 skeleton-shimmer rounded" />
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="text-center py-12 card border-dashed border-red-200 bg-red-50/50">
                <p className="text-red-700 text-sm font-semibold mb-3">{error}</p>
                <button
                    onClick={fetchMenuItems}
                    className="btn-base btn-primary text-xs py-2 px-4"
                >
                    Retry Loading Menu
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">Find your next favorite</h2>
                    <p className="mt-0.5 text-sm text-slate-500">Browse the menu and make it yours.</p>
                </div>
                <label className="relative block w-full sm:max-w-xs">
                    <span className="sr-only">Search menu</span>
                    <svg aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <circle cx="11" cy="11" r="7" strokeWidth="1.8" />
                        <path strokeLinecap="round" strokeWidth="1.8" d="m16 16 4.5 4.5" />
                    </svg>
                    <input
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search dish name, description or category"
                        className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 shadow-sm outline-none transition-colors placeholder:text-slate-400 hover:border-slate-300 focus-visible:border-orange-600 focus-visible:ring-2 focus-visible:ring-orange-600/20"
                    />
                    {query && (
                        <button
                            type="button"
                            onClick={() => setQuery('')}
                            className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600"
                            aria-label="Clear menu search"
                        >
                            ×
                        </button>
                    )}
                </label>
            </div>

            {/* Category Filter Pills */}
            {categoryFilters.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar" role="group" aria-label="Filter menu by category">
                    {categoryFilters.map(category => (
                        <button
                            key={category}
                            type="button"
                            onClick={() => setFilter(category)}
                            className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 ${
                                filter === category
                                    ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900'
                            }`}
                            aria-pressed={filter === category}
                        >
                            {category === 'all' ? 'All dishes' : category}
                        </button>
                    ))}
                </div>
            )}

            {/* Menu Items Sections */}
            <div className="space-y-7">
                {orderedSections.map(({ name: sectionName, items }) => (
                    items.length > 0 && (
                        <section key={sectionName} className="space-y-3" aria-label={`${sectionName} dishes`}>
                            <div className="flex items-end justify-between border-b border-slate-100 pb-2">
                                <div>
                                    <h3 className="font-display text-xl font-bold text-slate-900">{sectionName}</h3>
                                </div>
                                <span className="text-xs font-bold text-slate-500 tabular-num">
                                    {items.length} {items.length === 1 ? 'dish' : 'dishes'}
                                </span>
                            </div>

                            <div className="order-catalog-grid grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                                {items.map(item => {
                                    const qty = getItemQuantity(item.id);
                                    return (
                                        <div
                                            key={item.id}
                                            className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md motion-reduce:transform-none motion-reduce:transition-none"
                                        >
                                            <div>
                                                <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                                                    {item.image_url ? (
                                                        <img
                                                            src={getMenuImageUrl(item.image_url)}
                                                            alt={item.name}
                                                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.035] motion-reduce:transform-none motion-reduce:transition-none"
                                                            loading="lazy"
                                                        />
                                                    ) : (
                                                        <div className="grid h-full w-full place-items-center bg-orange-50 text-3xl" aria-hidden="true">
                                                            🍛
                                                        </div>
                                                    )}
                                                    {qty > 0 && (
                                                        <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full border border-white/70 bg-white/95 px-2 py-1 text-[11px] font-bold text-slate-900 shadow-sm">
                                                            <span>In order</span>
                                                            <span className="tabular-num">{qty}</span>
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="p-3.5">
                                                    <div className="flex min-w-0 items-start justify-between gap-2">
                                                        <h4 className="line-clamp-2 min-h-10 font-display text-sm font-bold leading-5 text-slate-900 transition-colors group-hover:text-orange-800">
                                                            {item.name}
                                                        </h4>
                                                        <span className="shrink-0 whitespace-nowrap text-sm font-bold text-orange-800 tabular-num">
                                                            RM {parseFloat(item.price).toFixed(2)}
                                                        </span>
                                                    </div>
                                                    {item.description && (
                                                        <p className="mt-1 line-clamp-2 min-h-9 text-xs leading-[1.15rem] text-slate-500">
                                                            {item.description}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="px-3.5 pb-3.5">
                                                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                                                    <span className="text-[11px] text-slate-500">Add a note</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleOpenRemarks(item)}
                                                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-orange-700 px-3 text-xs font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-orange-800 active:scale-[.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700 motion-reduce:transition-none"
                                                        aria-label={`Add ${item.name} to order`}
                                                    >
                                                        <span aria-hidden="true">+</span><span>Add</span>
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    )
                ))}
            </div>

            {filteredItems.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center" role="status">
                    <span className="mb-2 block text-3xl" aria-hidden="true">{normalizedQuery ? '⌕' : '🍽️'}</span>
                    <p className="text-sm font-semibold text-slate-800">{normalizedQuery ? `No dishes match “${query.trim()}”.` : 'No dishes in this category yet.'}</p>
                    <p className="mt-1 text-xs text-slate-500">{normalizedQuery ? 'Try a different dish name, description, or category.' : 'Choose another category to keep browsing.'}</p>
                    {normalizedQuery && (
                        <button type="button" onClick={() => setQuery('')} className="mt-3 rounded-lg px-3 py-2 text-xs font-semibold text-orange-800 transition-colors hover:bg-orange-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700">
                            Clear search
                        </button>
                    )}
                </div>
            )}

            {/* Customization Remarks Modal */}
            {remarksModalItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm animate-fade-in-up motion-reduce:animate-none">
                    <div ref={dialogRef} tabIndex={-1} className="w-full max-w-md rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-slate-200" role="dialog" aria-modal="true" aria-labelledby="dish-customization-heading">
                        <div className="flex items-start justify-between gap-4 mb-4">
                            <div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#de4f02] px-2 py-0.5 rounded-full bg-orange-50 border border-orange-200">
                                    Special Request
                                </span>
                                <h3 id="dish-customization-heading" className="font-display text-2xl font-black text-slate-900 mt-1.5">
                                    {remarksModalItem.name}
                                </h3>
                                <p className="text-sm font-black text-[#de4f02] tabular-num mt-0.5">
                                    RM {parseFloat(remarksModalItem.price).toFixed(2)} each
                                </p>
                            </div>
                            <button
                                onClick={() => setRemarksModalItem(null)}
                                className="h-8 w-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700 motion-reduce:transition-none"
                                aria-label="Cancel"
                            >
                                ✕
                            </button>
                        </div>

                        {/* Quick Selection Chips */}
                        <div className="space-y-2 mt-4">
                            <label className="label">Quick Kitchen Preferences</label>
                            <div className="flex flex-wrap gap-1.5">
                                {QUICK_CHIPS.map(chip => (
                                    <button
                                        key={chip}
                                        type="button"
                                        onClick={() => handleChipClick(chip)}
                                        className="text-xs font-bold px-3 py-1.5 rounded-full bg-slate-100 hover:bg-orange-100 text-slate-700 hover:text-[#de4f02] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700 motion-reduce:transition-none"
                                    >
                                        {chip}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Notes textarea */}
                        <div className="mt-4">
                            <label className="label" htmlFor="modal-dish-remarks">Custom Preparation Notes</label>
                            <textarea
                                ref={remarksInputRef}
                                id="modal-dish-remarks"
                                value={remarksText}
                                onChange={(e) => setRemarksText(e.target.value)}
                                className="input h-24 resize-none text-xs"
                                placeholder="E.g. Extra spicy, separate the sambal, less sweet..."
                            />
                        </div>

                        {/* Quantity selection */}
                        <div className="mt-6 flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200">
                            <span className="text-xs font-bold text-slate-700">Quantity</span>
                            <div className="flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={() => setModalQuantity(Math.max(1, modalQuantity - 1))}
                                    className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-700 font-bold hover:bg-slate-100 flex items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700 motion-reduce:transition-none"
                                    aria-label="Decrease item quantity"
                                >
                                    −
                                </button>
                                <span className="text-sm font-black text-slate-900 tabular-num w-6 text-center">
                                    {modalQuantity}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setModalQuantity(modalQuantity + 1)}
                                    className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-700 font-bold hover:bg-slate-100 flex items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700 motion-reduce:transition-none"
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
                                className="btn-base btn-secondary flex-1 py-3 text-xs"
                            >
                                Standard / Skip
                            </button>
                            <button
                                type="button"
                                onClick={() => handleAddWithRemarks(false)}
                                className="btn-base btn-primary flex-1 py-3 text-xs font-bold"
                            >
                                Add to Order (RM {(remarksModalItem.price * modalQuantity).toFixed(2)})
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
