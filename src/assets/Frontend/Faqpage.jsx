import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useSearchParams } from 'react-router-dom';

/* ---------- small inline icons ---------- */

const IconChevron = ({ color, open, size = 14 }) => (
    <svg
        width={size} height={size} viewBox="0 0 14 14" fill="none"
        style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.3s cubic-bezier(0.4,0,0.2,1)' }}
    >
        <path d="M3 5.5L7 9.5L11 5.5" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const IconPlus = ({ color, open }) => (
    <svg
        width="12" height="12" viewBox="0 0 12 12" fill="none"
        style={{ transform: open ? 'rotate(45deg)' : 'rotate(0deg)', transition: 'transform 0.3s cubic-bezier(0.4,0,0.2,1)' }}
    >
        <path d="M6 1.5V10.5M1.5 6H10.5" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
);

const IconSlot = ({ color }) => (
    <svg width="46" height="46" viewBox="0 0 46 46" fill="none">
        <rect x="7" y="10" width="32" height="26" rx="1" stroke={color} strokeWidth="1.4" />
        <line x1="12" y1="17" x2="34" y2="17" stroke={color} strokeWidth="1.2" strokeDasharray="1 3" />
        <line x1="12" y1="23" x2="30" y2="23" stroke={color} strokeWidth="1.2" strokeDasharray="1 3" />
        <line x1="12" y1="29" x2="26" y2="29" stroke={color} strokeWidth="1.2" strokeDasharray="1 3" />
    </svg>
);

const IconMisfile = ({ color }) => (
    <svg width="46" height="46" viewBox="0 0 46 46" fill="none">
        <rect x="6" y="12" width="24" height="26" rx="1" stroke={color} strokeWidth="1.4" transform="rotate(-8 6 12)" />
        <rect x="16" y="10" width="24" height="26" rx="1" stroke={color} strokeWidth="1.4" transform="rotate(6 16 10)" />
        <line x1="23" y1="34" x2="23" y2="34.01" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </svg>
);

/* ---------- design tokens ---------- */

const c = {
    bg: '#EDEAE1',
    surface: '#FFFFFF',
    surfaceAlt: '#F7F4EC',
    ink: '#201C16',
    inkSecondary: '#756B5C',
    border: '#DEDACD',
    borderStrong: '#C9C3AF',
    accent: '#3F6B54',
    accentSoft: 'rgba(63,107,84,0.10)',
    brass: '#B8874A',
    brassSoft: 'rgba(184,135,74,0.14)',
    shadow: '0 18px 40px -18px rgba(32,28,22,0.18)',
    notch: '#EDEAE1'
};

const fontDisplay = "'Fraunces', 'Iowan Old Style', Georgia, serif";
const fontBody = "'IBM Plex Sans', -apple-system, 'Segoe UI', sans-serif";
const fontMono = "'IBM Plex Mono', 'SF Mono', monospace";

// প্রতিটা category সারির মাঝে কত ms বিরতি
const CARD_STEP_MS = 90;

const pad2 = (n) => String(n).padStart(2, '0');

/* ---------- screen size ---------- */

const getScreen = () => {
    if (typeof window === 'undefined') return 'desktop';
    const w = window.innerWidth;
    if (w < 576) return 'mobile';
    if (w < 992) return 'tablet';
    return 'desktop';
};

const useScreen = () => {
    const [screen, setScreen] = useState(getScreen);

    useEffect(() => {
        const onResize = () => setScreen(getScreen());
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    return screen;
};

/* ---------- styles ---------- */

const buildStyles = (screen) => {
    const isMobile = screen === 'mobile';
    const isTablet = screen === 'tablet';

    // category সারির মাপ — ভেতরের প্রশ্নের বাম ফাঁক এগুলো থেকেই হিসাব হয়
    const qPadX = isMobile ? 16 : isTablet ? 24 : 30;
    const numWidth = 44;
    const qGap = isMobile ? 12 : isTablet ? 16 : 20;
    const bodyLeft = isMobile ? qPadX : qPadX + numWidth + qGap;

    // ভেতরের প্রশ্নের নম্বরের জায়গা
    const innerNumWidth = isMobile ? 26 : 32;
    const innerGap = isMobile ? 10 : 14;

    // grid-template-rows দিয়ে খোলা/বন্ধ — উচ্চতা লেখা অনুযায়ী নিজে বাড়ে
    const collapse = {
        display: 'grid',
        gridTemplateRows: '0fr',
        transition: 'grid-template-rows 0.4s cubic-bezier(0.4,0,0.2,1), opacity 0.3s ease',
        opacity: 0
    };
    const expand = { gridTemplateRows: '1fr', opacity: 1 };

    return {
        container: {
            backgroundColor: c.bg,
            backgroundImage: `radial-gradient(${c.borderStrong} 1px, transparent 1px)`,
            backgroundSize: '22px 22px',
            minHeight: '100vh',
            padding: isMobile ? '36px 12px 60px' : isTablet ? '56px 16px 80px' : '72px 20px 100px',
            fontFamily: fontBody,
            position: 'relative'
        },
        contentWrapper: {
            maxWidth: '1100px',
            margin: '0 auto',
            width: '100%',
            position: 'relative',
            zIndex: 1,
            padding: isMobile ? 0 : isTablet ? '0 8px' : '0 20px'
        },
        headerSection: {
            marginBottom: isMobile ? '28px' : '46px'
        },
        title: {
            fontFamily: fontDisplay,
            color: '#5e2e10',
            fontSize: isMobile ? '1.9rem' : isTablet ? '2.4rem' : '2.9rem',
            fontWeight: 600,
            marginBottom: isMobile ? '10px' : '14px',
            letterSpacing: '-0.02em',
            lineHeight: 1.12
        },
        subtitle: {
            color: c.inkSecondary,
            fontSize: isMobile ? '0.92rem' : '1.02rem',
            margin: 0,
            maxWidth: '550px',
            lineHeight: '1.65'
        },

        /* ----- category list (FAQ সারির মতো) ----- */
        list: {
            display: 'flex',
            flexDirection: 'column',
            gap: isMobile ? '10px' : '12px',
            width: '100%'
        },
        catItem: {
            backgroundColor: c.surface,
            borderRadius: '4px',
            border: `1px solid ${c.border}`,
            position: 'relative',
            transition: 'border-color 0.25s ease, box-shadow 0.25s ease',
            width: '100%',
            boxSizing: 'border-box',
            scrollMarginTop: '90px'
        },
        catItemActive: {
            borderColor: c.accent,
            boxShadow: c.shadow
        },
        cornerNotch: {
            position: 'absolute',
            top: 0,
            right: 0,
            width: 0,
            height: 0,
            borderStyle: 'solid',
            borderWidth: isMobile ? '0 14px 14px 0' : '0 18px 18px 0',
            borderColor: `transparent ${c.notch} transparent transparent`,
            filter: `drop-shadow(-1px 1px 0 ${c.border})`
        },
        catHead: {
            padding: isMobile ? `18px ${qPadX}px` : `24px ${qPadX}px`,
            cursor: 'pointer',
            display: 'flex',
            alignItems: isMobile ? 'flex-start' : 'center',
            gap: `${qGap}px`,
            width: '100%',
            boxSizing: 'border-box',
            outline: 'none'
        },
        catNumber: {
            fontFamily: fontMono,
            fontSize: '0.82rem',
            color: c.brass,
            fontWeight: 600,
            flexShrink: 0,
            minWidth: `${numWidth}px`
        },
        catNumberMobile: {
            display: 'block',
            fontFamily: fontMono,
            fontSize: '0.72rem',
            color: c.brass,
            fontWeight: 600,
            letterSpacing: '0.04em',
            marginBottom: '4px'
        },
        catBodyText: {
            flex: 1,
            minWidth: 0
        },
        catName: {
            fontFamily: fontDisplay,
            color: c.ink,
            fontSize: isMobile ? '1.12rem' : isTablet ? '1.25rem' : '1.35rem',
            fontWeight: 600,
            margin: 0,
            lineHeight: 1.35,
            overflowWrap: 'anywhere'
        },
        catCount: {
            fontFamily: fontMono,
            fontSize: isMobile ? '0.72rem' : '0.78rem',
            color: c.inkSecondary,
            flexShrink: 0,
            whiteSpace: 'nowrap'
        },
        catCountMobile: {
            display: 'block',
            fontFamily: fontMono,
            fontSize: '0.72rem',
            color: c.inkSecondary,
            marginTop: '4px'
        },
        chevronWrap: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: isMobile ? '26px' : '30px',
            height: isMobile ? '26px' : '30px',
            borderRadius: '50%',
            flexShrink: 0
        },
        collapse,
        expand,
        clip: {
            overflow: 'hidden',
            minHeight: 0
        },
        catBodyInner: {
            padding: isMobile
                ? `0 ${qPadX}px 8px ${bodyLeft}px`
                : `0 ${qPadX}px 12px ${bodyLeft}px`
        },

        /* ----- category এর ভেতরের প্রশ্ন ----- */
        innerList: {
            borderTop: `1px dashed ${c.borderStrong}`
        },
        innerItem: {
            borderBottom: `1px dashed ${c.border}`
        },
        innerHead: {
            display: 'flex',
            alignItems: 'flex-start',
            gap: `${innerGap}px`,
            padding: isMobile ? '14px 0' : '18px 0',
            cursor: 'pointer',
            outline: 'none'
        },
        innerNumber: {
            fontFamily: fontMono,
            fontSize: '0.75rem',
            color: c.brass,
            fontWeight: 600,
            paddingTop: '4px',
            flexShrink: 0,
            minWidth: `${innerNumWidth}px`
        },
        innerQuestion: {
            flex: 1,
            minWidth: 0,
            fontFamily: fontDisplay,
            color: c.ink,
            fontSize: isMobile ? '0.98rem' : isTablet ? '1.04rem' : '1.08rem',
            fontWeight: 500,
            margin: 0,
            lineHeight: 1.5,
            overflowWrap: 'anywhere'
        },
        innerIcon: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '22px',
            height: '22px',
            marginTop: '2px',
            flexShrink: 0
        },
        innerAnswerInner: {
            padding: isMobile
                ? '0 0 16px 0'
                : `0 30px 20px ${innerNumWidth + innerGap}px`
        },
        answerText: {
            color: c.inkSecondary,
            fontSize: isMobile ? '0.93rem' : '0.98rem',
            lineHeight: isMobile ? '1.75' : '1.85',
            margin: 0,
            paddingLeft: isMobile ? '14px' : '18px',
            borderLeft: `2.5px solid ${c.brassSoft}`,
            overflowWrap: 'anywhere',
            whiteSpace: 'pre-line'
        },

        /* ----- states ----- */
        loadingContainer: {
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            padding: isMobile ? '60px 16px' : '90px 20px',
            color: c.inkSecondary,
            fontFamily: fontMono,
            fontSize: '0.85rem'
        },
        spinner: {
            width: '34px',
            height: '34px',
            border: `2.5px solid ${c.border}`,
            borderTop: `2.5px solid ${c.accent}`,
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
            marginBottom: '18px'
        },
        stateBox: {
            textAlign: 'center',
            padding: isMobile ? '50px 16px' : '80px 20px',
            border: `1px dashed ${c.borderStrong}`,
            borderRadius: '4px',
            backgroundColor: c.surfaceAlt
        },
        stateTitle: {
            fontFamily: fontDisplay,
            color: c.ink,
            fontSize: isMobile ? '1.2rem' : '1.4rem',
            fontWeight: 600,
            margin: '18px 0 8px'
        },
        stateText: {
            color: c.inkSecondary,
            fontSize: isMobile ? '0.88rem' : '0.95rem',
            margin: 0
        }
    };
};

/* ---------- component ---------- */

const Faqpage = () => {
    const [groups, setGroups] = useState([]);   // [{ id, name, slug, faqs: [...] }]
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeFaqKey, setActiveFaqKey] = useState(null);

    // URL: ?category=slug → খোলা category, share করা যাবে
    const [searchParams, setSearchParams] = useSearchParams();
    const openSlug = searchParams.get('category') || '';

    const screen = useScreen();
    const isMobile = screen === 'mobile';
    const styles = buildStyles(screen);

    const listRef = useRef(null);
    const scrolledOnLoad = useRef(false);
    const [inView, setInView] = useState(false);

    const [reduceMotion] = useState(() =>
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );

    const API_BASE_URL = import.meta.env.VITE_BASE_URL || 'http://localhost:8000/api';

    useEffect(() => {
        fetchFaqs();
    }, []);

    // List দেখা গেলে একবার in-view
    useEffect(() => {
        if (loading || inView) return;
        const el = listRef.current;
        if (!el) return;

        if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
            setInView(true);
            return;
        }

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setInView(true);
                    observer.disconnect();
                }
            },
            { threshold: 0.1 }
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, [loading, inView]);

    // Share করা link (?category=...) দিয়ে এলে ওই category পর্যন্ত scroll
    useEffect(() => {
        if (loading || scrolledOnLoad.current || !openSlug) return;
        scrolledOnLoad.current = true;
        const el = document.getElementById(`faq-cat-${openSlug}`);
        if (el) {
            setTimeout(() => {
                el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
            }, 150);
        }
    }, [loading, openSlug, reduceMotion]);

    const fetchFaqs = async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await axios.get(`${API_BASE_URL}/faqs/grouped`);
            const data = Array.isArray(response.data?.data) ? response.data.data : [];

            // যেসব category তে FAQ আছে শুধু সেগুলো
            const cleaned = data
                .filter((g) => Array.isArray(g.faqs) && g.faqs.length > 0)
                .map((g) => ({ ...g, slug: g.slug || `category-${g.id}` }));

            setGroups(cleaned);
        } catch (err) {
            console.error('Error fetching FAQs:', err);
            setError('Failed to load FAQs');
            setGroups([]);
        } finally {
            setLoading(false);
        }
    };

    // একবারে একটাই category খোলা
    const toggleCategory = (slug) => {
        setActiveFaqKey(null);
        if (openSlug === slug) setSearchParams({}, { replace: true });
        else setSearchParams({ category: slug }, { replace: true });
    };

    const toggleFaq = (key) => {
        setActiveFaqKey((prev) => (prev === key ? null : key));
    };

    const onKey = (fn) => (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fn();
        }
    };

    const cardAnimation = (index) => {
        if (reduceMotion) return { opacity: 1 };
        if (!inView) return { opacity: 0 };
        return {
            opacity: 0,
            animation: 'faqDropIn 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards',
            animationDelay: `${Math.min(index, 10) * CARD_STEP_MS}ms`
        };
    };

    const totalFaqs = groups.reduce((sum, g) => sum + g.faqs.length, 0);
    const entryLabel = (n) => `${pad2(n)} ${n === 1 ? 'entry' : 'entries'}`;

    return (
        <div style={styles.container}>
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=IBM+Plex+Sans:wght@400;500&family=IBM+Plex+Mono:wght@500;600&display=swap');

                @keyframes spin {
                    to { transform: rotate(360deg); }
                }

                /* সারি উপর থেকে নেমে বসবে */
                @keyframes faqDropIn {
                    0%   { opacity: 0; translate: 0 -30px; }
                    70%  { opacity: 1; translate: 0 4px; }
                    100% { opacity: 1; translate: 0 0; }
                }

                .fq-inner:last-child {
                    border-bottom: none !important;
                }

                /* Underline শুধু mouse থাকা device এ */
                @media (hover: hover) {
                    .fq-cat-head:hover .fq-cat-name,
                    .fq-inner-head:hover .fq-inner-q {
                        text-decoration: underline;
                        text-decoration-color: ${c.brass};
                        text-underline-offset: 4px;
                    }
                }

                .fq-cat-head:focus-visible,
                .fq-inner-head:focus-visible {
                    box-shadow: inset 0 0 0 2px ${c.accentSoft};
                    border-radius: 4px;
                }

                .fq-cat-head,
                .fq-inner-head {
                    -webkit-tap-highlight-color: transparent;
                }
            `}</style>

            <div style={styles.contentWrapper}>
                <div style={styles.headerSection}>
                    <h1 style={styles.title}>Frequently Asked Questions</h1>
                    <p style={styles.subtitle}>
                        Answers are filed by topic. Open a category to browse its questions
                        {totalFaqs ? ` — ${totalFaqs} entries in total` : ''}.
                    </p>
                </div>

                {loading ? (
                    <div style={styles.loadingContainer}>
                        <div style={styles.spinner}></div>
                        <div>Retrieving entries...</div>
                    </div>
                ) : error ? (
                    <div style={styles.stateBox}>
                        <IconMisfile color={c.inkSecondary} />
                        <h3 style={styles.stateTitle}>Entry not found</h3>
                        <p style={styles.stateText}>{error}</p>
                    </div>
                ) : groups.length === 0 ? (
                    <div style={styles.stateBox}>
                        <IconSlot color={c.inkSecondary} />
                        <h3 style={styles.stateTitle}>No entries yet</h3>
                        <p style={styles.stateText}>Questions will appear here once they are added.</p>
                    </div>
                ) : (
                    <div ref={listRef} style={styles.list}>
                        {groups.map((g, gIndex) => {
                            const isOpen = openSlug === g.slug;
                            const number = `§ ${pad2(gIndex + 1)}`;
                            const bodyId = `faq-cat-body-${g.slug}`;

                            return (
                                <div
                                    key={g.slug}
                                    id={`faq-cat-${g.slug}`}
                                    style={{
                                        ...styles.catItem,
                                        ...(isOpen && styles.catItemActive),
                                        ...cardAnimation(gIndex)
                                    }}
                                >
                                    <div style={styles.cornerNotch}></div>

                                    {/* ---------- category সারি ---------- */}
                                    <div
                                        style={styles.catHead}
                                        className="fq-cat-head"
                                        role="button"
                                        tabIndex={0}
                                        aria-expanded={isOpen}
                                        aria-controls={bodyId}
                                        onClick={() => toggleCategory(g.slug)}
                                        onKeyDown={onKey(() => toggleCategory(g.slug))}
                                    >
                                        {!isMobile && <span style={styles.catNumber}>{number}</span>}

                                        <div style={styles.catBodyText}>
                                            {isMobile && <span style={styles.catNumberMobile}>{number}</span>}
                                            <h2 style={styles.catName} className="fq-cat-name">{g.name}</h2>
                                            {isMobile && <span style={styles.catCountMobile}>{entryLabel(g.faqs.length)}</span>}
                                        </div>

                                        {!isMobile && <span style={styles.catCount}>{entryLabel(g.faqs.length)}</span>}

                                        <div style={styles.chevronWrap}>
                                            <IconChevron color={isOpen ? c.accent : c.inkSecondary} open={isOpen} />
                                        </div>
                                    </div>

                                    {/* ---------- category এর প্রশ্ন ---------- */}
                                    <div id={bodyId} style={{ ...styles.collapse, ...(isOpen && styles.expand) }}>
                                        <div style={styles.clip}>
                                            <div style={styles.catBodyInner}>
                                                <div style={styles.innerList}>
                                                    {g.faqs.map((faq, fIndex) => {
                                                        const key = `${g.slug}-${faq.id ?? fIndex}`;
                                                        const isActive = activeFaqKey === key;
                                                        const answerId = `faq-answer-${key}`;

                                                        return (
                                                            <div key={key} className="fq-inner" style={styles.innerItem}>
                                                                <div
                                                                    style={styles.innerHead}
                                                                    className="fq-inner-head"
                                                                    role="button"
                                                                    tabIndex={isOpen ? 0 : -1}
                                                                    aria-expanded={isActive}
                                                                    aria-controls={answerId}
                                                                    onClick={() => toggleFaq(key)}
                                                                    onKeyDown={onKey(() => toggleFaq(key))}
                                                                >
                                                                    <span style={styles.innerNumber}>{pad2(fIndex + 1)}</span>
                                                                    <p
                                                                        style={{
                                                                            ...styles.innerQuestion,
                                                                            ...(isActive && { color: c.accent })
                                                                        }}
                                                                        className="fq-inner-q"
                                                                    >
                                                                        {faq.faq_question || 'Question not available'}
                                                                    </p>
                                                                    <span style={styles.innerIcon}>
                                                                        <IconPlus color={isActive ? c.accent : c.inkSecondary} open={isActive} />
                                                                    </span>
                                                                </div>

                                                                <div
                                                                    id={answerId}
                                                                    style={{ ...styles.collapse, ...(isActive && styles.expand) }}
                                                                >
                                                                    <div style={styles.clip}>
                                                                        <div style={styles.innerAnswerInner}>
                                                                            <p style={styles.answerText}>
                                                                                {faq.faq_answe || 'Answer not available'}
                                                                            </p>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Faqpage;