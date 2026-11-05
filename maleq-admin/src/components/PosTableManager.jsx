import { useState } from 'react';

const INITIAL_TABLES = [
    { id: 'T-01', zone: 'Indoor Main', capacity: 2, status: 'occupied', pax: 2, ticket: '#ORD-1842', time: '18 mins ago', total: 'RM 28.40' },
    { id: 'T-02', zone: 'Indoor Main', capacity: 4, status: 'available', pax: 0, ticket: null, time: null, total: null },
    { id: 'T-03', zone: 'Indoor Main', capacity: 4, status: 'occupied', pax: 3, ticket: '#ORD-1839', time: '42 mins ago', total: 'RM 45.90' },
    { id: 'T-04', zone: 'Indoor Main', capacity: 6, status: 'reserved', pax: 4, ticket: 'RSV-004', time: '1:00 PM', total: null },
    { id: 'T-05', zone: 'Indoor Main', capacity: 2, status: 'available', pax: 0, ticket: null, time: null, total: null },
    { id: 'T-06', zone: 'Indoor Main', capacity: 2, status: 'cleaning', pax: 0, ticket: null, time: 'Just left', total: null },
    
    { id: 'T-07', zone: 'VIP Dining Room', capacity: 8, status: 'occupied', pax: 7, ticket: '#ORD-1830', time: '55 mins ago', total: 'RM 142.00' },
    { id: 'T-08', zone: 'VIP Dining Room', capacity: 8, status: 'available', pax: 0, ticket: null, time: null, total: null },

    { id: 'T-09', zone: 'Outdoor Patio', capacity: 4, status: 'occupied', pax: 2, ticket: '#ORD-1845', time: '10 mins ago', total: 'RM 24.50' },
    { id: 'T-10', zone: 'Outdoor Patio', capacity: 4, status: 'available', pax: 0, ticket: null, time: null, total: null },
    { id: 'T-11', zone: 'Outdoor Patio', capacity: 2, status: 'available', pax: 0, ticket: null, time: null, total: null },
    { id: 'T-12', zone: 'Outdoor Patio', capacity: 6, status: 'available', pax: 0, ticket: null, time: null, total: null }
];

