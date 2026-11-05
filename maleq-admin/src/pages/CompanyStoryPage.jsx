import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import Header from '../components/Header';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  if (path.startsWith('/uploads/')) return `${API_BASE}${path}`;
  return path;
};

export default function CompanyStoryPage() {
  const [story, setStory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const loadStory = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await axios.get(`${API_BASE}/api/dashboard/config`);
      setStory(Array.isArray(res.data.fullStory) ? res.data.fullStory : [res.data.fullStory].filter(Boolean));
    } catch (err) {
      setLoadError(true);
      console.error('Failed to load the story:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStory();
  }, [loadStory]);

  return (
    <div className="min-h-screen bg-[var(--ground)] text-[var(--text)] flex flex-col">
      <Header />

      <main className="w-full flex-1">
        {/* Hero */}
        <section className="hero">
          <div>
            <span className="tag tm mb-2" style={{ background: 'rgba(251, 235, 221, 0.2)', color: '#FF9633' }}>
              Our story · Cerita dapur
            </span>
            <h1>A table for everyone.</h1>
            <p>
              From village kitchens to campus halls, Maleq Cuisine brings the warmth of authentic Malaysian dishes and shared meals to everyday tables.
            </p>
            <div className="flex gap-3">
              <a href="#story-chapters" className="btn accent lg">
                Read chapters ↓
              </a>
              <Link to="/customer/order" className="btn ghost-w lg">
                Browse menu
              </Link>
            </div>
          </div>
          <div className="card p-8 bg-[var(--card)] text-[var(--text)] rounded-xl border border-[var(--rule)]">
            <h2 className="quote mb-4">
              "Generous portions, fair prices, and food prepared with patience and heritage recipes."
            </h2>
            <p className="muted text-sm">Maleq Cuisine philosophy: simple, honest, delicious.</p>
          </div>
        </section>

        {loading ? (
          <div className="max-w-4xl mx-auto py-16 px-4 text-center">
            <div className="h-8 w-8 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="muted text-sm">Loading story chapters...</p>
          </div>
        ) : loadError ? (
          <div className="max-w-md mx-auto py-16 px-4 text-center">
            <div className="card p-8">
              <h2 style={{ fontSize: '20px' }}>Could not load story</h2>
              <p className="muted text-sm my-3">There was a problem fetching the story chapters.</p>
              <button type="button" onClick={loadStory} className="btn accent">
                Try again
              </button>
            </div>
          </div>
        ) : story && story.length > 0 ? (
          <div id="story-chapters" className="max-w-5xl mx-auto py-16 px-4 space-y-12">
            {story.map((s, idx) => {
              const image = getImageUrl(s.image_url);
              return (
                <section
                  key={s.id || idx}
                  className="card p-8 sm:p-12 grid grid-cols-1 md:grid-cols-2 gap-8 items-center"
                >
                  <div className={idx % 2 === 1 ? 'md:order-2' : ''}>
                    <span className="tag tm mb-2">Chapter 0{idx + 1}</span>
                    <h2 style={{ fontSize: '28px', margin: '8px 0 16px' }}>{s.title}</h2>
                    <div className="muted text-sm leading-relaxed whitespace-pre-line space-y-3">
                      {s.description?.split('\n').filter(Boolean).map((p, i) => (
                        <p key={i}>{p}</p>
                      ))}
                    </div>
                  </div>

                  <div className={idx % 2 === 1 ? 'md:order-1' : ''}>
                    {image ? (
                      <div className="img aspect-[4/3] rounded-lg shadow-sm overflow-hidden">
                        <img src={image} alt={s.title} loading="lazy" />
                      </div>
                    ) : (
                      <div className="img aspect-[4/3] rounded-lg bg-[var(--ground)] text-5xl">
                        🍲
                      </div>
                    )}
                  </div>
                </section>
              );
            })}

            <div className="card p-8 text-center bg-white space-y-3">
              <h3 style={{ fontSize: '20px' }}>Join us at the table</h3>
              <p className="muted text-sm max-w-md mx-auto">
                Ready for a fresh, warm Malaysian meal? Explore our dishes cooked to order today.
              </p>
              <div className="pt-2">
                <Link to="/customer/order" className="btn accent lg">
                  Order online now →
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="max-w-md mx-auto py-16 px-4 text-center">
            <div className="card p-8">
              <h2 style={{ fontSize: '20px' }}>Our story is taking shape</h2>
              <p className="muted text-sm my-3">New chapters will be posted here soon.</p>
              <Link to="/customer/order" className="btn accent">
                Browse our menu
              </Link>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer>
        <div className="logo" style={{ color: '#fff' }}>
          Maleq Cuisine
        </div>
        <div>
          <Link to="/customer/order">Menu</Link>
          <Link to="/customer/story">Our story</Link>
          <Link to="/track-order">Track order</Link>
          <Link to="/login">Sign in</Link>
        </div>
      </footer>
    </div>
  );
}
