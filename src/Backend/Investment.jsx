import React, { useState, useEffect } from 'react';
import Header from './Header';
import Footer from './Footer';
import Sidebar from './Sidebar';

const API_BASE = (import.meta.env.VITE_BASE_URL || 'https://app.akashbariresort.com/api').replace(/\/+$/, '');
// ছবির domain = API domain থেকে "/api" বাদ
const STORAGE_BASE = API_BASE.replace(/\/api$/, '');
const BRAND_COLOR = '#5e2e10';

// Offline placeholder (via.placeholder.com বন্ধ হয়ে গেছে)
const NO_IMAGE =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="220"><rect width="100%" height="100%" fill="#f0f0f0"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="Arial" font-size="14" fill="#999">No Image</text></svg>');

// "investment_packages/x.jpg" → "https://app.akashbariresort.com/storage/investment_packages/x.jpg"
// blob:/data: (নতুন বাছাই করা ছবির preview) যেমন আছে তেমন থাকবে
const getImageUrl = (path) => {
    if (!path) return NO_IMAGE;
    const value = String(path).trim();
    if (/^(blob:|data:)/i.test(value)) return value;
    if (/^https?:\/\//i.test(value) && !/localhost|127\.0\.0\.1/i.test(value)) return value;
    const clean = value.replace(/^https?:\/*[^/]+/i, '').replace(/^\/+/, '').replace(/^storage\//, '').split('?')[0];
    return `${STORAGE_BASE}/storage/${clean}`;
};

// images array / JSON string / single string — সবভাবেই array বানায়
const toImageList = (images) => {
    if (!images) return [];
    if (Array.isArray(images)) return images.filter(Boolean);
    if (typeof images === 'string') {
        try {
            const parsed = JSON.parse(images);
            return Array.isArray(parsed) ? parsed.filter(Boolean) : [images];
        } catch {
            return [images];
        }
    }
    return [];
};

const isTrue = (v) => v === true || v === 1 || v === '1';

const Investment = ({ theme }) => {
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [deleteConfirm, setDeleteConfirm] = useState(null);
    const [authError, setAuthError] = useState(null);
    const itemsPerPage = 6;

    // Data state
    const [packages, setPackages] = useState([]);

    // Blank form helper (single source of truth)
    const getEmptyForm = () => ({
        id: '',
        title: '',
        price: '',
        share_price: '',
        discount: '',
        installment_value: '',
        land: '',
        building: '',
        total_size: '',
        description: '',
        images: [],
        imagePreview: [],
        is_popular: false,
        is_sold_out: false,
        offers: [], // each offer = { offer: '' }
    });

    const [formData, setFormData] = useState(getEmptyForm());
    const [isEditing, setIsEditing] = useState(false);

    // Get authentication headers
    const getAuthHeaders = () => ({
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
        'Role': localStorage.getItem('Role') || 'admin',
        'Accept': 'application/json'
    });

    const handleAuthFailure = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('Role');
        setAuthError("Session expired. Please login again.");
        setTimeout(() => window.location.href = '/login', 2000);
    };

    // Check authentication
    const checkAuth = () => {
        if (!localStorage.getItem('token')) {
            setAuthError("Please login to access this page");
            setTimeout(() => window.location.href = '/login', 2000);
            return false;
        }
        return true;
    };

    const revokeBlobs = (list) => {
        (list || []).forEach(url => {
            if (url && String(url).startsWith('blob:')) URL.revokeObjectURL(url);
        });
    };

    // 1. Fetch data with authentication
    const fetchPackages = async () => {
        if (!checkAuth()) return;

        try {
            setLoading(true);
            setAuthError(null);

            const response = await fetch(`${API_BASE}/get-investment`, {
                method: 'GET',
                headers: getAuthHeaders()
            });

            if (response.status === 401) return handleAuthFailure();

            const result = await response.json();
            if (result.status) {
                const list = Array.isArray(result.data) ? result.data : (result.data?.data || []);
                setPackages(list.map(pkg => ({ ...pkg, images: toImageList(pkg.images) })));
            } else {
                console.error("Failed to fetch:", result.message);
                setPackages([]);
            }
        } catch (error) {
            console.error("Fetch error:", error);
            setAuthError("Failed to fetch investment packages. Please try again.");
            setPackages([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPackages();
    }, []);

    // Handle image change
    const handleImageChange = (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;

        const tooBig = files.find(f => f.size > 10 * 1024 * 1024);
        if (tooBig) {
            alert(`"${tooBig.name}" is larger than 10MB.`);
            e.target.value = '';
            return;
        }

        revokeBlobs(formData.imagePreview);

        setFormData(prev => ({
            ...prev,
            images: files,
            imagePreview: files.map(file => URL.createObjectURL(file))
        }));
    };

    // ✅ Offer helpers (single field: offer)
    const addOffer = () => {
        setFormData(prev => ({ ...prev, offers: [...prev.offers, { offer: '' }] }));
    };

    const removeOffer = (index) => {
        setFormData(prev => ({ ...prev, offers: prev.offers.filter((_, i) => i !== index) }));
    };

    const updateOffer = (index, value) => {
        setFormData(prev => {
            const updated = [...prev.offers];
            updated[index] = { ...updated[index], offer: value };
            return { ...prev, offers: updated };
        });
    };

    // 2. Add and Edit handler
    const handleSave = async (e) => {
        e.preventDefault();

        if (!checkAuth()) return;

        if (!formData.title.trim()) {
            alert("Please enter package title");
            return;
        }
        if (!formData.price) {
            alert("Please enter package price");
            return;
        }

        const url = isEditing
            ? `${API_BASE}/edit-investment/${formData.id}`
            : `${API_BASE}/add-investment`;

        try {
            setSaving(true);
            const sendData = new FormData();

            sendData.append('title', formData.title.trim());
            sendData.append('price', formData.price);
            sendData.append('share_price', formData.share_price || '0');
            sendData.append('discount', formData.discount || '0');
            sendData.append('installment_value', formData.installment_value || '');
            sendData.append('land', formData.land || '0');
            sendData.append('building', formData.building || '0');
            sendData.append('total_size', formData.total_size || '0');
            sendData.append('description', formData.description || '');
            sendData.append('is_popular', formData.is_popular ? '1' : '0');
            sendData.append('is_sold_out', formData.is_sold_out ? '1' : '0');

            // ✅ Offers — only valid ones (offer field not empty)
            const cleanedOffers = formData.offers
                .filter(o => o.offer && o.offer.trim())
                .map(o => ({ offer: o.offer.trim() }));
            sendData.append('offers', JSON.stringify(cleanedOffers));

            (formData.images || []).forEach((image) => {
                sendData.append('images[]', image);
            });

            const response = await fetch(url, {
                method: 'POST',
                headers: getAuthHeaders(), // Content-Type দিচ্ছি না — browser নিজে সেট করবে
                body: sendData
            });

            if (response.status === 401) return handleAuthFailure();
            if (response.status === 413) {
                alert("Images are too large for the server upload limit.");
                return;
            }

            const result = await response.json();

            if (result.status) {
                // Response এর package দিয়ে সাথে সাথে card update — নতুন ছবি সাথে সাথে দেখাবে
                if (result.data?.id) {
                    const saved = { ...result.data, images: toImageList(result.data.images) };
                    setPackages(prev => {
                        const exists = prev.some(p => p.id === saved.id);
                        return exists ? prev.map(p => (p.id === saved.id ? saved : p)) : [saved, ...prev];
                    });
                }
                closeModal();
                fetchPackages();
                alert(isEditing ? "Package updated successfully!" : "Package added successfully!");
            } else {
                const firstError = result.errors ? Object.values(result.errors).flat()[0] : null;
                alert(firstError || result.message || result.error || "Validation Error");
            }

        } catch (error) {
            console.error("Save error:", error);
            alert("Server Error. Please try again.");
        } finally {
            setSaving(false);
        }
    };

    // 3. Delete handler
    const handleDelete = async (id) => {
        if (!checkAuth()) return;

        try {
            setSaving(true);

            const response = await fetch(`${API_BASE}/del-investment/${id}`, {
                method: 'DELETE',
                headers: getAuthHeaders()
            });

            if (response.status === 401) return handleAuthFailure();

            const result = await response.json();
            if (result.status) {
                setPackages(prev => prev.filter(p => p.id !== id));
                setDeleteConfirm(null);
                alert("Package deleted successfully!");
            } else {
                alert(result.message || "Delete failed");
            }
        } catch (error) {
            console.error("Delete error:", error);
            alert("Failed to delete package");
        } finally {
            setSaving(false);
        }
    };

    // Open modal for add/edit
    const openModal = (item = null) => {
        revokeBlobs(formData.imagePreview);

        if (item) {
            setFormData({
                id: item.id || '',
                title: item.title || '',
                price: item.price ? item.price.toString() : '',
                share_price: item.share_price ? item.share_price.toString() : '',
                discount: item.discount ? item.discount.toString() : '',
                installment_value: item.installment_value ? item.installment_value.toString() : '',
                land: item.land || '',
                building: item.building || '',
                total_size: item.total_size || '',
                description: item.description || '',
                images: [],
                // পুরনো ছবির path → পুরো URL (আগে শুধু path ছিল, তাই preview ভাঙা দেখাত)
                imagePreview: toImageList(item.images).map(getImageUrl),
                is_popular: isTrue(item.is_popular),
                is_sold_out: isTrue(item.is_sold_out),
                // ✅ Backend returns offers as [{id, offer, sort_order}]
                offers: Array.isArray(item.offers)
                    ? item.offers.map(o => ({ offer: o.offer || '' }))
                    : [],
            });
            setIsEditing(true);
        } else {
            setFormData(getEmptyForm());
            setIsEditing(false);
        }
        setShowModal(true);
    };

    // Close modal
    const closeModal = () => {
        revokeBlobs(formData.imagePreview);
        setShowModal(false);
        setFormData(getEmptyForm());
        setIsEditing(false);
    };

    // Filter and Pagination
    const filteredPackages = packages.filter(item =>
        item.title?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredPackages.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredPackages.length / itemsPerPage);

    // Statistics
    const totalPackages = packages.length;
    const popularPackages = packages.filter(item => isTrue(item.is_popular)).length;
    const soldOutPackages = packages.filter(item => isTrue(item.is_sold_out)).length;

    const currentTheme = theme || {
        isDarkMode,
        bg: isDarkMode ? '#0f0f1a' : '#f8f9fc',
        card: isDarkMode ? '#1a1a2e' : '#ffffff',
        text: isDarkMode ? '#e9ecef' : '#2c3e50',
        textLight: isDarkMode ? '#a0a0a0' : '#6c757d',
        border: isDarkMode ? '#2d2d3d' : '#e9ecef',
        primary: BRAND_COLOR,
        primaryGradient: `linear-gradient(135deg, ${BRAND_COLOR} 0%, ${BRAND_COLOR}dd 100%)`,
        danger: '#ef4444',
        success: '#10b981',
        warning: '#f59e0b'
    };
    const danger = currentTheme.danger || '#ef4444';
    const success = currentTheme.success || '#10b981';
    const gradient = currentTheme.primaryGradient || `linear-gradient(135deg, ${BRAND_COLOR} 0%, ${BRAND_COLOR}dd 100%)`;
    const textLight = currentTheme.textLight || '#6c757d';

    const styles = {
        container: { backgroundColor: currentTheme.bg, minHeight: '100vh', transition: 'all 0.3s ease' },
        mainContent: { flex: 1, overflowY: 'auto', padding: '30px' },
        pageHeader: { marginBottom: '30px' },
        pageTitle: {
            fontSize: '28px', fontWeight: '700', background: gradient,
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', marginBottom: '8px'
        },
        pageSubtitle: { color: textLight, fontSize: '14px' },
        alert: {
            padding: '12px 20px', backgroundColor: 'rgba(254, 112, 150, 0.15)',
            color: '#fe7096', borderRadius: '8px', marginBottom: '20px', fontWeight: '500'
        },
        statCards: {
            display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '20px', marginBottom: '30px'
        },
        statCard: {
            backgroundColor: currentTheme.card, borderRadius: '16px', padding: '20px',
            border: `1px solid ${currentTheme.border}`, transition: 'all 0.3s ease', cursor: 'pointer'
        },
        statIcon: {
            width: '50px', height: '50px', borderRadius: '12px', background: gradient,
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', marginBottom: '16px'
        },
        statValue: { fontSize: '28px', fontWeight: '700', color: currentTheme.text, marginBottom: '4px' },
        statLabel: { fontSize: '13px', color: textLight, fontWeight: '500' },
        toolbar: {
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            marginBottom: '24px', flexWrap: 'wrap', gap: '16px'
        },
        searchBox: {
            padding: '12px 20px', borderRadius: '12px', border: `1px solid ${currentTheme.border}`,
            backgroundColor: currentTheme.card, color: currentTheme.text, width: '100%', maxWidth: '300px',
            fontSize: '14px', outline: 'none', transition: 'all 0.3s'
        },
        addBtn: {
            background: gradient, color: 'white', border: 'none',
            padding: '12px 28px', borderRadius: '12px', cursor: 'pointer', fontSize: '14px',
            fontWeight: '600', transition: 'all 0.3s', display: 'flex', alignItems: 'center',
            gap: '8px', boxShadow: `0 4px 15px ${BRAND_COLOR}4D`
        },
        packagesGrid: {
            display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(350px, 100%), 1fr))',
            gap: '24px', marginBottom: '30px'
        },
        packageCard: {
            backgroundColor: currentTheme.card, borderRadius: '20px', overflow: 'hidden',
            border: `1px solid ${currentTheme.border}`, transition: 'all 0.3s ease', position: 'relative'
        },
        cardHeader: {
            padding: '20px', borderBottom: `1px solid ${currentTheme.border}`,
            background: gradient, color: 'white'
        },
        packageTitle: { fontSize: '20px', fontWeight: '700', marginBottom: 0 },
        cardBody: { padding: '20px' },
        infoRow: {
            display: 'flex', justifyContent: 'space-between', marginBottom: '12px',
            paddingBottom: '12px', borderBottom: `1px solid ${currentTheme.border}`
        },
        infoLabel: { fontSize: '13px', color: textLight, fontWeight: '500' },
        infoValue: { fontSize: '14px', fontWeight: '600', color: currentTheme.text },
        description: {
            fontSize: '13px', color: textLight, lineHeight: '1.5',
            marginTop: '12px', marginBottom: '16px', whiteSpace: 'pre-line'
        },
        cardActions: {
            display: 'flex', gap: '10px', marginTop: '16px',
            paddingTop: '16px', borderTop: `1px solid ${currentTheme.border}`
        },
        actionBtn: {
            flex: 1, padding: '8px', borderRadius: '10px', border: 'none', cursor: 'pointer',
            transition: 'all 0.3s', fontSize: '13px', fontWeight: '500',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'
        },
        editBtn: { backgroundColor: `${BRAND_COLOR}15`, color: BRAND_COLOR },
        deleteBtn: { backgroundColor: `${danger}20`, color: danger },
        statusBadge: {
            position: 'absolute', top: '16px', padding: '4px 12px', color: 'white',
            borderRadius: '20px', fontSize: '11px', fontWeight: '600', zIndex: 1
        },
        photoCount: {
            position: 'absolute', right: '10px', bottom: '10px', zIndex: 1,
            backgroundColor: 'rgba(0,0,0,0.6)', color: '#fff', fontSize: '11px', fontWeight: 600,
            padding: '3px 9px', borderRadius: '999px'
        },
        pagination: {
            display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', marginTop: '20px'
        },
        pageBtn: {
            width: '40px', height: '40px', borderRadius: '10px', border: `1px solid ${currentTheme.border}`,
            backgroundColor: currentTheme.card, color: currentTheme.text, cursor: 'pointer',
            transition: 'all 0.3s', display: 'flex', alignItems: 'center', justifyContent: 'center'
        },
        activePage: { background: gradient, color: 'white', border: 'none' },
        emptyState: { textAlign: 'center', padding: '60px', color: textLight },
        loadingSpinner: { textAlign: 'center', padding: '60px', color: textLight },
        modalOverlay: {
            position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 2000, backdropFilter: 'blur(8px)', padding: '16px'
        },
        modal: {
            backgroundColor: currentTheme.card, color: currentTheme.text, borderRadius: '24px', width: '700px',
            maxWidth: '100%', maxHeight: '90vh', overflowY: 'auto'
        },
        modalHeader: {
            padding: '24px', borderBottom: `1px solid ${currentTheme.border}`,
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            position: 'sticky', top: 0, backgroundColor: currentTheme.card, zIndex: 1
        },
        modalBody: { padding: '24px' },
        modalFooter: {
            padding: '20px 24px', borderTop: `1px solid ${currentTheme.border}`,
            display: 'flex', justifyContent: 'flex-end', gap: '12px'
        },
        input: {
            width: '100%', padding: '10px 14px', borderRadius: '10px',
            border: `1px solid ${currentTheme.border}`, backgroundColor: currentTheme.bg,
            color: currentTheme.text, fontSize: '14px', outline: 'none', transition: 'all 0.3s'
        },
        label: {
            display: 'block', marginBottom: '8px', fontWeight: '600',
            fontSize: '13px', color: currentTheme.text
        },
        buttonDisabled: { opacity: 0.7, cursor: 'not-allowed' }
    };

    const formatPrice = (price) => {
        if (!price) return 'N/A';
        return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    };

    // ছবি load না হলে একবার placeholder বসাও (বারবার চেষ্টা করবে না)
    const onImgError = (e) => {
        e.currentTarget.onerror = null;
        e.currentTarget.src = NO_IMAGE;
    };

    return (
        <div style={styles.container}>
            <style>
                {`
                    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                    @keyframes slideUp { from { transform: translateY(30px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
                    .stat-card:hover { transform: translateY(-4px); box-shadow: 0 8px 25px ${BRAND_COLOR}26; }
                    .package-card:hover { transform: translateY(-6px); box-shadow: 0 12px 35px ${BRAND_COLOR}33; }
                    .inv-btn:hover:not(:disabled) { transform: translateY(-2px); }
                    .search-box:focus { border-color: ${BRAND_COLOR}; box-shadow: 0 0 0 3px ${BRAND_COLOR}1A; }
                    .package-card { animation: slideUp 0.3s ease; }
                    @media (max-width: 576px) { .inv-main { padding: 16px !important; } }
                `}
            </style>

            <div className="d-flex" style={{ height: '100vh', overflow: 'hidden' }}>
                <Sidebar theme={currentTheme} isCollapsed={isCollapsed} />
                <div className="flex-grow-1 d-flex flex-column" style={{ minWidth: 0 }}>
                    <Header
                        theme={currentTheme}
                        isDarkMode={isDarkMode}
                        toggleDarkMode={() => setIsDarkMode(!isDarkMode)}
                        toggleSidebar={() => setIsCollapsed(!isCollapsed)}
                    />

                    <div style={styles.mainContent} className="inv-main">
                        <div style={styles.pageHeader}>
                            <h1 style={styles.pageTitle}>Investment Packages</h1>
                            <p style={styles.pageSubtitle}>Manage your premium investment opportunities</p>
                        </div>

                        {authError && (
                            <div style={styles.alert}>
                                <i className="bi bi-exclamation-triangle-fill me-2"></i>
                                {authError}
                            </div>
                        )}

                        <div style={styles.statCards}>
                            <div className="stat-card" style={styles.statCard}>
                                <div style={styles.statIcon}>🏘️</div>
                                <div style={styles.statValue}>{totalPackages}</div>
                                <div style={styles.statLabel}>Total Packages</div>
                            </div>
                            <div className="stat-card" style={styles.statCard}>
                                <div style={styles.statIcon}>⭐</div>
                                <div style={styles.statValue}>{popularPackages}</div>
                                <div style={styles.statLabel}>Popular Packages</div>
                            </div>
                            <div className="stat-card" style={styles.statCard}>
                                <div style={styles.statIcon}>🔴</div>
                                <div style={styles.statValue}>{soldOutPackages}</div>
                                <div style={styles.statLabel}>Sold Out</div>
                            </div>
                        </div>

                        <div style={styles.toolbar}>
                            <input
                                type="text"
                                placeholder="🔍 Search by title..."
                                style={styles.searchBox}
                                className="search-box"
                                value={searchTerm}
                                onChange={(e) => {
                                    setSearchTerm(e.target.value);
                                    setCurrentPage(1);
                                }}
                            />
                            <button className="inv-btn" style={styles.addBtn} onClick={() => openModal()} disabled={saving}>
                                <i className="bi bi-plus-circle"></i> Add New Package
                            </button>
                        </div>

                        {loading && packages.length === 0 ? (
                            <div style={styles.loadingSpinner}>
                                <div className="spinner-border" role="status" style={{ color: BRAND_COLOR }}>
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                <p style={{ marginTop: '16px' }}>Loading investment packages...</p>
                            </div>
                        ) : currentItems.length > 0 ? (
                            <>
                                <div style={styles.packagesGrid}>
                                    {currentItems.map((item) => {
                                        const images = toImageList(item.images);
                                        const shown = images.slice(0, 4);
                                        return (
                                            <div key={item.id} className="package-card" style={styles.packageCard}>
                                                {isTrue(item.is_popular) && (
                                                    <div style={{ ...styles.statusBadge, left: '16px', backgroundColor: success }}>
                                                        🔥 Popular
                                                    </div>
                                                )}
                                                {isTrue(item.is_sold_out) && (
                                                    <div style={{ ...styles.statusBadge, right: '16px', backgroundColor: danger }}>
                                                        ❌ Sold Out
                                                    </div>
                                                )}

                                                {/* Images */}
                                                <div style={{ position: 'relative' }}>
                                                    {shown.length > 0 ? (
                                                        <div
                                                            style={{
                                                                display: 'grid',
                                                                gridTemplateColumns: shown.length > 1 ? 'repeat(2, 1fr)' : '1fr',
                                                                gridAutoRows: shown.length > 2 ? '109px' : '220px',
                                                                gap: '2px',
                                                                height: '220px',
                                                                overflow: 'hidden',
                                                                backgroundColor: currentTheme.border
                                                            }}
                                                        >
                                                            {shown.map((img, index) => (
                                                                <img
                                                                    key={index}
                                                                    src={getImageUrl(img)}
                                                                    alt={`${item.title} ${index + 1}`}
                                                                    loading="lazy"
                                                                    style={{
                                                                        width: '100%', height: '100%', objectFit: 'cover', display: 'block',
                                                                        // ৩টা ছবি হলে প্রথমটা পুরো বাম পাশ জুড়ে
                                                                        ...(shown.length === 3 && index === 0 ? { gridRow: 'span 2' } : {})
                                                                    }}
                                                                    onError={onImgError}
                                                                />
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <img src={NO_IMAGE} alt="No image" style={{ width: '100%', height: '220px', objectFit: 'cover', display: 'block' }} />
                                                    )}
                                                    {images.length > 0 && (
                                                        <span style={styles.photoCount}>
                                                            <i className="bi bi-images me-1"></i>{images.length}
                                                        </span>
                                                    )}
                                                </div>

                                                <div style={styles.cardHeader}>
                                                    <h3 style={styles.packageTitle}>{item.title}</h3>
                                                </div>

                                                <div style={styles.cardBody}>
                                                    <div style={styles.infoRow}>
                                                        <span style={styles.infoLabel}>Share Price</span>
                                                        <span style={styles.infoValue}>৳ {formatPrice(item.share_price || '0')}</span>
                                                    </div>
                                                    <div style={styles.infoRow}>
                                                        <span style={styles.infoLabel}>Discount Price</span>
                                                        <span style={styles.infoValue}>৳ {formatPrice(item.price || '0')}</span>
                                                    </div>
                                                    <div style={styles.infoRow}>
                                                        <span style={styles.infoLabel}>Full Payment Price</span>
                                                        <span style={styles.infoValue}>৳ {formatPrice(item.discount || '0')}</span>
                                                    </div>
                                                    {item.installment_value && (
                                                        <div style={styles.infoRow}>
                                                            <span style={styles.infoLabel}>Installment Value</span>
                                                            <span style={styles.infoValue}>৳ {formatPrice(item.installment_value)}</span>
                                                        </div>
                                                    )}
                                                    <div style={styles.infoRow}>
                                                        <span style={styles.infoLabel}>Land Size</span>
                                                        <span style={styles.infoValue}>{item.land || 'N/A'}</span>
                                                    </div>
                                                    <div style={styles.infoRow}>
                                                        <span style={styles.infoLabel}>Building Size</span>
                                                        <span style={styles.infoValue}>{item.building || 'N/A'}</span>
                                                    </div>
                                                    <div style={styles.infoRow}>
                                                        <span style={styles.infoLabel}>Total Size</span>
                                                        <span style={styles.infoValue}>{item.total_size || 'N/A'}</span>
                                                    </div>
                                                    {item.description && (
                                                        <div style={styles.description}>
                                                            <strong>Description:</strong><br />
                                                            {item.description}
                                                        </div>
                                                    )}

                                                    {/* ✅ Offers on card — item.offers is [{id, offer, sort_order}] */}
                                                    {item.offers && item.offers.length > 0 && (
                                                        <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: `1px solid ${currentTheme.border}` }}>
                                                            <div style={{ fontSize: '12px', fontWeight: '600', color: currentTheme.text, marginBottom: '8px' }}>
                                                                🎁 Available Offers
                                                            </div>
                                                            {item.offers.map((offer, i) => (
                                                                <div
                                                                    key={offer.id || i}
                                                                    style={{
                                                                        fontSize: '12px',
                                                                        padding: '6px 10px',
                                                                        marginBottom: '4px',
                                                                        borderRadius: '8px',
                                                                        backgroundColor: `${BRAND_COLOR}10`,
                                                                        color: currentTheme.text
                                                                    }}
                                                                >
                                                                    <strong>Offer {i + 1}:</strong> {offer.offer}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}

                                                    <div style={styles.cardActions}>
                                                        <button
                                                            className="inv-btn"
                                                            style={{ ...styles.actionBtn, ...styles.editBtn }}
                                                            onClick={() => openModal(item)}
                                                            disabled={saving}
                                                        >
                                                            <i className="bi bi-pencil"></i> Edit
                                                        </button>
                                                        <button
                                                            className="inv-btn"
                                                            style={{ ...styles.actionBtn, ...styles.deleteBtn }}
                                                            onClick={() => setDeleteConfirm(item)}
                                                            disabled={saving}
                                                        >
                                                            <i className="bi bi-trash"></i> Delete
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                {totalPages > 1 && (
                                    <div style={styles.pagination}>
                                        <button
                                            style={{ ...styles.pageBtn, ...(currentPage === 1 && { opacity: 0.5, cursor: 'not-allowed' }) }}
                                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                            disabled={currentPage === 1}
                                        >←</button>
                                        {[...Array(Math.min(totalPages, 5))].map((_, i) => {
                                            let pageNum;
                                            if (totalPages <= 5) pageNum = i + 1;
                                            else if (currentPage <= 3) pageNum = i + 1;
                                            else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                                            else pageNum = currentPage - 2 + i;
                                            return (
                                                <button
                                                    key={i}
                                                    style={{ ...styles.pageBtn, ...(currentPage === pageNum && styles.activePage) }}
                                                    onClick={() => setCurrentPage(pageNum)}
                                                >{pageNum}</button>
                                            );
                                        })}
                                        <button
                                            style={{ ...styles.pageBtn, ...(currentPage === totalPages && { opacity: 0.5, cursor: 'not-allowed' }) }}
                                            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                            disabled={currentPage === totalPages}
                                        >→</button>
                                    </div>
                                )}
                            </>
                        ) : (
                            <div style={styles.emptyState}>
                                <div style={{ fontSize: '64px', marginBottom: '16px' }}>🏘️</div>
                                <h4>No Investment Packages Found</h4>
                                <p style={{ color: textLight, marginBottom: '20px' }}>
                                    {searchTerm ? `No results found for "${searchTerm}"` : 'Start by adding your first investment package'}
                                </p>
                                {!searchTerm && (
                                    <button className="inv-btn" style={{ ...styles.addBtn, margin: '0 auto' }} onClick={() => openModal()}>
                                        <i className="bi bi-plus-circle"></i> Add New Package
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                    <Footer theme={currentTheme} />
                </div>
            </div>

            {/* Add/Edit Modal */}
            {showModal && (
                <div style={styles.modalOverlay} onClick={() => !saving && closeModal()}>
                    <div style={styles.modal} onClick={e => e.stopPropagation()}>
                        <form onSubmit={handleSave}>
                            <div style={styles.modalHeader}>
                                <h5 style={{ margin: 0, fontWeight: '600' }}>
                                    {isEditing ? "✏️ Edit" : "✨ Add"} Investment Package
                                </h5>
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    disabled={saving}
                                    style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: currentTheme.text }}
                                >×</button>
                            </div>
                            <div style={styles.modalBody}>
                                <div className="row g-3">
                                    <div className="col-md-12">
                                        <label style={styles.label}>Package Title *</label>
                                        <input
                                            type="text"
                                            style={styles.input}
                                            value={formData.title}
                                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                            placeholder="e.g., Premium Garden Villa"
                                            required
                                            disabled={saving}
                                        />
                                    </div>
                                    <div className="col-md-6">
                                        <label style={styles.label}>Installment Price (BDT) *</label>
                                        <input
                                            type="number"
                                            style={styles.input}
                                            value={formData.price}
                                            onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                                            placeholder="e.g., 500000"
                                            required
                                            disabled={saving}
                                        />
                                    </div>
                                    <div className="col-md-6">
                                        <label style={styles.label}>Discount Price (BDT) *</label>
                                        <input
                                            type="number"
                                            style={styles.input}
                                            value={formData.share_price}
                                            onChange={(e) => setFormData({ ...formData, share_price: e.target.value })}
                                            placeholder="e.g., 100000"
                                            required
                                            disabled={saving}
                                        />
                                    </div>
                                    <div className="col-md-6">
                                        <label style={styles.label}>Full Payment (BDT)</label>
                                        <input
                                            type="number"
                                            style={styles.input}
                                            value={formData.discount}
                                            onChange={(e) => setFormData({ ...formData, discount: e.target.value })}
                                            placeholder="e.g., 10000"
                                            disabled={saving}
                                        />
                                    </div>
                                    <div className="col-md-6">
                                        <label style={styles.label}>Installment Value (BDT)</label>
                                        <input
                                            type="number"
                                            style={styles.input}
                                            value={formData.installment_value}
                                            onChange={(e) => setFormData({ ...formData, installment_value: e.target.value })}
                                            placeholder="e.g., 25000"
                                            disabled={saving}
                                        />
                                    </div>
                                    <div className="col-md-4">
                                        <label style={styles.label}>Land Size</label>
                                        <input
                                            type="text"
                                            style={styles.input}
                                            value={formData.land}
                                            onChange={(e) => setFormData({ ...formData, land: e.target.value })}
                                            placeholder="e.g., 25 sft"
                                            disabled={saving}
                                        />
                                    </div>
                                    <div className="col-md-4">
                                        <label style={styles.label}>Building Size</label>
                                        <input
                                            type="text"
                                            style={styles.input}
                                            value={formData.building}
                                            onChange={(e) => setFormData({ ...formData, building: e.target.value })}
                                            placeholder="e.g., 25 sft"
                                            disabled={saving}
                                        />
                                    </div>
                                    <div className="col-md-4">
                                        <label style={styles.label}>Total Size</label>
                                        <input
                                            type="text"
                                            style={styles.input}
                                            value={formData.total_size}
                                            onChange={(e) => setFormData({ ...formData, total_size: e.target.value })}
                                            placeholder="e.g., 378 sft"
                                            disabled={saving}
                                        />
                                    </div>

                                    {/* ✅ Offers Section — single `offer` field per backend */}
                                    <div className="col-12">
                                        <div style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            marginBottom: '10px',
                                            paddingTop: '10px',
                                            borderTop: `1px solid ${currentTheme.border}`
                                        }}>
                                            <label style={{ ...styles.label, marginBottom: 0 }}>
                                                🎁 Offers ({formData.offers.length})
                                            </label>
                                            <button
                                                type="button"
                                                className="inv-btn"
                                                onClick={addOffer}
                                                disabled={saving}
                                                style={{ ...styles.addBtn, padding: '8px 16px', fontSize: '13px' }}
                                            >
                                                <i className="bi bi-plus-circle"></i> Add New Offer
                                            </button>
                                        </div>

                                        {formData.offers.length === 0 ? (
                                            <div style={{
                                                padding: '16px',
                                                textAlign: 'center',
                                                color: textLight,
                                                fontSize: '13px',
                                                border: `1px dashed ${currentTheme.border}`,
                                                borderRadius: '10px'
                                            }}>
                                                No offers yet. Click "Add New Offer" to create one.
                                            </div>
                                        ) : (
                                            formData.offers.map((offer, index) => (
                                                <div key={index} style={{
                                                    padding: '14px',
                                                    marginBottom: '10px',
                                                    border: `1px solid ${currentTheme.border}`,
                                                    borderRadius: '12px',
                                                    backgroundColor: currentTheme.bg
                                                }}>
                                                    <div style={{
                                                        display: 'flex',
                                                        justifyContent: 'space-between',
                                                        alignItems: 'center',
                                                        marginBottom: '10px'
                                                    }}>
                                                        <strong style={{ color: currentTheme.text, fontSize: '13px' }}>
                                                            Offer #{index + 1}
                                                        </strong>
                                                        <button
                                                            type="button"
                                                            onClick={() => removeOffer(index)}
                                                            disabled={saving}
                                                            style={{
                                                                background: 'transparent',
                                                                border: 'none',
                                                                color: danger,
                                                                cursor: 'pointer',
                                                                fontSize: '16px'
                                                            }}
                                                        >
                                                            <i className="bi bi-trash"></i>
                                                        </button>
                                                    </div>
                                                    <input
                                                        type="text"
                                                        style={styles.input}
                                                        placeholder="Enter offer details (e.g., 10% discount on full payment)"
                                                        value={offer.offer}
                                                        onChange={(e) => updateOffer(index, e.target.value)}
                                                        disabled={saving}
                                                    />
                                                </div>
                                            ))
                                        )}
                                    </div>

                                    <div className="col-12">
                                        <label style={styles.label}>Description</label>
                                        <textarea
                                            rows="3"
                                            style={{ ...styles.input, resize: 'vertical' }}
                                            value={formData.description}
                                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                            placeholder="Describe the investment package..."
                                            disabled={saving}
                                        />
                                    </div>

                                    <div className="col-12">
                                        <label style={styles.label}>Upload Images</label>
                                        <input
                                            type="file"
                                            multiple
                                            accept="image/jpeg,image/png,image/webp"
                                            style={styles.input}
                                            onChange={handleImageChange}
                                            disabled={saving}
                                        />
                                        <small style={{ color: textLight, display: 'block', marginTop: '5px' }}>
                                            You can select multiple images (Max 10MB each)
                                            {isEditing && formData.images.length === 0 && ' · No new image selected — current images will stay.'}
                                            {isEditing && formData.images.length > 0 && ' · New images selected.'}
                                        </small>

                                        {formData.imagePreview && formData.imagePreview.length > 0 && (
                                            <div style={{
                                                display: 'grid',
                                                gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
                                                gap: '10px',
                                                marginTop: '15px'
                                            }}>
                                                {formData.imagePreview.map((img, index) => (
                                                    <div key={index} style={{ position: 'relative' }}>
                                                        <img
                                                            src={getImageUrl(img)}
                                                            alt="preview"
                                                            style={{
                                                                width: '100%',
                                                                height: '100px',
                                                                objectFit: 'cover',
                                                                borderRadius: '10px',
                                                                border: `1px solid ${currentTheme.border}`
                                                            }}
                                                            onError={onImgError}
                                                        />
                                                        <span style={{
                                                            position: 'absolute', left: '6px', bottom: '6px',
                                                            backgroundColor: 'rgba(0,0,0,0.6)', color: '#fff',
                                                            fontSize: '10px', fontWeight: 600, padding: '1px 7px', borderRadius: '999px'
                                                        }}>
                                                            {formData.images.length > 0 ? 'New' : 'Current'}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <div className="col-md-6">
                                        <div className="form-check form-switch">
                                            <input
                                                className="form-check-input"
                                                type="checkbox"
                                                id="is_popular"
                                                checked={formData.is_popular}
                                                onChange={(e) => setFormData({ ...formData, is_popular: e.target.checked })}
                                                style={{ cursor: 'pointer' }}
                                                disabled={saving}
                                            />
                                            <label className="form-check-label" htmlFor="is_popular" style={{ color: currentTheme.text }}>
                                                ⭐ Mark as Popular
                                            </label>
                                        </div>
                                    </div>
                                    <div className="col-md-6">
                                        <div className="form-check form-switch">
                                            <input
                                                className="form-check-input"
                                                type="checkbox"
                                                id="is_sold_out"
                                                checked={formData.is_sold_out}
                                                onChange={(e) => setFormData({ ...formData, is_sold_out: e.target.checked })}
                                                style={{ cursor: 'pointer' }}
                                                disabled={saving}
                                            />
                                            <label className="form-check-label" htmlFor="is_sold_out" style={{ color: danger }}>
                                                🔴 Mark as Sold Out
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div style={styles.modalFooter}>
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    style={{ ...styles.actionBtn, flex: 'none', backgroundColor: currentTheme.border, color: currentTheme.text, padding: '10px 24px' }}
                                    disabled={saving}
                                >Cancel</button>
                                <button
                                    type="submit"
                                    style={{ ...styles.addBtn, padding: '10px 32px', ...(saving && styles.buttonDisabled) }}
                                    disabled={saving}
                                >
                                    {saving ? (
                                        <>
                                            <span className="spinner-border spinner-border-sm me-2" style={{ color: 'white' }}></span>
                                            {isEditing ? 'Updating...' : 'Saving...'}
                                        </>
                                    ) : (isEditing ? 'Update Package' : 'Save Package')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {deleteConfirm && (
                <div style={styles.modalOverlay} onClick={() => !saving && setDeleteConfirm(null)}>
                    <div style={{ ...styles.modal, width: '400px' }} onClick={e => e.stopPropagation()}>
                        <div style={styles.modalHeader}>
                            <h5 style={{ margin: 0, fontWeight: '600' }}>Confirm Delete</h5>
                            <button onClick={() => setDeleteConfirm(null)} disabled={saving} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: currentTheme.text }}>×</button>
                        </div>
                        <div style={styles.modalBody}>
                            <div style={{ textAlign: 'center' }}>
                                <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
                                <p>Are you sure you want to delete <strong>{deleteConfirm.title}</strong>?</p>
                                <p style={{ fontSize: '13px', color: textLight }}>This action cannot be undone.</p>
                            </div>
                        </div>
                        <div style={styles.modalFooter}>
                            <button
                                onClick={() => setDeleteConfirm(null)}
                                style={{ ...styles.actionBtn, flex: 'none', backgroundColor: currentTheme.border, color: currentTheme.text, padding: '10px 24px' }}
                                disabled={saving}
                            >Cancel</button>
                            <button
                                onClick={() => handleDelete(deleteConfirm.id)}
                                style={{ backgroundColor: danger, color: 'white', padding: '10px 24px', border: 'none', borderRadius: '10px', ...(saving && styles.buttonDisabled) }}
                                disabled={saving}
                            >
                                {saving ? 'Deleting...' : 'Delete Permanently'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Investment;