export default function PosTableManager({ onSelectTable }) {
    const [tables, setTables] = useState(INITIAL_TABLES);
    const [activeZone, setActiveZone] = useState('All');

    const zones = ['All', 'Indoor Main', 'VIP Dining Room', 'Outdoor Patio'];

    const filteredTables = activeZone === 'All' 
        ? tables 
        : tables.filter(t => t.zone === activeZone);

    const stats = {
        total: tables.length,
        occupied: tables.filter(t => t.status === 'occupied').length,
        available: tables.filter(t => t.status === 'available').length,
        reserved: tables.filter(t => t.status === 'reserved').length,
        cleaning: tables.filter(t => t.status === 'cleaning').length
    };

    const toggleStatus = (id, newStatus) => {
        setTables(prev => prev.map(t => {
            if (t.id === id) {
                return {
                    ...t,
                    status: newStatus,
                    ticket: newStatus === 'occupied' ? `#ORD-${Math.floor(1000 + Math.random() * 9000)}` : null,
                    time: newStatus === 'occupied' ? 'Just seated' : null
                };
            }
            return t;
        }));
    };

    return (
        <div className="space-y-6">
            
            {/* Top Stats Strip matching .kpis / .card.kpi */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="card kpi">
                    <small>Total tables</small>
                    <b>{stats.total}</b>
                    <span className="muted text-xs">Dining floor</span>
                </div>
                <div className="card kpi">
                    <small>Occupied</small>
                    <b>{stats.occupied}</b>
                    <span className="text-xs text-[var(--accent)] font-medium">
                        {Math.round((stats.occupied / stats.total) * 100)}% active
                    </span>
                </div>
                <div className="card kpi">
                    <small>Available</small>
                    <b>{stats.available}</b>
                    <span className="up text-xs font-medium">Ready to seat</span>
                </div>
                <div className="card kpi">
                    <small>Reserved / Cleaning</small>
                    <b>{stats.reserved + stats.cleaning}</b>
                    <span className="muted text-xs">Upcoming or turn</span>
                </div>
            </div>

            {/* Zone Filter Chips */}
            <div className="flex items-center justify-between flex-wrap gap-4 pb-2 border-b border-[var(--rule)]">
                <div className="flex items-center gap-2">
                    {zones.map(zone => (
                        <button
                            key={zone}
                            type="button"
                            onClick={() => setActiveZone(zone)}
                            className={`chip ${activeZone === zone ? 'on' : ''}`}
                        >
                            {zone}
                        </button>
                    ))}
                </div>

                <div className="flex items-center gap-3 text-xs text-[var(--muted)]">
                    <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[var(--ready)]" /> Available
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#7A5300]" /> Occupied
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#2F5D9E]" /> Reserved
                    </span>
                </div>
            </div>

            {/* Tables Floor Plan Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {filteredTables.map(table => {
                    const isOccupied = table.status === 'occupied';
                    const isAvailable = table.status === 'available';
                    const isReserved = table.status === 'reserved';

                    const tagClass = isAvailable ? 't2' : (isOccupied ? 't1' : (isReserved ? 't0' : 't3'));

                    return (
                        <div
                            key={table.id}
                            className={`card p-4 flex flex-col justify-between space-y-3 transition-colors ${
                                isOccupied ? 'border-[#C24100]/40' : (isAvailable ? 'hover:border-[var(--accent)]' : '')
                            }`}
                        >
                            <div className="flex items-start justify-between">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h4 className="font-semibold text-lg text-[var(--ink)]">
                                            {table.id}
                                        </h4>
                                        <span className="text-xs text-[var(--muted)]">
                                            {table.capacity} Pax
                                        </span>
                                    </div>
                                    <p className="text-xs text-[var(--muted)] mt-0.5">
                                        {table.zone}
                                    </p>
                                </div>

                                <span className={`tag ${tagClass} capitalize`}>
                                    {table.status}
                                </span>
                            </div>

                            {/* Status context */}
                            <div className="py-2 px-3 rounded-lg bg-[var(--ground)] text-xs border border-[var(--rule)]">
                                {isOccupied ? (
                                    <div className="space-y-1">
                                        <div className="flex justify-between font-medium text-[var(--ink)]">
                                            <span>{table.ticket}</span>
                                            <span className="text-[var(--accent)]">{table.total}</span>
                                        </div>
                                        <div className="flex justify-between text-[var(--muted)] text-[11px]">
                                            <span>{table.pax} Guests</span>
                                            <span>{table.time}</span>
                                        </div>
                                    </div>
                                ) : isReserved ? (
                                    <div className="text-[var(--muted)] text-[11px]">
                                        <p className="font-medium text-[var(--ink)]">Booking at {table.time}</p>
                                        <p>{table.pax} Guests · Confirmed</p>
                                    </div>
                                ) : (
                                    <p className="text-[var(--ready)] font-medium text-[11px]">
                                        Ready for guest walk-in
                                    </p>
                                )}
                            </div>

                            {/* Actions */}
                            <div className="flex items-center gap-2 pt-1 border-t border-[var(--rule)]">
                                {isAvailable ? (
                                    <button
                                        type="button"
                                        onClick={() => onSelectTable && onSelectTable(table.id)}
                                        className="btn accent w-full text-xs"
                                        style={{ height: '36px' }}
                                    >
                                        Open in POS
                                    </button>
                                ) : isOccupied ? (
                                    <div className="w-full flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => onSelectTable && onSelectTable(table.id)}
                                            className="btn outline flex-1 text-xs"
                                            style={{ height: '36px' }}
                                        >
                                            View Bill
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => toggleStatus(table.id, 'available')}
                                            className="btn outline text-xs"
                                            style={{ height: '36px' }}
                                            title="Mark as Cleared & Available"
                                        >
                                            Clear
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => toggleStatus(table.id, 'available')}
                                        className="btn outline w-full text-xs"
                                        style={{ height: '36px' }}
                                    >
                                        Set Available
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
