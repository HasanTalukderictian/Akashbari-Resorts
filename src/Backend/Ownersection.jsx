import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import Header from './Header';
import Footer from './Footer';
import Sidebar from './Sidebar';

const ITEMS_PER_PAGE = 6;
const MAX_IMAGES = 10;            // backend এর MAX_IMAGES এর সাথে মিল
const MAX_FILE_MB = 5;
const NO_IMAGE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='200' viewBox='0 0 400 200'%3E%3Crect width='400' height='200' fill='%23f0f0f0'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='%23999' font-size='14'%3ENo Image%3C/text%3E%3C/svg%3E";

const EMPTY_FORM = { title: '', brand_name: '', whatsapp_number: '', description: '', features: [''] };

const BASE_URL = (import.meta.env.VITE_BASE_URL || 'https://app.akashbariresort.com/api').replace(/\/+$/, '');
// .env এ শুধু VITE_BASE_URL আছে — তাই সেখান থেকে "/api" বাদ দিয়ে domain বের করছি
const API_URL = (import.meta.env.VITE_API_URL || BASE_URL.replace(/\/api$/, '')).replace(/\/+$/, '');

// path → full URL
// backend এর slider_image_urls এ server এর ভুল APP_URL (localhost) আসছে,
// তাই সবসময় path থেকে নিজেরাই URL বানাচ্ছি
const pathToUrl = (path) => {
    if (!path) return null;
    const value = String(path).trim();
    if (/^https?:\/\//i.test(value) && !/localhost|127\.0\.0\.1/i.test(value)) return value;

    // "http:localhost/storage/property/x.jpg" এর মত ভুল URL হলে শুধু path অংশ নিচ্ছি
    const clean = value
        .replace(/^https?:\/*[^/]+/i, '')   // domain অংশ বাদ
        .replace(/^\/+/, '')
        .replace(/^storage\//, '')
        .split('?')[0];
    return `${API_URL}/storage/${clean}`;
};

// একটা offer এর সব ছবি → [{ path, url }]
const getOfferImages = (item) => {
    const paths = Array.isArray(item?.slider_images) ? item.slider_images : [];
    return paths.map((path) => ({ path, url: pathToUrl(path) }));
};

// List response যেকোনো shape এ আসুক (paginate / plain array)
const extractList = (res) => {
    const d = res?.data?.data;
    if (Array.isArray(d?.data)) return d.data;
    if (Array.isArray(d)) return d;
    if (Array.isArray(res?.data)) return res.data;
    return [];
};

// Content-Type দিচ্ছি না — FormData হলে browser নিজেই boundary সহ সেট করবে
const getAuthHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem('token')}`,
    Role: localStorage.getItem('Role') || 'admin',
    Accept: 'application/json'
});

const getErrorMessage = (err) => {
    const data = err?.response?.data;
    if (data?.errors) {
        const first = Object.values(data.errors).flat()[0];
        if (first) return first;
    }
    if (err?.response?.status === 413) return 'Images are too large for the server upload limit.';
    return data?.message || 'Something went wrong!';
};

const Modal = ({ theme, title, onClose, children, footer, width }) => (
    <div
        style={{
            position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.65)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 2000, padding: '20px', animation: 'fadeIn .2s ease'
        }}
        onClick={(e) => e.target === e.currentTarget && onClose()}
    >
        <div style={{
            backgroundColor: theme.card, color: theme.text,
            border: `1px solid ${theme.border}`, borderRadius: '18px',
            width: '100%', maxWidth: width || '700px', maxHeight: '90vh',
            display: 'flex', flexDirection: 'column', animation: 'slideUp .2s ease'
        }}>
            <div style={{
                padding: '18px 24px', borderBottom: `1px solid ${theme.border}`,
                display: 'flex', justifyContent: 'space-between', alignItems: 'center'
            }}>
                <h5 style={{ margin: 0, fontWeight: 600 }}>{title}</h5>
                <button type="button" onClick={onClose} style={{ background: 'transparent', border: 'none', fontSize: '22px', color: theme.text, opacity: 0.6, cursor: 'pointer' }}>✕</button>
            </div>
            <div style={{ padding: '24px', overflowY: 'auto' }}>{children}</div>
            {footer && (
                <div style={{ padding: '16px 24px', borderTop: `1px solid ${theme.border}`, display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                    {footer}
                </div>
            )}
        </div>
    </div>
);

const OwnerSection = ({ theme: dashboardTheme }) => {
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isDarkMode, setIsDarkMode] = useState(false);

    const [properties, setProperties] = useState([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [authError, setAuthError] = useState(null);
    const [imageErrors, setImageErrors] = useState({});

    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);

    const [showModal, setShowModal] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editId, setEditId] = useState(null);
    const [deleteConfirm, setDeleteConfirm] = useState(null);

    const [formData, setFormData] = useState(EMPTY_FORM);
    const [existingImages, setExistingImages] = useState([]); // [{ path, url }] — server এ আগে থেকে আছে
    const [newImages, setNewImages] = useState([]);           // [{ file, url }]  — নতুন বাছাই করা
    const [formError, setFormError] = useState('');
    const fileInputRef = useRef(null);

    const theme = {
        isDarkMode,
        bg: isDarkMode ? '#0a0a0a' : (dashboardTheme?.bg || '#f5f5f5'),
        card: isDarkMode ? '#141414' : (dashboardTheme?.card || '#ffffff'),
        text: isDarkMode ? '#f5f5f5' : (dashboardTheme?.text || '#111111'),
        textLight: isDarkMode ? '#a3a3a3' : '#6b6b6b',
        border: isDarkMode ? '#2b2b2b' : (dashboardTheme?.border || '#dcdcdc')
    };
    const accent = theme.text;
    const accentOn = theme.card;
    const outlineBtn = isDarkMode ? 'btn-outline-light' : 'btn-outline-dark';

    const fieldStyle = {
        width: '100%', padding: '10px 14px', borderRadius: '10px',
        border: `1px solid ${theme.border}`, backgroundColor: theme.bg,
        color: theme.text, fontSize: '14px', outline: 'none'
    };
    const labelStyle = { fontWeight: 600, fontSize: '13px', marginBottom: '6px', display: 'block' };

    const totalImages = existingImages.length + newImages.length;

    const checkAuth = () => {
        if (!localStorage.getItem('token')) {
            setAuthError('Please login to access this page');
            setTimeout(() => { window.location.href = '/login'; }, 2000);
            return false;
        }
        return true;
    };

    const handleAuthFailure = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('Role');
        setAuthError('Session expired. Please login again.');
        setTimeout(() => { window.location.href = '/login'; }, 2000);
    };

    const fetchProperties = async () => {
        if (!checkAuth()) return;
        setLoading(true);
        setAuthError(null);
        try {
            const res = await axios.get(`${BASE_URL}/get-property-offers`, { headers: getAuthHeaders() });
            setProperties(extractList(res));
            setImageErrors({});
        } catch (err) {
            console.error('Fetch Error:', err);
            if (err.response?.status === 401) handleAuthFailure();
            else setAuthError('Failed to fetch properties. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchProperties(); }, []);

    // নতুন ছবির preview URL গুলো memory থেকে ছেড়ে দেওয়া
    const revokeNewImages = (list) => list.forEach(img => URL.revokeObjectURL(img.url));

    const resetForm = () => {
        revokeNewImages(newImages);
        setFormData(EMPTY_FORM);
        setExistingImages([]);
        setNewImages([]);
        setFormError('');
        setIsEditing(false);
        setEditId(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const openAddModal = () => {
        resetForm();
        setShowModal(true);
    };

    const handleEditClick = (item) => {
        resetForm();
        setIsEditing(true);
        setEditId(item.id);
        setFormData({
            title: item.title || '',
            brand_name: item.brand_name || '',
            whatsapp_number: item.whatsapp_number || '',
            description: item.description || '',
            features: Array.isArray(item.features) && item.features.length ? item.features : ['']
        });
        setExistingImages(getOfferImages(item));
        setShowModal(true);
    };

    const closeModal = () => {
        if (saving) return;
        resetForm();
        setShowModal(false);
    };

    const handleFeatureChange = (index, value) => {
        const features = [...formData.features];
        features[index] = value;
        setFormData({ ...formData, features });
    };
    const addFeatureField = () => setFormData({ ...formData, features: [...formData.features, ''] });
    const removeFeatureField = (index) => setFormData({ ...formData, features: formData.features.filter((_, i) => i !== index) });

    // নতুন ছবি আগেরগুলোর সাথে যোগ হবে (replace না)
    const handleImageChange = (e) => {
        const files = Array.from(e.target.files || []);
        e.target.value = '';
        if (!files.length) return;
        setFormError('');

        const notImage = files.find(f => !/^image\/(jpe?g|png|webp)$/i.test(f.type));
        if (notImage) return setFormError(`"${notImage.name}" — only JPG, PNG or WEBP allowed.`);

        const oversized = files.find(f => f.size > MAX_FILE_MB * 1024 * 1024);
        if (oversized) return setFormError(`"${oversized.name}" is too large. Max ${MAX_FILE_MB}MB per image.`);

        const room = MAX_IMAGES - totalImages;
        if (room <= 0) return setFormError(`Maximum ${MAX_IMAGES} images allowed.`);
        const accepted = files.slice(0, room);
        if (files.length > room) setFormError(`Only ${room} more image(s) allowed — extra files were skipped.`);

        setNewImages(prev => [...prev, ...accepted.map(file => ({ file, url: URL.createObjectURL(file) }))]);
    };

    const removeExistingImage = (index) => setExistingImages(prev => prev.filter((_, i) => i !== index));
    const removeNewImage = (index) => {
        setNewImages(prev => {
            const target = prev[index];
            if (target) URL.revokeObjectURL(target.url);
            return prev.filter((_, i) => i !== index);
        });
    };

    const handleSave = async (e) => {
        e.preventDefault();
        if (!checkAuth()) return;
        setFormError('');

        const features = formData.features.map(f => f.trim()).filter(Boolean);

        const data = new FormData();
        data.append('title', formData.title.trim());
        data.append('brand_name', formData.brand_name.trim());
        data.append('whatsapp_number', formData.whatsapp_number.trim());
        data.append('description', formData.description);
        data.append('features', JSON.stringify(features));                 // সব feature মুছলেও [] যাবে
        newImages.forEach(img => data.append('slider_images[]', img.file)); // [] জরুরি

        if (isEditing) {
            // যে পুরনো ছবিগুলো রাখতে চান — বাকিগুলো server থেকে মুছে যাবে
            data.append('existing_images', JSON.stringify(existingImages.map(img => img.path)));
        }

        setSaving(true);
        try {
            const url = isEditing
                ? `${BASE_URL}/edit-property-offers/${editId}`
                : `${BASE_URL}/add-property-offers`;
            await axios.post(url, data, { headers: getAuthHeaders() });
            resetForm();
            setShowModal(false);
            fetchProperties();
        } catch (err) {
            console.error('Save Error:', err);
            if (err.response?.status === 401) handleAuthFailure();
            else setFormError(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!checkAuth()) return;
        setDeleting(true);
        try {
            await axios.delete(`${BASE_URL}/del-property-offers/${id}`, { headers: getAuthHeaders() });
            setDeleteConfirm(null);
            fetchProperties();
        } catch (err) {
            console.error(err);
            if (err.response?.status === 401) handleAuthFailure();
            else alert(getErrorMessage(err));
        } finally {
            setDeleting(false);
        }
    };

    const filteredProperties = properties.filter(item =>
        item.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.brand_name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    const totalPages = Math.ceil(filteredProperties.length / ITEMS_PER_PAGE);
    const indexOfFirstItem = (currentPage - 1) * ITEMS_PER_PAGE;
    const currentItems = filteredProperties.slice(indexOfFirstItem, indexOfFirstItem + ITEMS_PER_PAGE);
    const totalPhotos = properties.reduce((sum, p) => sum + (Array.isArray(p.slider_images) ? p.slider_images.length : 0), 0);

    const thumbBox = (border) => ({
        position: 'relative', width: '84px', height: '84px', borderRadius: '10px',
        overflow: 'hidden', border: `1px ${border} ${theme.border}`, flexShrink: 0
    });
    const removeBtn = {
        position: 'absolute', top: '4px', right: '4px', width: '22px', height: '22px',
        borderRadius: '50%', border: 'none', backgroundColor: 'rgba(0,0,0,0.7)', color: '#fff',
        fontSize: '12px', lineHeight: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
    };
    const thumbTag = {
        position: 'absolute', left: 0, right: 0, bottom: 0, fontSize: '10px', fontWeight: 600,
        textAlign: 'center', padding: '2px 0', backgroundColor: 'rgba(0,0,0,0.55)', color: '#fff'
    };

    return (
        <div style={{ backgroundColor: theme.bg, minHeight: '100vh' }}>
            <div className="d-flex" style={{ height: '100vh', overflow: 'hidden' }}>
                <Sidebar theme={theme} isCollapsed={isCollapsed} />

                <div className="flex-grow-1 d-flex flex-column" style={{ minWidth: 0 }}>
                    <Header theme={theme} isDarkMode={isDarkMode} toggleDarkMode={() => setIsDarkMode(!isDarkMode)} toggleSidebar={() => setIsCollapsed(!isCollapsed)} />

                    <div className="po-main" style={{ flex: 1, overflowY: 'auto', padding: '28px' }}>
                        <div style={{ marginBottom: '26px' }}>
                            <h1 style={{ fontSize: '26px', fontWeight: 700, color: theme.text, margin: 0 }}>Property Inventory</h1>
                            <p style={{ color: theme.textLight, margin: '4px 0 0' }}>Manage your property listings and offers</p>
                        </div>

                        {authError && (
                            <div className="alert" role="alert" style={{ border: `1px solid ${theme.border}`, backgroundColor: theme.card, color: theme.text }}>
                                <i className="bi bi-exclamation-triangle-fill me-2"></i>{authError}
                            </div>
                        )}

                        {/* Stats */}
                        <div className="row g-3 mb-4">
                            {[
                                { label: 'Total Properties', value: properties.length, icon: 'bi-buildings' },
                                { label: 'Total Photos', value: totalPhotos, icon: 'bi-images' },
                                { label: 'Support', value: '24/7', icon: 'bi-headset' }
                            ].map(stat => (
                                <div className="col-6 col-md-4" key={stat.label}>
                                    <div style={{ backgroundColor: theme.card, border: `1px solid ${theme.border}`, borderRadius: '14px', padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
                                        <i className={`bi ${stat.icon}`} style={{ fontSize: '22px', color: theme.text, opacity: 0.7 }}></i>
                                        <div>
                                            <div style={{ fontSize: '22px', fontWeight: 700, color: theme.text, lineHeight: 1.1 }}>{stat.value}</div>
                                            <div style={{ fontSize: '13px', color: theme.textLight, fontWeight: 500 }}>{stat.label}</div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Toolbar */}
                        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
                            <input
                                type="text"
                                placeholder="Search by title or brand..."
                                value={searchTerm}
                                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                                style={{ ...fieldStyle, maxWidth: '300px', backgroundColor: theme.card }}
                            />
                            <button onClick={openAddModal} style={{ backgroundColor: accent, color: accentOn, border: 'none', padding: '10px 22px', borderRadius: '10px', fontWeight: 600, fontSize: '14px', cursor: 'pointer' }}>
                                <i className="bi bi-plus-circle me-2"></i>Add Property
                            </button>
                        </div>

                        {/* Properties Grid */}
                        {loading && properties.length === 0 ? (
                            <div className="text-center py-5">
                                <div className="spinner-border" style={{ color: accent }} role="status"></div>
                                <p className="mt-3" style={{ color: theme.textLight }}>Loading properties...</p>
                            </div>
                        ) : currentItems.length > 0 ? (
                            <>
                                <div className="row g-3">
                                    {currentItems.map(item => {
                                        const images = getOfferImages(item);
                                        const cover = images[0];
                                        const coverKey = `${item.id}-0`;
                                        return (
                                            <div className="col-md-6 col-lg-4" key={item.id}>
                                                <div style={{ backgroundColor: theme.card, border: `1px solid ${theme.border}`, borderRadius: '16px', overflow: 'hidden', height: '100%', display: 'flex', flexDirection: 'column' }}>
                                                    <div style={{ position: 'relative' }}>
                                                        <img
                                                            src={cover && !imageErrors[coverKey] ? cover.url : NO_IMAGE}
                                                            alt={item.title}
                                                            style={{ width: '100%', height: '170px', objectFit: 'cover', display: 'block' }}
                                                            onError={() => setImageErrors(prev => ({ ...prev, [coverKey]: true }))}
                                                        />
                                                        {images.length > 0 && (
                                                            <span style={{ position: 'absolute', right: '10px', bottom: '10px', backgroundColor: 'rgba(0,0,0,0.65)', color: '#fff', fontSize: '11px', fontWeight: 600, padding: '3px 9px', borderRadius: '999px' }}>
                                                                <i className="bi bi-images me-1"></i>{images.length}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                                                        <h3 style={{ fontSize: '16px', fontWeight: 700, color: theme.text, marginBottom: '6px' }}>{item.title}</h3>
                                                        <div style={{ fontSize: '12px', color: theme.textLight, marginBottom: '4px' }}>
                                                            <i className="bi bi-tag me-1"></i>{item.brand_name}
                                                        </div>
                                                        <div style={{ fontSize: '12px', color: theme.textLight, marginBottom: '10px' }}>
                                                            <i className="bi bi-whatsapp me-1"></i>{item.whatsapp_number}
                                                        </div>
                                                        {item.description && (
                                                            <p style={{ fontSize: '13px', color: theme.textLight, lineHeight: 1.5, marginBottom: '12px' }}>
                                                                {item.description.length > 100 ? `${item.description.substring(0, 100)}...` : item.description}
                                                            </p>
                                                        )}
                                                        {Array.isArray(item.features) && item.features.length > 0 && (
                                                            <div className="d-flex flex-wrap gap-2 mb-3">
                                                                {item.features.slice(0, 3).map((feature, idx) => (
                                                                    <span key={idx} style={{ border: `1px solid ${theme.border}`, color: theme.text, padding: '3px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: 500 }}>
                                                                        {feature}
                                                                    </span>
                                                                ))}
                                                                {item.features.length > 3 && (
                                                                    <span style={{ border: `1px solid ${theme.border}`, color: theme.textLight, padding: '3px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: 500 }}>
                                                                        +{item.features.length - 3} more
                                                                    </span>
                                                                )}
                                                            </div>
                                                        )}
                                                        <div className="d-flex gap-2 mt-auto" style={{ borderTop: `1px solid ${theme.border}`, paddingTop: '12px' }}>
                                                            <button className={`btn btn-sm ${outlineBtn} flex-fill`} onClick={() => handleEditClick(item)}>
                                                                <i className="bi bi-pencil"></i> Edit
                                                            </button>
                                                            <button className={`btn btn-sm ${outlineBtn} flex-fill`} onClick={() => setDeleteConfirm(item)}>
                                                                <i className="bi bi-trash"></i> Delete
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                {totalPages > 1 && (
                                    <div className="d-flex justify-content-center flex-wrap gap-2 mt-4">
                                        <button
                                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                            disabled={currentPage === 1}
                                            style={{ width: '36px', height: '36px', borderRadius: '8px', border: `1px solid ${theme.border}`, backgroundColor: theme.card, color: theme.text, opacity: currentPage === 1 ? 0.4 : 1, cursor: 'pointer' }}
                                        >
                                            ←
                                        </button>
                                        {Array.from({ length: totalPages }, (_, i) => i + 1).map(num => (
                                            <button
                                                key={num}
                                                onClick={() => setCurrentPage(num)}
                                                style={{
                                                    width: '36px', height: '36px', borderRadius: '8px', cursor: 'pointer',
                                                    border: `1px solid ${theme.border}`,
                                                    backgroundColor: currentPage === num ? accent : theme.card,
                                                    color: currentPage === num ? accentOn : theme.text
                                                }}
                                            >
                                                {num}
                                            </button>
                                        ))}
                                        <button
                                            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                            disabled={currentPage === totalPages}
                                            style={{ width: '36px', height: '36px', borderRadius: '8px', border: `1px solid ${theme.border}`, backgroundColor: theme.card, color: theme.text, opacity: currentPage === totalPages ? 0.4 : 1, cursor: 'pointer' }}
                                        >
                                            →
                                        </button>
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="text-center py-5" style={{ color: theme.textLight }}>
                                <i className="bi bi-buildings display-4 d-block mb-3" style={{ opacity: 0.4 }}></i>
                                <h5 style={{ color: theme.text }}>No Properties Found</h5>
                                <p className="mb-3">{searchTerm ? `No results found for "${searchTerm}"` : 'Start by adding your first property'}</p>
                                {!searchTerm && (
                                    <button onClick={openAddModal} style={{ backgroundColor: accent, color: accentOn, border: 'none', padding: '10px 22px', borderRadius: '10px', fontWeight: 600, fontSize: '14px', cursor: 'pointer' }}>
                                        <i className="bi bi-plus-circle me-2"></i>Add Property
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                    <Footer theme={theme} />
                </div>
            </div>

            {/* Add/Edit Modal */}
            {showModal && (
                <form onSubmit={handleSave}>
                    <Modal
                        theme={theme}
                        title={isEditing ? 'Edit Property' : 'Add New Property'}
                        onClose={closeModal}
                        footer={<>
                            <button type="button" className={`btn ${outlineBtn}`} onClick={closeModal} disabled={saving}>Cancel</button>
                            <button type="submit" disabled={saving} style={{ backgroundColor: accent, color: accentOn, border: 'none', padding: '10px 24px', borderRadius: '10px', fontWeight: 600, cursor: saving ? 'wait' : 'pointer', opacity: saving ? 0.7 : 1 }}>
                                {saving ? (<><span className="spinner-border spinner-border-sm me-2"></span>Saving...</>) : (isEditing ? 'Update Property' : 'Save Property')}
                            </button>
                        </>}
                    >
                        <div className="row g-3">
                            {formError && (
                                <div className="col-12">
                                    <div style={{ border: `1px solid ${theme.text}`, borderRadius: '10px', padding: '10px 14px', fontSize: '13px', fontWeight: 500 }}>
                                        <i className="bi bi-exclamation-circle me-2"></i>{formError}
                                    </div>
                                </div>
                            )}
                            <div className="col-12">
                                <label style={labelStyle}>Property Title *</label>
                                <input type="text" required style={fieldStyle} value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} placeholder="Enter property title" />
                            </div>
                            <div className="col-md-6">
                                <label style={labelStyle}>Brand Name *</label>
                                <input type="text" required style={fieldStyle} value={formData.brand_name} onChange={(e) => setFormData({ ...formData, brand_name: e.target.value })} placeholder="Enter brand name" />
                            </div>
                            <div className="col-md-6">
                                <label style={labelStyle}>WhatsApp Number *</label>
                                <input type="text" required style={fieldStyle} value={formData.whatsapp_number} onChange={(e) => setFormData({ ...formData, whatsapp_number: e.target.value })} placeholder="+880XXXXXXXXX" />
                            </div>
                            <div className="col-12">
                                <label style={labelStyle}>Description</label>
                                <textarea rows="3" style={{ ...fieldStyle, minHeight: '80px', resize: 'vertical' }} value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Describe the property..." />
                            </div>
                            <div className="col-12">
                                <div className="d-flex justify-content-between align-items-center mb-2">
                                    <label style={{ fontWeight: 600, fontSize: '13px', margin: 0 }}>Features</label>
                                    <button type="button" onClick={addFeatureField} style={{ color: theme.text, background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}>
                                        + Add More
                                    </button>
                                </div>
                                {formData.features.map((f, i) => (
                                    <div key={i} className="d-flex gap-2 mb-2">
                                        <input type="text" style={fieldStyle} value={f} onChange={(e) => handleFeatureChange(i, e.target.value)} placeholder={`Feature ${i + 1}`} />
                                        {formData.features.length > 1 && (
                                            <button type="button" onClick={() => removeFeatureField(i)} className={`btn ${outlineBtn}`} style={{ padding: '0 15px' }}>
                                                <i className="bi bi-trash"></i>
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>

                            {/* Images */}
                            <div className="col-12">
                                <div className="d-flex justify-content-between align-items-center mb-2">
                                    <label style={{ fontWeight: 600, fontSize: '13px', margin: 0 }}>Property Images</label>
                                    <span style={{ fontSize: '12px', color: theme.textLight }}>{totalImages} / {MAX_IMAGES}</span>
                                </div>

                                <div className="d-flex flex-wrap gap-2">
                                    {existingImages.map((img, i) => (
                                        <div key={`old-${img.path}`} style={thumbBox('solid')}>
                                            <img
                                                src={img.url}
                                                alt=""
                                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                                onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = NO_IMAGE; }}
                                            />
                                            {i === 0 && <span style={thumbTag}>Cover</span>}
                                            <button type="button" title="Remove" onClick={() => removeExistingImage(i)} style={removeBtn}>✕</button>
                                        </div>
                                    ))}
                                    {newImages.map((img, i) => (
                                        <div key={img.url} style={thumbBox('dashed')}>
                                            <img src={img.url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            <span style={thumbTag}>{existingImages.length === 0 && i === 0 ? 'Cover · New' : 'New'}</span>
                                            <button type="button" title="Remove" onClick={() => removeNewImage(i)} style={removeBtn}>✕</button>
                                        </div>
                                    ))}
                                    {totalImages < MAX_IMAGES && (
                                        <button
                                            type="button"
                                            onClick={() => fileInputRef.current?.click()}
                                            style={{
                                                width: '84px', height: '84px', borderRadius: '10px',
                                                border: `1.5px dashed ${theme.border}`, backgroundColor: theme.bg, color: theme.textLight,
                                                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                                                gap: '4px', fontSize: '11px', fontWeight: 600, cursor: 'pointer'
                                            }}
                                        >
                                            <i className="bi bi-plus-lg" style={{ fontSize: '20px' }}></i>
                                            Add
                                        </button>
                                    )}
                                </div>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    multiple
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={handleImageChange}
                                    style={{ display: 'none' }}
                                />
                                <div style={{ fontSize: '12px', color: theme.textLight, marginTop: '8px' }}>
                                    JPG, PNG or WEBP · max {MAX_FILE_MB}MB each · first image is the cover.
                                    {isEditing && ' Removed old images will be deleted when you click Update.'}
                                </div>
                            </div>
                        </div>
                    </Modal>
                </form>
            )}

            {/* Delete Confirmation Modal */}
            {deleteConfirm && (
                <div
                    style={{
                        position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.65)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        zIndex: 2000, padding: '20px', animation: 'fadeIn .2s ease'
                    }}
                    onClick={(e) => e.target === e.currentTarget && !deleting && setDeleteConfirm(null)}
                >
                    <div style={{
                        backgroundColor: theme.card, color: theme.text,
                        border: `1px solid ${theme.border}`, borderRadius: '16px',
                        width: '100%', maxWidth: '380px', padding: '28px 26px', textAlign: 'center',
                        animation: 'slideUp .2s ease'
                    }}>
                        <div style={{
                            width: '48px', height: '48px', borderRadius: '50%',
                            border: `1.5px solid ${theme.text}`,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            margin: '0 auto 16px', fontSize: '20px'
                        }}>
                            <i className="bi bi-trash"></i>
                        </div>
                        <h5 style={{ margin: '0 0 8px', fontWeight: 600 }}>Delete this property?</h5>
                        <p style={{ margin: '0 0 22px', color: theme.textLight, fontSize: '14px' }}>
                            "<strong>{deleteConfirm.title}</strong>" and all its images will be permanently removed. This can't be undone.
                        </p>
                        <div className="d-flex gap-2">
                            <button onClick={() => setDeleteConfirm(null)} disabled={deleting} className={`btn ${outlineBtn} flex-fill`}>Cancel</button>
                            <button onClick={() => handleDelete(deleteConfirm.id)} disabled={deleting} className="btn flex-fill" style={{ backgroundColor: accent, color: accentOn, border: 'none' }}>
                                {deleting ? <span className="spinner-border spinner-border-sm"></span> : 'Delete'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                @keyframes slideUp { from { transform: translateY(24px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
                @media (max-width: 576px) { .po-main { padding: 16px !important; } }
                ::-webkit-scrollbar { width: 6px; height: 6px; }
                ::-webkit-scrollbar-track { background: ${theme.bg}; }
                ::-webkit-scrollbar-thumb { background: ${theme.border}; border-radius: 10px; }
            `}</style>
        </div>
    );
};

export default OwnerSection;