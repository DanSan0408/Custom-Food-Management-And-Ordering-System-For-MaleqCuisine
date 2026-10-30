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
        <div className="space-y-6 animate-fade-in-up">
            
            {/* Top Stats Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-2xl border border-slate-200">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Tables</p>
                    <p className="text-2xl font-black text-slate-900 mt-1 tabular-num">{stats.total}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">Campus Dining Hall</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-amber-200 bg-amber-50/30">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Occupied</p>
                    <p className="text-2xl font-black text-amber-800 mt-1 tabular-num">{stats.occupied}</p>
                    <p className="text-[11px] text-amber-600 mt-0.5">{Math.round((stats.occupied / stats.total) * 100)}% Capacity In Use</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-emerald-200 bg-emerald-50/30">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Available</p>
                    <p className="text-2xl font-black text-emerald-800 mt-1 tabular-num">{stats.available}</p>
                    <p className="text-[11px] text-emerald-600 mt-0.5">Ready to Seat</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-indigo-200 bg-indigo-50/30">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">Reserved / Clean</p>
                    <p className="text-2xl font-black text-indigo-800 mt-1 tabular-num">{stats.reserved + stats.cleaning}</p>
                    <p className="text-[11px] text-indigo-600 mt-0.5">Upcoming Bookings</p>
                </div>
            </div>

            {/* Zone Filter Tabs */}
            <div className="flex items-center justify-between flex-wrap gap-4 pb-2 border-b border-slate-200">
                <div className="flex items-center gap-2">
                    {zones.map(zone => (
                        <button
                            key={zone}
                            onClick={() => setActiveZone(zone)}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                activeZone === zone
                                    ? 'bg-[#de4f02] text-white shadow-sm'
                                    : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                            }`}
                        >
                            {zone}
                        </button>
                    ))}
                </div>

                <div className="flex items-center gap-3 text-xs font-medium text-slate-500">
                    <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Available
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Occupied
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" /> Reserved
                    </span>
                </div>
            </div>

            {/* Tables Floor Plan Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {filteredTables.map(table => {
                    const isOccupied = table.status === 'occupied';
                    const isAvailable = table.status === 'available';
                    const isReserved = table.status === 'reserved';

                    return (
                        <div
                            key={table.id}
                            className={`p-4 rounded-2xl border transition-all flex flex-col justify-between space-y-3 bg-white shadow-xs ${
                                isOccupied ? 'border-amber-300 ring-2 ring-amber-100' :
                                isAvailable ? 'border-slate-200 hover:border-emerald-400 hover:shadow-md' :
                                isReserved ? 'border-indigo-200 bg-indigo-50/20' :
                                'border-slate-200 bg-slate-50'
                            }`}
                        >
                            <div className="flex items-start justify-between">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h4 className="font-display font-black text-xl text-slate-900">
                                            {table.id}
                                        </h4>
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                                            {table.capacity} Pax
                                        </span>
                                    </div>
                                    <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                                        {table.zone}
                                    </p>
                                </div>

                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                                    isOccupied ? 'bg-amber-100 text-amber-800' :
                                    isAvailable ? 'bg-emerald-100 text-emerald-800' :
                                    isReserved ? 'bg-indigo-100 text-indigo-800' :
                                    'bg-slate-200 text-slate-700'
                                }`}>
                                    {table.status}
                                </span>
                            </div>

                            {/* Status context */}
                            <div className="py-2 px-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                                {isOccupied ? (
                                    <div className="space-y-1">
                                        <div className="flex justify-between font-bold text-slate-800">
                                            <span>{table.ticket}</span>
                                            <span className="text-emerald-700">{table.total}</span>
                                        </div>
                                        <div className="flex justify-between text-slate-500 text-[11px]">
                                            <span>{table.pax} Guests</span>
                                            <span>{table.time}</span>
                                        </div>
                                    </div>
                                ) : isReserved ? (
                                    <div className="text-slate-600 text-[11px]">
                                        <p className="font-bold">Booking at {table.time}</p>
                                        <p className="text-slate-400">{table.pax} Guests • Confirmed</p>
                                    </div>
                                ) : (
                                    <p className="text-emerald-700 font-bold text-[11px]">
                                        Ready for guest walk-in
                                    </p>
                                )}
                            </div>

                            {/* Actions */}
                            <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
                                {isAvailable ? (
                                    <button
                                        onClick={() => onSelectTable && onSelectTable(table.id)}
                                        className="w-full py-2 rounded-xl bg-[#de4f02] hover:bg-[#c74300] text-white text-xs font-bold transition-colors shadow-2xs"
                                    >
                                        + Open in POS
                                    </button>
                                ) : isOccupied ? (
                                    <div className="w-full flex items-center gap-2">
                                        <button
                                            onClick={() => onSelectTable && onSelectTable(table.id)}
                                            className="flex-1 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors"
                                        >
                                            View Bill
                                        </button>
                                        <button
                                            onClick={() => toggleStatus(table.id, 'available')}
                                            className="py-1.5 px-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold transition-colors"
                                            title="Mark as Cleared & Available"
                                        >
                                            Clear
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        onClick={() => toggleStatus(table.id, 'available')}
                                        className="w-full py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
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
