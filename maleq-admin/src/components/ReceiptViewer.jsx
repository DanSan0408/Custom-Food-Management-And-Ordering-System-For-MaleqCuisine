import { useEffect, useState } from 'react';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
export default function ReceiptViewer({ orderId }) {
    const [url, setUrl] = useState('');
    const [error, setError] = useState(false);
    useEffect(() => {
        let objectUrl;
        let cancelled = false;
        axios.get(`${API_BASE}/api/payment/orders/${orderId}/receipt`, {
            headers: { Authorization: `Bearer ${localStorage.getItem('accessToken') || localStorage.getItem('token')}` },
            responseType: 'blob'
        }).then(response => {
            if (!cancelled) { objectUrl = URL.createObjectURL(response.data); setUrl(objectUrl); }
        }).catch(() => { if (!cancelled) setError(true); });
        return () => { cancelled = true; if (objectUrl) URL.revokeObjectURL(objectUrl); };
    }, [orderId]);
    if (error) return <span>Receipt unavailable</span>;
    if (!url) return <span>Loading receipt…</span>;
    return <a href={url} target="_blank" rel="noopener noreferrer"><img src={url} alt="Payment receipt; open full size" className="max-h-48 max-w-full rounded-lg object-contain" /></a>;
}
