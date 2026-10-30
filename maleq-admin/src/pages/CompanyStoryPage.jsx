import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import Header from '../components/Header';
import MalaysianCoastArt from '../components/MalaysianCoastArt';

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
      // Ensure it's an array for safe iteration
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

  useEffect(() => {
    if (loading || loadError || !story?.length || typeof window === 'undefined') return undefined;

    const chapterRoot = document.getElementById('story-chapters');
    const chapters = chapterRoot?.querySelectorAll('.story-chapter');
    if (!chapters?.length) return undefined;

    const revealAll = () => chapters.forEach((chapter) => chapter.classList.add('is-visible'));
    const motionPreference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const Observer = window.IntersectionObserver;
    if (typeof Observer !== 'function' || motionPreference?.matches) {
      revealAll();
      return undefined;
    }

    const observer = new Observer((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

    chapters.forEach((chapter) => observer.observe(chapter));

    const handleMotionPreferenceChange = (event) => {
      if (event.matches) {
        revealAll();
        observer.disconnect();
      }
    };
    if (motionPreference?.addEventListener) {
      motionPreference.addEventListener('change', handleMotionPreferenceChange);
    } else {
      motionPreference?.addListener?.(handleMotionPreferenceChange);
    }

    return () => {
      observer.disconnect();
      if (motionPreference?.removeEventListener) {
        motionPreference.removeEventListener('change', handleMotionPreferenceChange);
      } else {
        motionPreference?.removeListener?.(handleMotionPreferenceChange);
      }
    };
  }, [loading, loadError, story]);

  return (
    <div className="story-page min-h-screen text-slate-900">
      <div className="flex min-h-screen w-full flex-col">
        <Header pageTitle="Our story" />
        <main className="w-full flex-1">
          <section className="story-page-hero" aria-labelledby="story-page-title">
            <MalaysianCoastArt className="story-page-coast-art" />
            <div className="story-page-hero-shade" aria-hidden="true" />
            <div className="story-page-hero-copy">
              <p className="story-page-kicker">Cerita dapur Maleq · Our story</p>
              <h1 id="story-page-title">Kampung roots.<br /><em>Coastal stories.</em></h1>
              <p>A look at the places, people, and dishes behind Maleq Cuisine.</p>
              {!loading && !loadError && story?.length > 0 && <a href="#story-chapters" className="story-page-jump">Read the story <span aria-hidden="true">↓</span></a>}
            </div>
            <div className="story-page-batik-seal" aria-hidden="true"><span>Rasa</span><b>Malaysia</b></div>
          </section>

          {loading ? (
            <section className="story-loading" aria-label="Loading story">
              <div className="story-loading-image skeleton-shimmer" />
              <div className="story-loading-copy"><span /><span /><span /></div>
            </section>
          ) : loadError ? (
            <div className="story-empty-wrap" role="alert">
              <div className="story-empty-card">
                <span className="story-empty-mark" aria-hidden="true">✳</span>
                <p className="story-page-kicker">Cerita dapur Maleq</p>
                <h2>Our story could not load.</h2>
                <p>There was a problem getting the story just now. Please try again.</p>
                <button type="button" onClick={loadStory} className="btn-base btn-primary">Try again</button>
              </div>
            </div>
          ) : story && story.length > 0 ? (
            <div id="story-chapters" className="story-chapters">
            {story.map((s, idx) => {
              const layout = s.layout || 'background';
              const alignment = ['left', 'right', 'center'].includes(s.text_alignment) ? s.text_alignment : 'center';
              const image = getImageUrl(s.image_url);
              return (
                <section key={s.id || `${s.title}-${idx}`} className={`story-chapter story-chapter-${layout}`}>
                  {image && layout !== 'quote' && <div className="story-chapter-image" style={{ backgroundImage: `url(${image})`, backgroundPosition: s.image_position || 'center' }} role="img" aria-label={s.title || 'Our story'} />}
                  {layout === 'background' && <div className={`story-chapter-overlay ${s.overlay === 'soft' ? 'soft' : ''}`} />}
                  <div className="story-chapter-copy" style={{ textAlign: alignment }}>
                    <p className="story-chapter-eyebrow">{s.eyebrow || `Chapter ${String(idx + 1).padStart(2, '0')}`}</p>
                    <h2>{s.title || 'A story from our kitchen'}</h2><div className="story-chapter-rule" style={{ marginLeft: alignment === 'right' ? 'auto' : alignment === 'center' ? 'auto' : 0, marginRight: alignment === 'left' ? 'auto' : alignment === 'center' ? 'auto' : 0 }} />
                    <div className="story-chapter-description">{s.description?.split('\n').filter(Boolean).map((paragraph, i) => <p key={i}>{paragraph}</p>)}</div>
                  </div>
                </section>
              );
            })}
              <div className="story-page-endcap">
                <span aria-hidden="true">✳</span>
                <p>Terima kasih for spending a little time with our story.</p>
                <Link to="/customer/order">Browse Malaysian dishes <span aria-hidden="true">↗</span></Link>
              </div>
            </div>
          ) : (
            <div className="story-empty-wrap">
              <div className="story-empty-card">
                <span className="story-empty-mark" aria-hidden="true">✳</span>
                <p className="story-page-kicker">Cerita dapur Maleq</p>
                <h2>Our story is taking shape.</h2>
                <p>There are no story chapters to show yet. Come back when we have more to share.</p>
                <Link to="/customer/order">Browse Malaysian dishes <span aria-hidden="true">↗</span></Link>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
