import { createContext, useContext, useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import logoMain from '../assets/logoMain.jpg';

const PageTransitionContext = createContext(null);

const ENTER_MS = 700;
const EXIT_MS = 750;

export function PageTransitionProvider({ children }) {
    const navigate = useNavigate();
    const location = useLocation();
    const [phase, setPhase] = useState('idle'); // 'idle' | 'entering' | 'exiting'
    const busyRef = useRef(false);
    const timersRef = useRef([]);

    const clearTimers = useCallback(() => {
        timersRef.current.forEach((id) => window.clearTimeout(id));
        timersRef.current = [];
    }, []);

    useEffect(() => {
        return () => clearTimers();
    }, [clearTimers]);

    const navigateWithMelt = useCallback((to) => {
        if (!to) return;

        const targetUrl = typeof to === 'string' ? to : (to.pathname || '');
        const [rawPath, hash] = targetUrl.split('#');
        const targetPath = rawPath || location.pathname;

        // Same path: smooth scroll without curtain
        if (targetPath === location.pathname) {
            if (hash) {
                const el = document.getElementById(hash);
                if (el) {
                    el.scrollIntoView({ behavior: 'smooth' });
                    return;
                }
            }
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        // Respect reduced motion preference
        if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            navigate(to);
            window.scrollTo({ top: 0, behavior: 'instant' });
            return;
        }

        if (busyRef.current) return;
        busyRef.current = true;
        clearTimers();

        setPhase('entering');

        const enterTimer = window.setTimeout(() => {
            navigate(to);
            window.scrollTo({ top: 0, behavior: 'instant' });
            setPhase('exiting');

            const exitTimer = window.setTimeout(() => {
                setPhase('idle');
                busyRef.current = false;
            }, EXIT_MS);
            timersRef.current.push(exitTimer);
        }, ENTER_MS);

        timersRef.current.push(enterTimer);
    }, [navigate, location.pathname, clearTimers]);

    const isTransitioning = phase !== 'idle';

    return (
        <PageTransitionContext.Provider value={{ navigateWithMelt, isTransitioning }}>
            {children}

            <div
                id="cheese-page-curtain"
                aria-hidden="true"
                className={`cheese-curtain${phase === 'entering' ? ' entering' : ''}${phase === 'exiting' ? ' exiting' : ''}`}
            >
                {/* Top organic drip wave */}
                <svg
                    className="cheese-drip-top"
                    viewBox="0 0 1440 220"
                    preserveAspectRatio="none"
                >
                    <path
                        fill="#E8A317"
                        d="M0,220 L0,120 C70,40 120,180 200,115 C280,50 320,195 410,125 C500,55 560,185 650,105 C740,25 810,190 910,120 C1010,50 1070,180 1160,110 C1250,40 1330,175 1440,95 L1440,220 Z"
                    />
                </svg>

                {/* Main rich cheddar-gold band */}
                <div className="cheese-band">
                    {/* Subtle trailing burnt-sambal accent sheen */}
                    <div className="cheese-sambal-trail" />

                    {/* Centered circular logo emblem inside rotating swirl ring */}
                    <div className="cheese-emblem-wrap">
                        <svg className="cheese-swirl-ring" viewBox="0 0 200 200">
                            <defs>
                                <linearGradient id="cheeseSwirlGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                    <stop offset="0%" stopColor="#FFF6D6" />
                                    <stop offset="50%" stopColor="#D93B18" />
                                    <stop offset="100%" stopColor="#F5B82E" />
                                </linearGradient>
                            </defs>
                            <circle
                                cx="100"
                                cy="100"
                                r="88"
                                fill="none"
                                stroke="url(#cheeseSwirlGrad)"
                                strokeWidth="6"
                                strokeDasharray="110 38 60 32"
                                strokeLinecap="round"
                            />
                            <circle
                                cx="100"
                                cy="100"
                                r="78"
                                fill="none"
                                stroke="rgba(255,255,255,0.45)"
                                strokeWidth="2"
                                strokeDasharray="24 18"
                            />
                        </svg>
                        <div className="cheese-emblem">
                            <img src={logoMain} alt="" />
                        </div>
                    </div>
                </div>

                {/* Bottom organic melted-cheese & sambal drip tendrils */}
                <svg
                    className="cheese-drip-bottom"
                    viewBox="0 0 1440 220"
                    preserveAspectRatio="none"
                >
                    <path
                        fill="#D93B18"
                        opacity="0.88"
                        d="M0,0 L1440,0 L1440,90 C1370,150 1310,60 1240,145 C1170,220 1120,75 1030,130 C940,185 880,90 790,175 C700,225 650,80 560,145 C470,210 410,95 320,165 C230,220 150,70 70,140 C35,170 15,120 0,95 Z"
                    />
                    <path
                        fill="#C47D08"
                        d="M0,0 L1440,0 L1440,70 C1355,140 1295,45 1215,130 C1145,205 1085,55 995,115 C905,175 855,70 765,155 C685,215 620,65 530,125 C440,185 380,80 290,145 C205,205 135,55 55,120 C25,145 10,105 0,78 Z"
                    />
                </svg>
            </div>
        </PageTransitionContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePageTransition() {
    const ctx = useContext(PageTransitionContext);
    const navigate = useNavigate();

    if (!ctx) {
        return {
            navigateWithMelt: (to) => navigate(to),
            isTransitioning: false
        };
    }

    return ctx;
}
