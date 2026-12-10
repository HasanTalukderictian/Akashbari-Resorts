import React, { useState, useEffect } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import Footer from './Common/Footer';
import Header from './Common/Header';
import Terms from '../../Backend/Terms';
import Faqpage from './Faqpage';

// ---------- API / Image URL ----------
const BASE_URL = (import.meta.env.VITE_BASE_URL || 'https://app.akashbariresort.com/api').replace(/\/+$/, '');
// ছবির domain = API domain থেকে "/api" বাদ
const STORAGE_BASE = BASE_URL.replace(/\/api$/, '');

// "investment_packages/x.jpg" → "https://app.akashbariresort.com/storage/investment_packages/x.jpg"
// আগে থেকেই পুরো URL হলে (list page থেকে এলে) যেমন আছে তেমন থাকবে
const getImageUrl = (path) => {
    if (!path) return null;
    const value = String(path).trim();
    if (/^(blob:|data:)/i.test(value)) return value;
    if (/^https?:\/\//i.test(value) && !/localhost|127\.0\.0\.1/i.test(value)) return value;
    const clean = value.replace(/^https?:\/*[^/]+/i, '').replace(/^\/+/, '').replace(/^storage\//, '').split('?')[0];
    return `${STORAGE_BASE}/storage/${clean}`;
};

// images array / JSON string / single string — সবভাবেই পুরো URL এর array বানায়
const toImageUrls = (images) => {
    let list = [];
    if (Array.isArray(images)) list = images;
    else if (typeof images === 'string' && images.trim()) {
        try {
            const parsed = JSON.parse(images);
            list = Array.isArray(parsed) ? parsed : [images];
        } catch {
            list = [images];
        }
    }
    return list.map(getImageUrl).filter(Boolean);
};

// Package এর ছবিগুলো পুরো URL এ বদলে দাও
const normalizePackage = (p) => (p ? { ...p, images: toImageUrls(p.images) } : p);

// ✅ সবসময় 1,290,000 format (browser locale যাই হোক)
const formatTk = (value) => {
    const n = Number(String(value ?? '').replace(/,/g, ''));
    return Number.isFinite(n) ? Math.round(n).toLocaleString('en-US') : '0';
};

// ✅ Price list — Label বামে, দাম ডানে
const PriceList = ({ rows, dark = false }) => (
    <div className={`price-list ${dark ? 'price-list-dark' : ''}`}>
        {rows.map((row) => (
            <div className="price-row" key={row.label}>
                <span className="price-label">{row.label}:</span>
                <span className="price-value" style={{ color: dark ? row.darkColor : row.color }}>
                    ৳ {formatTk(row.value)}
                </span>
            </div>
        ))}
    </div>
);

const PRICE_COLORS = {
    orange: { color: '#E67E22', darkColor: '#FFB25B' },
    green: { color: '#4A9B3F', darkColor: '#8FD98A' },
};

// ✅ Resort location (24°07'12.2"N 90°30'27.8"E)
const RESORT_LOCATION = {
    name: 'Akashbari Hotels & Resorts',
    addressLines: [
        'Joy Narayan Pur Dighir Par, Raja Bari,',
        'Sreepur, Gazipur - 1740',
        'Bangladesh',
    ],
    lat: 24.120056,
    lng: 90.507722,
    coordsText: `24°07'12.2"N  90°30'27.8"E`,
    mapUrl: "https://www.google.com/maps/place/24%C2%B007'12.2%22N+90%C2%B030'27.8%22E/@24.1200554,90.5051585,17z",
};
const MAP_EMBED_URL = `https://maps.google.com/maps?q=${RESORT_LOCATION.lat},${RESORT_LOCATION.lng}&z=16&output=embed`;

const PackageDetails = () => {
    const brandColor = '#5e2e10';
    const { id } = useParams();
    const location = useLocation();
    const pkg = location.state?.packageData;

    const [packageData, setPackageData] = useState(null);
    const [benefitsData, setBenefitsData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [brokenImages, setBrokenImages] = useState({});

    // Modal এবং Toast এর জন্য State
    const [showModal, setShowModal] = useState(false);
    const [showToast, setShowToast] = useState(false);
    const [toastMessage, setToastMessage] = useState('');
    const [toastType, setToastType] = useState('success');
    const [submitting, setSubmitting] = useState(false);

    // ফর্ম ডাটা
    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        email: '',
        message: ''
    });

    const [formErrors, setFormErrors] = useState({});

    const isSoldOut = packageData?.is_sold_out == 1;

    // যে ছবিগুলো load হয়েছে শুধু সেগুলো slider এ
    const images = (packageData?.images || []).filter((src) => !brokenImages[src]);

    // প্যাকেজ ডাটা লোড করা
    useEffect(() => {
        let cancelled = false;

        const loadPackageData = async () => {
            setCurrentImageIndex(0);
            setBrokenImages({});

            // ১) List page থেকে এলে সাথে সাথে দেখাও
            const fromState = pkg && pkg.id == id ? normalizePackage(pkg) : null;

            // ২) না থাকলে আগের cache থেকে দেখাও
            let fromCache = null;
            if (!fromState) {
                try {
                    const saved = JSON.parse(localStorage.getItem('investmentPackages') || '[]');
                    fromCache = normalizePackage(Array.isArray(saved) ? saved.find((p) => p.id == id) : null);
                } catch {
                    fromCache = null;
                }
            }

            const quick = fromState || fromCache;
            if (quick) {
                setPackageData(quick);
                setLoading(false);
            }

            // ৩) সবসময় API থেকে নতুন data আনো (cache এ পুরনো ছবি থাকতে পারে)
            try {
                const response = await fetch(`${BASE_URL}/get-investment`);
                const result = await response.json();
                const list = Array.isArray(result.data) ? result.data : (result.data?.data || []);
                if (result.status && Array.isArray(list)) {
                    try { localStorage.setItem('investmentPackages', JSON.stringify(list)); } catch { /* ignore */ }
                    const found = list.find((p) => p.id == id);
                    if (!cancelled) {
                        if (found) setPackageData(normalizePackage(found));
                        else if (!quick) setPackageData(null);
                    }
                }
            } catch (error) {
                console.error("Error fetching package:", error);
                if (!cancelled && !quick) setPackageData(null);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        if (id) loadPackageData();
        return () => { cancelled = true; };
    }, [id]);

    // AUTO SCROLL TO TOP
    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'instant' });
    }, [id]);

    // Index যেন ছবির সংখ্যার বাইরে না যায়
    useEffect(() => {
        if (currentImageIndex >= images.length && images.length > 0) setCurrentImageIndex(0);
    }, [images.length, currentImageIndex]);

    // Auto-slide functionality
    useEffect(() => {
        if (images.length > 1) {
            const interval = setInterval(() => {
                setCurrentImageIndex((prevIndex) => (prevIndex + 1) % images.length);
            }, 3000);
            return () => clearInterval(interval);
        }
    }, [images.length]);

    // API থেকে বেনিফিট ডাটা ফেচ করা
    useEffect(() => {
        const fetchBenefits = async () => {
            try {
                const response = await fetch(`${BASE_URL}/get-investment-benefits`);
                const result = await response.json();
                if (result.status && result.data && result.data.data) {
                    setBenefitsData(result.data.data[0]);
                }
            } catch (error) {
                console.error("Error fetching benefits:", error);
            }
        };
        fetchBenefits();
    }, []);

    useEffect(() => () => { document.body.style.overflow = 'auto'; }, []);

    const nextImage = () => {
        if (images.length) setCurrentImageIndex((prev) => (prev + 1) % images.length);
    };

    const prevImage = () => {
        if (images.length) setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
    };

    const openModal = () => {
        setShowModal(true);
        document.body.style.overflow = 'hidden';
    };

    const closeModal = () => {
        if (submitting) return;
        setShowModal(false);
        document.body.style.overflow = 'auto';
        setFormData({ name: '', phone: '', email: '', message: '' });
        setFormErrors({});
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (formErrors[name]) {
            setFormErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    const validateForm = () => {
        const errors = {};
        if (!formData.name.trim()) errors.name = 'Name is required';
        if (!formData.phone.trim()) {
            errors.phone = 'Phone number is required';
        } else if (!/^[0-9+\-\s()]{10,15}$/.test(formData.phone.trim())) {
            errors.phone = 'Please enter a valid phone number';
        }
        if (!formData.email.trim()) {
            errors.email = 'Email is required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
            errors.email = 'Please enter a valid email address';
        }
        if (!formData.message.trim()) errors.message = 'Message is required';
        return errors;
    };

    const showToastMessage = (type, message) => {
        setToastType(type);
        setToastMessage(message);
        setShowToast(true);
        setTimeout(() => setShowToast(false), 5000);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const errors = validateForm();
        if (Object.keys(errors).length > 0) {
            setFormErrors(errors);
            return;
        }

        setSubmitting(true);
        try {
            const response = await fetch(`${BASE_URL}/package-queries`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                },
                body: JSON.stringify({
                    package_name: packageData?.title || 'N/A',
                    name: formData.name.trim(),
                    phone: formData.phone.trim(),
                    email: formData.email.trim(),
                    message: formData.message.trim(),
                }),
            });

            const result = await response.json().catch(() => ({}));

            if (response.status === 429) {
                throw new Error('Too many requests. Please wait a minute and try again.');
            }
            if (!response.ok || result.status === false) {
                const firstError = result.errors ? Object.values(result.errors)[0]?.[0] : null;
                throw new Error(firstError || result.message || 'Something went wrong. Please try again.');
            }

            setSubmitting(false);
            closeModal();
            showToastMessage('success', '✅ Your query has been submitted successfully! We will contact you soon.');
        } catch (error) {
            console.error('Error submitting form:', error);
            showToastMessage('error', `❌ ${error.message || 'Something went wrong. Please try again.'}`);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div style={{ backgroundColor: '#f8f9fa', minHeight: '100vh' }}>
                <Header />
                <div className="d-flex justify-content-center align-items-center" style={{ height: '80vh' }}>
                    <div className="text-center">
                        <div className="spinner-border" role="status" style={{ width: '3rem', height: '3rem', color: brandColor }}>
                            <span className="visually-hidden">Loading...</span>
                        </div>
                        <p className="mt-3 text-muted">Loading package details...</p>
                    </div>
                </div>
                <Footer />
            </div>
        );
    }

    if (!packageData) {
        return (
            <div style={{ backgroundColor: '#f8f9fa', minHeight: '100vh' }}>
                <Header />
                <div className="d-flex justify-content-center align-items-center" style={{ height: '80vh' }}>
                    <div className="text-center">
                        <i className="bi bi-exclamation-triangle-fill text-warning" style={{ fontSize: '4rem' }}></i>
                        <h3 className="mt-3">Package not found!</h3>
                        <p className="text-muted">The investment package you're looking for doesn't exist.</p>
                        <a href="/investment" className="btn mt-3" style={{ backgroundColor: brandColor, color: 'white', border: 'none' }}>
                            <i className="bi bi-arrow-left me-2"></i>Back to Investments
                        </a>
                    </div>
                </div>
                <Footer />
            </div>
        );
    }

    // ✅ Offers array (safe fallback)
    const offersList = Array.isArray(packageData.offers) ? packageData.offers : [];

    // ✅ সব package (Villa সহ) — Share Price, তারপর Full Payment, তারপর Installment
    const hasDiscount = Number(packageData.discount) > 0;
    const hasInstallment = Number(packageData.installment_value) > 0;

    const priceRows = [
        { label: 'Share Price', value: packageData.price, ...PRICE_COLORS.orange },
        hasDiscount && { label: 'Full Payment', value: packageData.discount, ...PRICE_COLORS.green },
        hasInstallment && { label: 'Installment Value', value: packageData.installment_value, ...PRICE_COLORS.green },
    ].filter(Boolean);

    return (
        <div style={{ backgroundColor: '#f8f9fa' }}>
            <Header />

            {/* Toast Message */}
            {showToast && (
                <div className="position-fixed top-0 start-50 translate-middle-x mt-4" style={{ zIndex: 9999, width: '90%', maxWidth: '500px' }}>
                    <div className={`alert shadow-lg border-0 d-flex align-items-center gap-3 animate__animated animate__fadeInDown`}
                        style={{
                            backgroundColor: toastType === 'success' ? '#d4edda' : '#f8d7da',
                            color: toastType === 'success' ? '#155724' : '#721c24',
                            borderLeft: `4px solid ${toastType === 'success' ? '#28a745' : '#dc3545'}`,
                            padding: '16px 20px',
                            borderRadius: '12px'
                        }}>
                        <div className="flex-shrink-0">
                            {toastType === 'success' ? (
                                <i className="bi bi-check-circle-fill" style={{ fontSize: '24px', color: '#28a745' }}></i>
                            ) : (
                                <i className="bi bi-exclamation-circle-fill" style={{ fontSize: '24px', color: '#dc3545' }}></i>
                            )}
                        </div>
                        <div className="flex-grow-1">
                            <p className="mb-0 fw-medium" style={{ fontSize: '0.95rem' }}>{toastMessage}</p>
                        </div>
                        <button
                            onClick={() => setShowToast(false)}
                            className="btn-close"
                            style={{ fontSize: '12px' }}
                        ></button>
                    </div>
                </div>
            )}

            {/* Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={closeModal}>
                    <div className="modal-container" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h5 className="modal-title fw-bold" style={{ color: brandColor }}>
                                <i className="bi bi-question-circle-fill me-2" style={{ color: brandColor }}></i>
                                Query About Package
                            </h5>
                            <button type="button" className="btn-close" onClick={closeModal} disabled={submitting}></button>
                        </div>
                        <div className="modal-body">
                            <div className="mb-3">
                                <div className="bg-light p-2 rounded-3">
                                    <small className="text-muted">Package</small>
                                    <p className="fw-bold mb-0" style={{ color: brandColor }}>{packageData.title}</p>
                                </div>
                            </div>

                            <form onSubmit={handleSubmit} noValidate>
                                <div className="mb-3">
                                    <label className="form-label fw-medium" style={{ fontSize: '0.9rem' }}>
                                        <i className="bi bi-person me-1"></i>Your Name <span className="text-danger">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        className={`form-control ${formErrors.name ? 'is-invalid' : ''}`}
                                        name="name"
                                        placeholder="Enter your full name"
                                        value={formData.name}
                                        onChange={handleInputChange}
                                        style={{ borderRadius: '8px', padding: '10px 14px' }}
                                    />
                                    {formErrors.name && <div className="invalid-feedback">{formErrors.name}</div>}
                                </div>

                                <div className="mb-3">
                                    <label className="form-label fw-medium" style={{ fontSize: '0.9rem' }}>
                                        <i className="bi bi-phone me-1"></i>Your Phone <span className="text-danger">*</span>
                                    </label>
                                    <input
                                        type="tel"
                                        className={`form-control ${formErrors.phone ? 'is-invalid' : ''}`}
                                        name="phone"
                                        placeholder="Enter your phone number"
                                        value={formData.phone}
                                        onChange={handleInputChange}
                                        style={{ borderRadius: '8px', padding: '10px 14px' }}
                                    />
                                    {formErrors.phone && <div className="invalid-feedback">{formErrors.phone}</div>}
                                </div>

                                <div className="mb-3">
                                    <label className="form-label fw-medium" style={{ fontSize: '0.9rem' }}>
                                        <i className="bi bi-envelope me-1"></i>Email Address <span className="text-danger">*</span>
                                    </label>
                                    <input
                                        type="email"
                                        className={`form-control ${formErrors.email ? 'is-invalid' : ''}`}
                                        name="email"
                                        placeholder="Enter your email address"
                                        value={formData.email}
                                        onChange={handleInputChange}
                                        style={{ borderRadius: '8px', padding: '10px 14px' }}
                                    />
                                    {formErrors.email && <div className="invalid-feedback">{formErrors.email}</div>}
                                </div>

                                <div className="mb-3">
                                    <label className="form-label fw-medium" style={{ fontSize: '0.9rem' }}>
                                        <i className="bi bi-chat-dots me-1"></i>Message <span className="text-danger">*</span>
                                    </label>
                                    <textarea
                                        className={`form-control ${formErrors.message ? 'is-invalid' : ''}`}
                                        name="message"
                                        rows="3"
                                        placeholder="Write your message or query..."
                                        value={formData.message}
                                        onChange={handleInputChange}
                                        style={{ borderRadius: '8px', padding: '10px 14px', resize: 'vertical' }}
                                    />
                                    {formErrors.message && <div className="invalid-feedback">{formErrors.message}</div>}
                                </div>

                                <div className="d-flex gap-2 mt-4">
                                    <button
                                        type="button"
                                        className="btn w-50"
                                        onClick={closeModal}
                                        disabled={submitting}
                                        style={{
                                            backgroundColor: '#e9ecef',
                                            color: '#333',
                                            borderRadius: '8px',
                                            padding: '10px',
                                            fontWeight: '500'
                                        }}
                                    >Cancel</button>
                                    <button
                                        type="submit"
                                        className="btn w-50 text-white"
                                        disabled={submitting}
                                        style={{
                                            backgroundColor: brandColor,
                                            borderRadius: '8px',
                                            padding: '10px',
                                            fontWeight: '500',
                                            transition: 'all 0.3s ease',
                                            opacity: submitting ? 0.75 : 1
                                        }}
                                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#3d1f0a'}
                                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = brandColor}
                                    >
                                        {submitting ? (
                                            <><span className="spinner-border spinner-border-sm me-2"></span>Submitting...</>
                                        ) : (
                                            <><i className="bi bi-send me-2"></i>Submit Query</>
                                        )}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Image Slider Section */}
            <div className="position-relative pd-hero" style={{ overflow: 'hidden', marginTop: '0', paddingTop: '0' }}>
                <div className="position-relative h-100 w-100">
                    {/* সবসময় brand gradient পেছনে — ছবি না এলেও ফাঁকা দেখাবে না */}
                    <div
                        className="position-absolute w-100 h-100"
                        style={{ background: `linear-gradient(135deg, ${brandColor} 0%, #3d1f0a 100%)` }}
                    />

                    {images.map((src, index) => (
                        <img
                            key={src}
                            src={src}
                            alt={`${packageData.title} ${index + 1}`}
                            className="position-absolute w-100 h-100 pd-hero-img"
                            loading={index === 0 ? 'eager' : 'lazy'}
                            style={{
                                opacity: currentImageIndex === index ? 1 : 0,
                                zIndex: currentImageIndex === index ? 1 : 0
                            }}
                            onError={() => setBrokenImages((prev) => ({ ...prev, [src]: true }))}
                        />
                    ))}

                    <div className="position-absolute w-100 h-100" style={{
                        background: 'linear-gradient(to bottom, rgba(0,0,0,0.3), rgba(0,0,0,0.6))',
                        zIndex: 2
                    }} />

                    <div className="position-absolute w-100 h-100 d-flex align-items-center justify-content-center" style={{ zIndex: 3 }}>
                        <div className="text-center text-white px-4">
                            <h6 className="text-uppercase mb-3" style={{ letterSpacing: '3px', fontWeight: '300', marginTop: '0', color: '#f6eee9' }}>
                                Investment Tier
                            </h6>
                            <h1 className="fw-bold mb-4 animate-title" style={{
                                textShadow: '2px 2px 4px rgba(0,0,0,0.5)',
                                fontSize: 'clamp(2rem, 8vw, 4rem)',
                                marginTop: '0'
                            }}>
                                {packageData.title}
                            </h1>
                            <div className="d-flex gap-2 justify-content-center flex-wrap">
                                <span className="badge px-3 py-2 rounded-pill shadow-sm" style={{ backgroundColor: brandColor, color: 'white' }}>
                                    <i className="bi bi-shield-check me-1"></i>Verified Asset
                                </span>
                                {packageData.is_popular == 1 && (
                                    <span className="badge bg-danger px-3 py-2 rounded-pill shadow-sm">
                                        <i className="bi bi-fire me-1"></i>Popular
                                    </span>
                                )}
                                {isSoldOut && (
                                    <span className="badge bg-secondary px-3 py-2 rounded-pill shadow-sm">
                                        <i className="bi bi-lock me-1"></i>Sold Out
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    {images.length > 1 && (
                        <>
                            <button
                                onClick={prevImage}
                                aria-label="Previous image"
                                className="position-absolute top-50 start-0 translate-middle-y btn btn-light rounded-circle shadow-lg"
                                style={{
                                    zIndex: 4,
                                    width: '40px',
                                    height: '40px',
                                    marginLeft: '10px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    transition: 'all 0.3s ease',
                                    backgroundColor: 'rgba(255,255,255,0.9)'
                                }}
                            >
                                <i className="bi bi-chevron-left fs-5"></i>
                            </button>
                            <button
                                onClick={nextImage}
                                aria-label="Next image"
                                className="position-absolute top-50 end-0 translate-middle-y btn btn-light rounded-circle shadow-lg"
                                style={{
                                    zIndex: 4,
                                    width: '40px',
                                    height: '40px',
                                    marginRight: '10px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    transition: 'all 0.3s ease',
                                    backgroundColor: 'rgba(255,255,255,0.9)'
                                }}
                            >
                                <i className="bi bi-chevron-right fs-5"></i>
                            </button>

                            <div className="position-absolute bottom-0 start-50 translate-middle-x mb-4 d-flex gap-2" style={{ zIndex: 4 }}>
                                {images.map((_, index) => (
                                    <button
                                        key={index}
                                        aria-label={`Show image ${index + 1}`}
                                        onClick={() => setCurrentImageIndex(index)}
                                        className="border-0 p-0"
                                        style={{
                                            width: currentImageIndex === index ? '22px' : '8px',
                                            height: '8px',
                                            borderRadius: '999px',
                                            backgroundColor: currentImageIndex === index ? '#fff' : 'rgba(255,255,255,0.5)',
                                            transition: 'all 0.3s ease',
                                            cursor: 'pointer'
                                        }}
                                    />
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Main Package Section */}
            <div className="container py-4 py-md-5">
                <div className="row g-3 g-md-4 align-items-stretch">
                    {/* ============ LEFT CARD ============ */}
                    <div className="col-12 col-lg-6">
                        <div className="h-100 p-4 p-md-5 text-white rounded-4 shadow-lg d-flex flex-column justify-content-center"
                            style={{ background: `linear-gradient(135deg, ${brandColor} 0%, #3d1f0a 100%)` }}>
                            <h6 className="text-uppercase opacity-75 mb-2 mb-md-3" style={{ letterSpacing: '1px', fontSize: '0.8rem' }}>Investment Opportunity</h6>

                            {/* Package name */}
                            <div
                                className="mb-3 mb-md-4 pb-3"
                                style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.2)' }}
                            >
                                <small
                                    className="text-uppercase text-white-50 d-block mb-1"
                                    style={{ letterSpacing: '2px', fontSize: '0.72rem' }}
                                >
                                    <i className="bi bi-gem me-1"></i>Package
                                </small>
                                <div className="d-flex align-items-center flex-wrap gap-2">
                                    <h2
                                        className="fw-bold mb-0 text-uppercase"
                                        style={{ fontSize: 'clamp(1.4rem, 4.5vw, 2.2rem)', letterSpacing: '1px' }}
                                    >
                                        {packageData.title}
                                    </h2>
                                    {isSoldOut && (
                                        <span className="badge bg-danger px-3 py-2 rounded-pill" style={{ fontSize: '0.8rem' }}>
                                            SOLD OUT
                                        </span>
                                    )}
                                </div>
                            </div>

                            <h1 className="fw-bold mb-3 mb-md-4" style={{ fontSize: 'clamp(1.5rem, 5vw, 2.5rem)' }}>Investment Package</h1>

                            {/* ✅ Price list */}
                            <PriceList rows={priceRows} dark />
                        </div>
                    </div>

                    {/* ============ RIGHT CARD ============ */}
                    <div className="col-12 col-lg-6">
                        <div className="card border-0 shadow-sm p-3 p-md-4 h-100 rounded-4">
                            <h2 className="fw-bold mb-3 mb-md-4 border-bottom pb-2" style={{ fontSize: 'clamp(1.2rem, 4vw, 1.5rem)', color: brandColor }}>
                                <i className="bi bi-info-circle-fill me-2" style={{ color: brandColor }}></i>
                                Package Summary
                            </h2>

                            {/* ✅ Price list */}
                            <div className="mb-3 mb-md-4">
                                <PriceList rows={priceRows} />
                            </div>

                            <div className="bg-light p-3 p-md-4 rounded-4 mb-3 mb-md-4">
                                <div className="d-flex justify-content-between gap-3 mb-3 border-bottom pb-2">
                                    <span className="text-secondary" style={{ fontSize: 'clamp(0.8rem, 3vw, 0.9rem)' }}>
                                        <i className="bi bi-geo-fill me-2"></i>Land Ownership (Your proportinate share of the resort)
                                    </span>
                                    <span className="fw-bold text-nowrap" style={{ fontSize: 'clamp(0.8rem, 3vw, 0.9rem)' }}>{packageData.land}</span>
                                </div>

                                <div className="d-flex justify-content-between gap-3">
                                    <span className="text-secondary" style={{ fontSize: 'clamp(0.8rem, 3vw, 0.9rem)' }}>
                                        <i className="bi bi-aspect-ratio me-2"></i>Room Size (built up accommadation area)
                                    </span>
                                    <span className="fw-bold text-nowrap" style={{ fontSize: 'clamp(0.8rem, 3vw, 0.9rem)' }}>{packageData.total_size}</span>
                                </div>
                            </div>

                            {/* Offers */}
                            {offersList.length > 0 ? (
                                <div className="mb-3 mb-md-4">
                                    <div className="d-flex align-items-center mb-2">
                                        <span className="badge me-2" style={{
                                            backgroundColor: `${brandColor}15`,
                                            color: brandColor,
                                            fontSize: '0.7rem',
                                            padding: '4px 10px',
                                            borderRadius: '20px'
                                        }}>
                                            <i className="bi bi-gift-fill me-1"></i>OFFERS
                                        </span>
                                    </div>
                                    <ul className="list-unstyled mb-0">
                                        {offersList.map((offer, idx) => (
                                            <li
                                                key={offer.id ?? idx}
                                                className="d-flex align-items-start mb-2"
                                                style={{ fontSize: 'clamp(0.82rem, 3vw, 0.92rem)' }}
                                            >
                                                <i
                                                    className="bi bi-check-circle-fill me-2 mt-1 flex-shrink-0"
                                                    style={{ color: brandColor, fontSize: '0.85rem' }}
                                                ></i>
                                                <span className="text-dark" style={{ lineHeight: 1.5 }}>
                                                    {offer.offer || offer.title || `Offer ${idx + 1}`}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ) : packageData.description ? (
                                <p className="text-muted mb-3 mb-md-4" style={{ textAlign: 'justify', fontSize: 'clamp(0.8rem, 3vw, 0.9rem)', whiteSpace: 'pre-line' }}>
                                    <i className="bi bi-chat-quote me-2"></i>
                                    {packageData.description}
                                </p>
                            ) : null}

                            {/* বাটন দুটো পাশাপাশি */}
                            <div className="d-flex gap-2 mt-auto">
                                <a
                                    href="tel:01768712230"
                                    className="btn text-white w-50 py-2 py-md-3 rounded-pill fw-bold shadow d-flex align-items-center justify-content-center gap-2"
                                    style={{
                                        textDecoration: 'none',
                                        transition: 'all 0.3s ease',
                                        fontSize: 'clamp(0.8rem, 3vw, 0.95rem)',
                                        backgroundColor: brandColor,
                                        border: 'none'
                                    }}
                                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#3d1f0a'}
                                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = brandColor}
                                >
                                    <i className="bi bi-telephone-fill"></i>
                                    CALL NOW
                                </a>

                                <button
                                    onClick={openModal}
                                    className="btn text-white w-50 py-2 py-md-3 rounded-pill fw-bold shadow d-flex align-items-center justify-content-center gap-2"
                                    style={{
                                        textDecoration: 'none',
                                        transition: 'all 0.3s ease',
                                        fontSize: 'clamp(0.8rem, 3vw, 0.95rem)',
                                        backgroundColor: brandColor,
                                        border: 'none'
                                    }}
                                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#3d1f0a'}
                                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = brandColor}
                                >
                                    <i className="bi bi-question-circle-fill"></i>
                                    QUERY
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ============ ✅ RESORT LOCATION ============ */}
                <div className="mt-4 mt-md-5 pt-3 pt-md-4">
                    <div className="text-center mb-4">
                        <span
                            className="badge px-3 py-2 mb-2 text-uppercase"
                            style={{
                                fontSize: '0.7rem',
                                background: `linear-gradient(135deg, ${brandColor} 0%, #3d1f0a 100%)`,
                                color: 'white'
                            }}
                        >
                            <i className="bi bi-geo-alt-fill me-1"></i>Where You Invest
                        </span>
                        <h2 className="fw-bold" style={{ fontSize: 'clamp(1.5rem, 5vw, 2.5rem)', color: brandColor }}>
                            Resort Location
                        </h2>
                    </div>

                    <div className="row g-3 g-md-4 align-items-stretch">
                        {/* Info card */}
                        <div className="col-12 col-lg-4">
                            <div className="h-100 p-4 p-md-5 text-white rounded-4 shadow-lg d-flex flex-column"
                                style={{ background: `linear-gradient(135deg, ${brandColor} 0%, #3d1f0a 100%)` }}>
                                <div className="pd-loc-icon mb-3">
                                    <i className="bi bi-geo-alt-fill"></i>
                                </div>

                                <small className="text-uppercase text-white-50 d-block mb-1" style={{ letterSpacing: '2px', fontSize: '0.72rem' }}>
                                    Our Resort
                                </small>
                                <h3 className="fw-bold mb-3" style={{ fontSize: 'clamp(1.2rem, 4vw, 1.5rem)' }}>
                                    {RESORT_LOCATION.name}
                                </h3>

                                {/* ✅ Address */}
                                <address className="pd-loc-address mb-3">
                                    <i className="bi bi-pin-map-fill"></i>
                                    <span>
                                        {RESORT_LOCATION.addressLines.map((line, i) => (
                                            <span key={i} className="d-block">{line}</span>
                                        ))}
                                    </span>
                                </address>
                            </div>
                        </div>

                        {/* Map */}
                        <div className="col-12 col-lg-8">
                            <div className="pd-map-wrap rounded-4 shadow-sm overflow-hidden h-100">
                                <iframe
                                    title="Akashbari Resort Location"
                                    src={MAP_EMBED_URL}
                                    loading="lazy"
                                    referrerPolicy="no-referrer-when-downgrade"
                                    allowFullScreen
                                ></iframe>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Benefits Section */}
                {!loading && benefitsData && benefitsData.benefits && benefitsData.benefits.length > 0 && (
                    <div className="mt-4 mt-md-5 pt-3 pt-md-5">
                        <div className="text-center mb-4 mb-md-5">
                            <span
                                className="badge px-3 py-2 mb-2 text-uppercase"
                                style={{
                                    fontSize: '0.7rem',
                                    background: `linear-gradient(135deg, ${brandColor} 0%, #3d1f0a 100%)`,
                                    color: 'white'
                                }}
                            >
                                <i className="bi bi-gift me-1"></i>Exclusive Rewards
                            </span>
                            <h2 className="fw-bold" style={{ fontSize: 'clamp(1.5rem, 5vw, 2.5rem)', color: brandColor }}>{benefitsData.title}</h2>
                            <p className="text-muted mx-auto px-3" style={{ maxWidth: '700px', fontSize: 'clamp(0.8rem, 3vw, 1rem)' }}>{benefitsData.subtitle}</p>
                        </div>

                        <div className="row g-2 g-md-3">
                            {benefitsData.benefits.map((benefit, index) => (
                                <div className={index === benefitsData.benefits.length - 1 ? "col-12" : "col-12 col-md-6"} key={index}>
                                    <div className="p-3 p-md-4 bg-white rounded-4 border shadow-sm h-100 d-flex gap-2 gap-md-3 hover-shadow transition-all" style={{ borderColor: `${brandColor}30` }}>
                                        <div className="flex-shrink-0">
                                            <div className="text-white rounded-circle d-flex align-items-center justify-content-center"
                                                style={{
                                                    width: '35px',
                                                    height: '35px',
                                                    fontWeight: 'bold',
                                                    fontSize: '0.9rem',
                                                    background: `linear-gradient(135deg, ${brandColor} 0%, #3d1f0a 100%)`
                                                }}>
                                                {index + 1}
                                            </div>
                                        </div>
                                        <div>
                                            <span className="text-dark fw-medium" style={{ fontSize: 'clamp(0.8rem, 3.5vw, 0.95rem)' }}>{benefit}</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            <Faqpage />

            <Terms />

            <Footer />

            <style>{`
                * { margin: 0; padding: 0; box-sizing: border-box; }

                /* ✅ Hero image slider */
                .pd-hero { height: 60vh; min-height: 320px; }
                .pd-hero-img {
                    inset: 0;
                    object-fit: cover;
                    object-position: center;
                    transition: opacity 0.8s ease-in-out;
                }
                @media (max-width: 576px) { .pd-hero { height: 45vh; min-height: 260px; } }

                .hover-shadow:hover { transform: translateY(-5px); box-shadow: 0 10px 20px rgba(0,0,0,0.1) !important; }
                .transition-all { transition: all 0.3s ease; }
                .animate-title { animation: fadeInUp 1s ease-out; }
                @keyframes fadeInUp {
                    from { opacity: 0; transform: translateY(30px); }
                    to { opacity: 1; transform: translateY(0); }
                }

                /* ✅ Price list */
                .price-list { display: flex; flex-direction: column; }
                .price-row {
                    display: flex;
                    justify-content: space-between;
                    align-items: baseline;
                    gap: 16px;
                    padding: 9px 0;
                }
                .price-label {
                    color: #6c757d;
                    font-size: clamp(0.9rem, 3vw, 1rem);
                    font-weight: 500;
                }
                .price-value {
                    font-weight: 700;
                    font-size: clamp(1rem, 3.5vw, 1.15rem);
                    white-space: nowrap;
                    font-variant-numeric: tabular-nums;
                }
                .price-list-dark .price-row {
                    padding: 12px 0;
                    border-bottom: 1px solid rgba(255, 255, 255, 0.12);
                }
                .price-list-dark .price-row:last-child { border-bottom: none; }
                .price-list-dark .price-label { color: rgba(255, 255, 255, 0.75); }
                .price-list-dark .price-value { font-size: clamp(1.1rem, 4vw, 1.5rem); }

                /* ✅ Resort Location */
                .pd-loc-icon {
                    width: 56px;
                    height: 56px;
                    border-radius: 16px;
                    background: rgba(255, 255, 255, 0.14);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 1.6rem;
                }
                .pd-loc-address {
                    display: flex;
                    align-items: flex-start;
                    gap: 10px;
                    margin: 0;
                    font-style: normal;
                    color: rgba(255, 255, 255, 0.85);
                    font-size: 0.92rem;
                    line-height: 1.6;
                }
                .pd-loc-address i {
                    color: #FFB25B;
                    font-size: 1rem;
                    margin-top: 3px;
                    flex-shrink: 0;
                }

                .pd-map-wrap {
                    position: relative;
                    min-height: 380px;
                    background: #eee;
                    border: 1px solid ${brandColor}20;
                }
                .pd-map-wrap iframe {
                    position: absolute;
                    inset: 0;
                    width: 100%;
                    height: 100%;
                    border: 0;
                }

                .modal-overlay {
                    position: fixed; top: 0; left: 0; width: 100%; height: 100%;
                    background: rgba(0, 0, 0, 0.6); backdrop-filter: blur(4px);
                    display: flex; align-items: center; justify-content: center;
                    z-index: 9998; animation: fadeIn 0.3s ease; padding: 20px;
                }
                .modal-container {
                    background: white; border-radius: 16px; max-width: 600px; width: 100%;
                    max-height: 90vh; overflow-y: auto; animation: slideUp 0.3s ease;
                    box-shadow: 0 20px 60px rgba(0,0,0,0.3);
                }
                .modal-header {
                    padding: 20px 24px 16px; border-bottom: 1px solid #e9ecef;
                    display: flex; justify-content: space-between; align-items: center;
                    position: sticky; top: 0; background: white;
                    border-radius: 16px 16px 0 0; z-index: 1;
                }
                .modal-title { font-size: 1.1rem; margin: 0; }
                .modal-body { padding: 20px 24px 24px; }
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                @keyframes slideUp {
                    from { opacity: 0; transform: translateY(30px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                @keyframes fadeInDown {
                    from { opacity: 0; transform: translateY(-20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate__fadeInDown { animation: fadeInDown 0.5s ease; }
                body { margin: 0; padding: 0; }
                @media (max-width: 991px) {
                    .pd-map-wrap { min-height: 320px; }
                }
                @media (max-width: 768px) {
                    button { cursor: pointer !important; -webkit-tap-highlight-color: transparent; }
                    .btn, button { touch-action: manipulation; }
                    .modal-container { margin: 10px; border-radius: 12px; }
                    .modal-header { padding: 16px 18px 12px; }
                    .modal-body { padding: 16px 18px 20px; }
                    .pd-map-wrap { min-height: 280px; }
                }
                ::-webkit-scrollbar { width: 8px; }
                ::-webkit-scrollbar-track { background: #f1f1f1; }
                ::-webkit-scrollbar-thumb { background: #888; border-radius: 4px; }
                ::-webkit-scrollbar-thumb:hover { background: #555; }
            `}</style>
        </div>
    );
};

export default PackageDetails;
