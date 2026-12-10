import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_BASE_URL || 'https://app.akashbariresort.com/api').replace(/\/+$/, '');
// .env এ শুধু VITE_BASE_URL আছে — সেখান থেকে "/api" বাদ দিয়ে domain বের করছি
const STORAGE_URL = (import.meta.env.VITE_API_URL || API_BASE_URL.replace(/\/api$/, '')).replace(/\/+$/, '');

// Offline placeholder (বাইরের কোনো site লাগে না)
const PLACEHOLDER_IMG =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="100%" height="100%" fill="#2a2a3e"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="Arial" font-size="28" fill="#999">Property Image</text></svg>'
    );

const BRAND = '#5e2e10';
const STEP = 0.12; // প্রতিটা item এর মাঝে কত সেকেন্ড বিরতি

// path → full URL
// backend থেকে "http:localhost/..." এর মত ভুল URL এলেও শুধু path অংশ নিয়ে সঠিক domain বসায়
const getImageUrl = (imagePath) => {
    if (!imagePath) return PLACEHOLDER_IMG;
    const value = String(imagePath).trim();
    if (/^https?:\/\//i.test(value) && !/localhost|127\.0\.0\.1/i.test(value)) return value;

    const clean = value
        .replace(/^https?:\/*[^/]+/i, '')   // domain অংশ বাদ
        .replace(/^\/+/, '')
        .replace(/^storage\//, '')
        .split('?')[0];
    return `${STORAGE_URL}/storage/${clean}`;
};

const styles = {
    container: { background: '#f8f9fc', minHeight: '100vh', fontFamily: "'Poppins', sans-serif" },
    mainCard: { borderRadius: '24px', overflow: 'hidden', boxShadow: '0 20px 40px rgba(0,0,0,0.1)' },
    sliderContainer: { position: 'relative', overflow: 'hidden', backgroundColor: '#1a1a2e' },
    dot: { width: '10px', height: '10px', borderRadius: '50%', cursor: 'pointer', transition: 'all 0.3s ease', border: 'none', padding: 0 },
    navBtn: {
        position: 'absolute', top: '50%', transform: 'translateY(-50%)', zIndex: 3,
        width: '40px', height: '40px', borderRadius: '50%', border: 'none',
        backgroundColor: 'rgba(0,0,0,0.45)', color: '#fff', display: 'flex',
        alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
    },
    brandText: { color: BRAND, fontSize: '1.8rem', fontWeight: 'bold' },
    featureItem: { display: 'flex', alignItems: 'center', marginBottom: '8px', padding: '6px', borderRadius: '10px', transition: 'all 0.3s ease' },
    actionBtn: {
        borderRadius: '50px', border: 'none', transition: 'all 0.3s ease',
        padding: '10px 20px', width: 'auto', minWidth: '220px', color: 'white', fontWeight: 'bold', display: 'inline-flex'
    },
    whatsappBtn: { background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)', boxShadow: '0 4px 15px rgba(37, 211, 102, 0.3)' },
    callBtn: { background: BRAND, boxShadow: '0 4px 15px rgba(94, 46, 16, 0.3)' },
    benefitCard: { borderRadius: '20px', transition: 'all 0.3s ease', cursor: 'pointer', border: 'none', boxShadow: '0 5px 20px rgba(0,0,0,0.05)' },
    benefitIcon: {
        width: '60px', height: '60px', backgroundColor: '#f3e5f5', borderRadius: '20px',
        display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 15px'
    }
};

// n নম্বর item এর delay
const delay = (n) => ({ animationDelay: `${(n * STEP).toFixed(2)}s` });

const StateScreen = ({ icon, title, subtitle, action }) => (
    <div style={styles.container} className="d-flex align-items-center justify-content-center">
        <div className="text-center">
            <div style={{ fontSize: '64px', marginBottom: '20px' }}>{icon}</div>
            <h4 className={title.danger ? 'text-danger' : ''}>{title.text}</h4>
            <p className="text-muted">{subtitle}</p>
            {action}
        </div>
    </div>
);

const Owner = () => {
    const [property, setProperty] = useState(null);
    const [benefits, setBenefits] = useState([]);
    const [activeIndex, setActiveIndex] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [paused, setPaused] = useState(false);

    // Right side content screen এ এলে animation শুরু
    const contentRef = useRef(null);
    const [inView, setInView] = useState(false);
    const touchStartX = useRef(null);

    // Slider এর ছবি — কোনো ছবি না থাকলে placeholder
    const images = property?.slider_images?.length ? property.slider_images.map(getImageUrl) : [PLACEHOLDER_IMG];
    const imageCount = images.length;

    useEffect(() => {
        const fetchContent = async () => {
            setLoading(true);
            setError(null);
            try {
                const res = await axios.get(`${API_BASE_URL}/gets-property-offers`);
                if (!res.data.status) return setError('Failed to load content');

                const data = res.data.data;
                const propertyRecord = data.offers?.data?.[0] || (Array.isArray(data.offers) ? data.offers[0] : null);
                if (propertyRecord) {
                    setProperty(propertyRecord);
                    setActiveIndex(0);
                }
                if (data.benefits?.length) setBenefits(data.benefits);
            } catch (err) {
                console.error('Content loading failed:', err);
                setError(err.response?.data?.message || 'Failed to load content. Please try again later.');
            } finally {
                setLoading(false);
            }
        };
        fetchContent();
    }, []);

    // Slider auto-play (mouse উপরে থাকলে থামবে)
    useEffect(() => {
        if (imageCount <= 1 || paused) return;
        const interval = setInterval(() => {
            setActiveIndex(prev => (prev + 1) % imageCount);
        }, 5000);
        return () => clearInterval(interval);
    }, [imageCount, paused]);

    // Content দেখা গেলে একবার animation চালাও
    useEffect(() => {
        if (!property || inView) return;
        const el = contentRef.current;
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
            { threshold: 0.2 }
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, [property, inView]);

    const goTo = (index) => setActiveIndex((index + imageCount) % imageCount);

    const handleTouchStart = (e) => { touchStartX.current = e.touches[0].clientX; };
    const handleTouchEnd = (e) => {
        if (touchStartX.current === null) return;
        const diff = e.changedTouches[0].clientX - touchStartX.current;
        if (Math.abs(diff) > 40) goTo(activeIndex + (diff < 0 ? 1 : -1));
        touchStartX.current = null;
    };

    const handleWhatsAppClick = () => {
        if (!property?.whatsapp_number) return;
        let number = property.whatsapp_number.replace(/\D/g, '');
        if (number.startsWith('0')) number = `88${number}`; // 017... → 88017...
        window.open(`https://wa.me/${number}`, '_blank');
    };

    const handleCallClick = () => {
        if (property?.whatsapp_number) window.location.href = `tel:${property.whatsapp_number}`;
    };

    if (loading) {
        return (
            <div style={styles.container} className="d-flex align-items-center justify-content-center">
                <div className="text-center">
                    <div className="spinner-border" role="status" style={{ width: '3rem', height: '3rem', color: BRAND }}>
                        <span className="visually-hidden">Loading...</span>
                    </div>
                    <p className="mt-3 text-muted">Loading amazing content...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <StateScreen
                icon="⚠️"
                title={{ text: 'Error Loading Content', danger: true }}
                subtitle={error}
                action={
                    <button className="btn mt-3 text-white" onClick={() => window.location.reload()} style={{ borderRadius: '50px', padding: '10px 30px', background: BRAND }}>
                        Try Again
                    </button>
                }
            />
        );
    }

    if (!property) {
        return <StateScreen icon="🏢" title={{ text: 'No Property Data Found' }} subtitle="Please check back later for investment opportunities." />;
    }

    // Animation এর ক্রম
    const features = Array.isArray(property.features) ? property.features : [];
    const FEATURE_START = 5;                                   // 0 badge, 1 title, 2 brand, 3 desc, 4 heading
    const BUTTON_START = FEATURE_START + features.length;      // feature গুলোর পরে button

    return (
        <div style={styles.container}>
            {/* Hero Section */}
            <div className="container py-3 py-md-4">
                <div className="row g-0 shadow-lg d-lg-flex align-items-lg-stretch" style={styles.mainCard}>

                    {/* Left Side - Image Slider */}
                    <div
                        className="col-lg-6 owner-slider"
                        style={styles.sliderContainer}
                        onMouseEnter={() => setPaused(true)}
                        onMouseLeave={() => setPaused(false)}
                        onTouchStart={handleTouchStart}
                        onTouchEnd={handleTouchEnd}
                    >
                        {images.map((img, index) => (
                            <div
                                key={`${img}-${index}`}
                                className="owner-slide"
                                style={{
                                    opacity: activeIndex === index ? 1 : 0,
                                    zIndex: activeIndex === index ? 1 : 0
                                }}
                            >
                                {/* পেছনে blur করা একই ছবি — ছবির ratio যাই হোক ফাঁকা কালো জায়গা দেখাবে না */}
                                <img src={img} alt="" aria-hidden="true" className="owner-slide-bg" />
                                <img
                                    src={img}
                                    alt={`${property.title || 'Property'} view ${index + 1}`}
                                    className="owner-slide-img"
                                    loading={index === 0 ? 'eager' : 'lazy'}
                                    onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = PLACEHOLDER_IMG; }}
                                />
                            </div>
                        ))}

                        {imageCount > 1 && (
                            <>
                                <button type="button" aria-label="Previous image" onClick={() => goTo(activeIndex - 1)} style={{ ...styles.navBtn, left: '12px' }} className="owner-nav">
                                    <i className="bi bi-chevron-left"></i>
                                </button>
                                <button type="button" aria-label="Next image" onClick={() => goTo(activeIndex + 1)} style={{ ...styles.navBtn, right: '12px' }} className="owner-nav">
                                    <i className="bi bi-chevron-right"></i>
                                </button>

                                <div className="position-absolute bottom-0 start-50 translate-middle-x mb-3 d-flex gap-2" style={{ zIndex: 3 }}>
                                    {images.map((_, index) => (
                                        <button
                                            type="button"
                                            key={index}
                                            aria-label={`Show image ${index + 1}`}
                                            onClick={() => goTo(index)}
                                            style={{
                                                ...styles.dot,
                                                width: activeIndex === index ? '30px' : '10px',
                                                backgroundColor: activeIndex === index ? BRAND : 'rgba(255,255,255,0.7)'
                                            }}
                                        />
                                    ))}
                                </div>

                                <span className="owner-counter">{activeIndex + 1} / {imageCount}</span>
                            </>
                        )}
                    </div>

                    {/* Right Side - Content (উপর থেকে একটা একটা করে নামবে) */}
                    <div className="col-lg-6 d-flex flex-column justify-content-center" style={{ backgroundColor: '#ffffff' }}>
                        <div ref={contentRef} className={`p-3 p-md-4 owner-content ${inView ? 'in-view' : ''}`}>
                            <div className="mb-2 drop-item" style={delay(0)}>
                                <span className="badge text-white px-3 py-2 rounded-pill" style={{ background: BRAND, fontSize: '1.2rem' }}>
                                    Premium Investment
                                </span>
                            </div>

                            <h2 className="display-6 fw-bold mb-2 drop-item" style={{ color: '#2c3e50', fontSize: '2rem', ...delay(1) }}>
                                {property.title}
                            </h2>

                            <h3 style={{ ...styles.brandText, ...delay(2) }} className="mb-3 drop-item brand-text">
                                {property.brand_name}
                            </h3>

                            <p className="text-muted mb-3 drop-item" style={{ fontSize: '0.95rem', lineHeight: '1.5', ...delay(3) }}>
                                {property.description}
                            </p>

                            {/* Features */}
                            {features.length > 0 && (
                                <div className="mb-3">
                                    <h6 className="fw-bold mb-2 drop-item" style={{ color: BRAND, fontSize: '0.9rem', ...delay(4) }}>
                                        Handover Key Feature
                                    </h6>
                                    {features.map((text, i) => (
                                        // বাইরের div animation পায়, ভেতরের div hover পায় → দুটো একসাথে কাজ করে
                                        <div key={i} className="drop-item" style={delay(FEATURE_START + i)}>
                                            <div style={styles.featureItem} className="hover-feature">
                                                <i className="bi bi-check-circle-fill me-2" style={{ color: BRAND, fontSize: '14px' }}></i>
                                                <span style={{ color: '#4a5568', fontSize: '0.9rem' }}>{text}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Action Buttons */}
                            <div className="d-flex flex-column align-items-center gap-3">
                                <div className="drop-item" style={delay(BUTTON_START)}>
                                    <button
                                        onClick={handleWhatsAppClick}
                                        className="btn text-white py-2 fw-bold d-flex align-items-center justify-content-center gap-2 action-btn"
                                        style={{ ...styles.actionBtn, ...styles.whatsappBtn }}
                                    >
                                        <i className="bi bi-whatsapp fs-5"></i>
                                        <span>Chat on WhatsApp</span>
                                    </button>
                                </div>

                                <div className="drop-item" style={delay(BUTTON_START + 1)}>
                                    <button
                                        onClick={handleCallClick}
                                        className="btn text-white py-2 fw-bold d-flex align-items-center justify-content-center gap-2 action-btn"
                                        style={{ ...styles.actionBtn, ...styles.callBtn }}
                                    >
                                        <i className="bi bi-telephone-fill fs-5"></i>
                                        <span>Call Now: 09644661900 </span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Benefits Section */}
            {benefits.length > 0 && (
                <div className="container py-3 py-md-4">
                    <div className="text-center mb-4">
                        <span className="badge px-5 py-1 rounded-pill mb-2 text-white" style={{ fontSize: '20px', background: BRAND }}>
                            Why Choose Us
                        </span>
                        <h2 className="fw-bold mb-2" style={{ color: '#2c3e50', fontSize: '1.8rem', fontFamily: 'serif' }}>
                            Invest with Us?
                        </h2>
                        <div className="mx-auto" style={{ width: '220px', height: '3px', background: BRAND, borderRadius: '2px' }}></div>
                        <p className="text-muted mt-2" style={{ maxWidth: '600px', margin: '0 auto', fontSize: '0.9rem' }}>
                            Discover the advantages of choosing us for your investment journey
                        </p>
                    </div>

                    <div className="row g-3">
                        {benefits.map((item, index) => (
                            <div className="col-md-6 col-lg-4" key={index}>
                                <div className="card h-100 p-3 text-center benefit-card" style={styles.benefitCard}>
                                    <div style={styles.benefitIcon}>
                                        <i className="bi bi-gem" style={{ fontSize: '1.8rem', color: BRAND }}></i>
                                    </div>
                                    <h4 className="fw-bold mb-2" style={{ color: BRAND, fontSize: '1.2rem' }}>
                                        {item.title}
                                    </h4>
                                    <p className="text-muted mb-0" style={{ lineHeight: '1.5', fontSize: '0.85rem' }}>
                                        {item.desc || item.description || 'Premium investment opportunity with guaranteed returns'}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <style>
                {`
                    /* ---------- Image slider ---------- */
                    .owner-slider {
                        min-height: 460px;
                    }
                    .owner-slide {
                        position: absolute;
                        inset: 0;
                        transition: opacity 0.8s ease-in-out;
                        overflow: hidden;
                    }
                    .owner-slide-bg {
                        position: absolute;
                        inset: -20px;
                        width: calc(100% + 40px);
                        height: calc(100% + 40px);
                        object-fit: cover;
                        filter: blur(18px) brightness(0.6);
                    }
                    .owner-slide-img {
                        position: relative;
                        display: block;
                        width: 100%;
                        height: 100%;
                        object-fit: cover;
                        object-position: center;
                    }
                    .owner-nav { opacity: 0; transition: opacity 0.3s ease; }
                    .owner-slider:hover .owner-nav { opacity: 1; }
                    .owner-counter {
                        position: absolute; top: 14px; right: 14px; z-index: 3;
                        background: rgba(0,0,0,0.5); color: #fff;
                        font-size: 12px; font-weight: 600;
                        padding: 4px 10px; border-radius: 999px;
                    }

                    @media (max-width: 991.98px) {
                        .owner-slider { min-height: 0; aspect-ratio: 4 / 3; }
                        .owner-slide-img { object-fit: contain; }   /* ছোট screen এ পুরো ছবি দেখাবে, কাটবে না */
                        .owner-nav { opacity: 1; width: 34px !important; height: 34px !important; }
                    }

                    /* ---------- উপর থেকে নেমে বসার animation ---------- */
                    .owner-content .drop-item {
                        opacity: 0;
                        transform: translateY(-30px);
                    }
                    .owner-content.in-view .drop-item {
                        animation: ownerDropIn 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards;
                    }
                    @keyframes ownerDropIn {
                        0%   { opacity: 0; transform: translateY(-30px); }
                        70%  { opacity: 1; transform: translateY(4px); }
                        100% { opacity: 1; transform: translateY(0); }
                    }

                    /* Motion কমানো থাকলে সরাসরি দেখাও */
                    @media (prefers-reduced-motion: reduce) {
                        .owner-content .drop-item,
                        .owner-content.in-view .drop-item {
                            opacity: 1 !important;
                            transform: none !important;
                            animation: none !important;
                        }
                        .owner-slide { transition: none; }
                    }

                    .hover-feature:hover {
                        background: #f8f9fa;
                        transform: translateX(5px);
                    }
                    .action-btn:hover {
                        transform: translateY(-2px);
                        filter: brightness(1.05);
                    }
                    .benefit-card:hover {
                        transform: translateY(-10px);
                        box-shadow: 0 15px 35px rgba(0,0,0,0.1) !important;
                    }
                    @keyframes fadeIn {
                        from { opacity: 0; transform: translateY(20px); }
                        to { opacity: 1; transform: translateY(0); }
                    }
                    .card {
                        animation: fadeIn 0.5s ease-out;
                    }
                    @media (max-width: 768px) {
                        .display-6 {
                            font-size: 1.5rem !important;
                        }
                        .brand-text {
                            font-size: 1.2rem !important;
                        }
                    }
                `}
            </style>
        </div>
    );
};

export default Owner;
