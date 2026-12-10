import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import Header from './Header';
import Sidebar from './Sidebar';
import Footer from './Footer';

// API Configuration
const API_BASE_URL = (import.meta.env.VITE_BASE_URL || 'https://app.akashbariresort.com/api').replace(/\/+$/, '');
const API_URL = API_BASE_URL.replace(/\/api$/, '');

// Offline placeholder (via.placeholder.com বন্ধ হয়ে গেছে)
const NO_IMAGE =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="50" height="50"><rect width="100%" height="100%" fill="#eeeeee"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="Arial" font-size="9" fill="#999">No Image</text></svg>');

const EMPTY_FORM = { image: null, imagePreview: null, title: '', description: '', website: '' };

// Token সহ header — এটা না থাকায় "Unauthenticated" আসছিল
// Content-Type দিচ্ছি না, FormData হলে browser নিজেই boundary সহ সেট করে
const getAuthHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem('token')}`,
    Role: localStorage.getItem('Role') || 'admin',
    Accept: 'application/json'
});

// Helper function to get full image URL (localhost URL এলেও ঠিক করে)
const getFullImageUrl = (imagePath) => {
    if (!imagePath) return NO_IMAGE;
    const value = String(imagePath).trim();
    if (/^https?:\/\//i.test(value) && !/localhost|127\.0\.0\.1/i.test(value)) return value;
    const clean = value.replace(/^https?:\/*[^/]+/i, '').replace(/^\/+/, '');
    // "storage/..." থাকলে সরাসরি, না থাকলে storage/ যোগ করি
    return clean.startsWith('storage/') ? `${API_URL}/${clean}` : `${API_URL}/storage/${clean}`;
};

const formatDate = (value) => {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

const AdminSister = ({ theme: propsTheme }) => {
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [affiliates, setAffiliates] = useState([]);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [formData, setFormData] = useState(EMPTY_FORM);
    const [errors, setErrors] = useState({});
    const [editingId, setEditingId] = useState(null);
    const fileInputRef = useRef(null);

    const theme = propsTheme || {
        isDarkMode,
        bg: isDarkMode ? '#1a1a2e' : '#f2edf3',
        card: isDarkMode ? '#16213e' : '#ffffff',
        text: isDarkMode ? '#e9ecef' : '#3e4b5b',
        border: isDarkMode ? '#2d3436' : '#ebedf2',
        sidebarText: isDarkMode ? '#b2bec3' : '#3e4b5b',
        primary: '#5e2e10',
        primaryGradient: 'linear-gradient(135deg, #5e2e10 0%, #8B4513 100%)'
    };

    const toggleSidebar = () => setIsCollapsed(!isCollapsed);
    const toggleDarkMode = () => setIsDarkMode(!isDarkMode);

    // Token না থাকলে / expire হলে login এ পাঠাও
    const handleAuthFailure = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('Role');
        setErrors({ api: 'Session expired. Please login again.' });
        setTimeout(() => { window.location.href = '/login'; }, 2000);
    };

    const checkAuth = () => {
        if (!localStorage.getItem('token')) {
            handleAuthFailure();
            return false;
        }
        return true;
    };

    // Fetch affiliates from API
    const fetchAffiliates = async () => {
        setLoading(true);
        try {
            const response = await axios.get(`${API_BASE_URL}/partners`, { headers: getAuthHeaders() });
            if (response.data.success) {
                const d = response.data.data;
                const list = Array.isArray(d) ? d : (Array.isArray(d?.data) ? d.data : []);
                setAffiliates(list.map(affiliate => ({
                    ...affiliate,
                    image_url: getFullImageUrl(affiliate.image_url || affiliate.image)
                })));
            }
        } catch (error) {
            console.error('Error fetching affiliates:', error);
            if (error.response?.status === 401) handleAuthFailure();
            else if (error.response?.status === 500) setErrors({ api: 'Server error. Please try again later.' });
            else setErrors({ api: 'Failed to load affiliates. Please check your connection.' });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAffiliates();
    }, []);

    const clearError = (key) => {
        setErrors(prev => {
            if (!prev[key]) return prev;
            const next = { ...prev };
            delete next[key];
            return next;
        });
    };

    // Handle image upload and preview
    const handleImageChange = (e) => {
        const file = e.target.files[0];
        e.target.value = '';
        if (!file) return;

        if (file.size > 2 * 1024 * 1024) {
            setErrors(prev => ({ ...prev, image: 'Image size must be less than 2MB' }));
            return;
        }
        const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/gif', 'image/webp'];
        if (!allowedTypes.includes(file.type)) {
            setErrors(prev => ({ ...prev, image: 'Only JPEG, PNG, JPG, GIF, WEBP images are allowed' }));
            return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
            setFormData(prev => ({ ...prev, image: file, imagePreview: reader.result }));
            clearError('image');
        };
        reader.readAsDataURL(file);
    };

    // Handle input changes
    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        clearError(name);
    };

    // Validate form
    const validateForm = () => {
        const newErrors = {};
        if (!formData.title.trim()) newErrors.title = 'Title is required';
        if (!formData.description.trim()) newErrors.description = 'Description is required';
        if (!formData.website.trim()) newErrors.website = 'Website URL is required';
        if (formData.website.trim() && !/^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,24})(\/\S*)?$/i.test(formData.website.trim())) {
            newErrors.website = 'Please enter a valid website URL';
        }
        if (!editingId && !formData.image) {
            newErrors.image = 'Image is required';
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    // Create form data for API
    const createFormData = () => {
        const data = new FormData();
        let website = formData.website.trim();
        if (website && !/^https?:\/\//i.test(website)) website = `https://${website}`;

        data.append('title', formData.title.trim());
        data.append('description', formData.description.trim());
        data.append('website', website);
        if (formData.image instanceof File) {
            data.append('image', formData.image);
        }
        // আপনার update route POST (/partners/{id}) — তাই _method লাগছে না।
        // Route যদি Route::put হয়, তাহলে নিচের লাইনটা চালু করুন:
        // if (editingId) data.append('_method', 'PUT');
        return data;
    };

    // Laravel validation error ({ field: [msg] }) → { field: msg }
    const normalizeErrors = (apiErrors) =>
        Object.fromEntries(Object.entries(apiErrors).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));

    // Handle form submit (Create/Update)
    const handleSubmit = async (e) => {
        e?.preventDefault();
        if (!checkAuth()) return;
        if (!validateForm()) return;

        setSubmitting(true);
        try {
            const url = editingId ? `${API_BASE_URL}/partners/${editingId}` : `${API_BASE_URL}/partners`;
            const response = await axios.post(url, createFormData(), { headers: getAuthHeaders() });

            if (response.data.success) {
                resetForm();
                setShowModal(false);
                fetchAffiliates();
            } else {
                setErrors({ api: response.data.message || 'Failed to save affiliate.' });
            }
        } catch (error) {
            console.error('Error saving affiliate:', error);
            const res = error.response;
            if (res?.status === 401) handleAuthFailure();
            else if (res?.status === 413) setErrors({ api: 'Image is too large for the server upload limit.' });
            else if (res?.data?.errors) setErrors(normalizeErrors(res.data.errors));
            else if (res?.data?.message) setErrors({ api: res.data.message });
            else setErrors({ api: 'Failed to save affiliate. Please try again.' });
        } finally {
            setSubmitting(false);
        }
    };

    // Handle edit
    const handleEdit = (affiliate) => {
        setErrors({});
        setEditingId(affiliate.id);
        setFormData({
            image: null,
            imagePreview: affiliate.image_url || getFullImageUrl(affiliate.image),
            title: affiliate.title || '',
            description: affiliate.description || '',
            website: affiliate.website || ''
        });
        setShowModal(true);
    };

    // Handle delete
    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this affiliate?')) return;
        if (!checkAuth()) return;

        setDeletingId(id);
        try {
            const response = await axios.delete(`${API_BASE_URL}/partners/${id}`, { headers: getAuthHeaders() });
            if (response.data.success) {
                setAffiliates(prev => prev.filter(a => a.id !== id));
            }
        } catch (error) {
            console.error('Error deleting affiliate:', error);
            if (error.response?.status === 401) handleAuthFailure();
            else alert(error.response?.data?.message || 'Failed to delete affiliate. Please try again.');
        } finally {
            setDeletingId(null);
        }
    };

    // Reset form
    const resetForm = () => {
        setFormData(EMPTY_FORM);
        setErrors({});
        setEditingId(null);
    };

    const openAddModal = () => {
        resetForm();
        setShowModal(true);
    };

    // Handle modal close
    const handleCloseModal = () => {
        if (submitting) return;
        resetForm();
        setShowModal(false);
    };

    const styles = {
        container: { backgroundColor: theme.bg, minHeight: '100vh', transition: 'all 0.3s ease' },
        mainArea: { height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 },
        contentContainer: { flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' },
        contentScroll: { flex: '1 0 auto', padding: '24px' },
        footerWrapper: { flexShrink: 0 },
        headerSection: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '15px' },
        pageTitle: { color: theme.text, fontSize: '24px', fontWeight: '600', margin: 0 },
        addButton: {
            backgroundColor: '#5e2e10', border: 'none', padding: '10px 24px', borderRadius: '8px', color: 'white',
            fontWeight: '500', cursor: 'pointer', transition: 'all 0.3s ease', display: 'flex', alignItems: 'center',
            gap: '8px', boxShadow: '0 4px 15px rgba(94, 46, 16, 0.3)'
        },
        tableWrapper: {
            backgroundColor: theme.card, borderRadius: '12px', overflow: 'hidden',
            boxShadow: '0 2px 8px rgba(0,0,0,0.05)', border: `1px solid ${theme.border}`
        },
        table: { width: '100%', marginBottom: 0, color: theme.text },
        tableHeader: { backgroundColor: theme.isDarkMode ? '#0f3460' : '#f8f9fa', borderBottom: `2px solid ${theme.border}` },
        modalOverlay: {
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1050, animation: 'fadeIn 0.3s ease'
        },
        modalContainer: {
            backgroundColor: theme.card, borderRadius: '16px', width: '90%', maxWidth: '600px', maxHeight: '90vh',
            overflow: 'auto', animation: 'slideIn 0.3s ease', boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
        },
        modalHeader: { padding: '20px 24px', borderBottom: `1px solid ${theme.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
        modalTitle: { color: theme.text, fontSize: '20px', fontWeight: '600', margin: 0 },
        closeButton: { background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: theme.text, opacity: 0.7, transition: 'opacity 0.3s ease' },
        modalBody: { padding: '24px' },
        modalFooter: { padding: '16px 24px', borderTop: `1px solid ${theme.border}`, display: 'flex', justifyContent: 'flex-end', gap: '12px' },
        formGroup: { marginBottom: '20px' },
        label: { display: 'block', marginBottom: '8px', color: theme.text, fontWeight: '500', fontSize: '14px' },
        requiredStar: { color: '#5e2e10', marginLeft: '4px' },
        input: {
            width: '100%', padding: '10px 12px', border: `1px solid ${theme.border}`, borderRadius: '8px',
            backgroundColor: theme.card, color: theme.text, fontSize: '14px', transition: 'all 0.3s ease'
        },
        textarea: {
            width: '100%', padding: '10px 12px', border: `1px solid ${theme.border}`, borderRadius: '8px',
            backgroundColor: theme.card, color: theme.text, fontSize: '14px', minHeight: '100px', resize: 'vertical'
        },
        errorText: { color: '#dc3545', fontSize: '12px', marginTop: '5px' },
        imageUploadArea: {
            border: `2px dashed ${theme.border}`, borderRadius: '8px', padding: '20px', textAlign: 'center',
            cursor: 'pointer', transition: 'all 0.3s ease', backgroundColor: theme.isDarkMode ? '#1a1a2e' : '#f8f9fa'
        },
        imagePreview: { width: '100%', maxHeight: '150px', objectFit: 'contain', marginBottom: '10px', borderRadius: '8px' },
        uploadIcon: { fontSize: '40px', color: '#5e2e10', marginBottom: '10px' },
        uploadText: { color: theme.text, fontSize: '14px' },
        uploadSubtext: { color: '#6c757d', fontSize: '12px', marginTop: '5px' },
        actionButtons: { display: 'flex', gap: '8px' },
        editBtn: { backgroundColor: '#5e2e10', border: 'none', padding: '5px 12px', borderRadius: '6px', color: 'white', fontSize: '12px', cursor: 'pointer', transition: 'all 0.3s ease', whiteSpace: 'nowrap' },
        deleteBtn: { backgroundColor: '#dc3545', border: 'none', padding: '5px 12px', borderRadius: '6px', color: 'white', fontSize: '12px', cursor: 'pointer', transition: 'all 0.3s ease', whiteSpace: 'nowrap' },
        statusBadge: { padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '500', display: 'inline-block' },
        websiteLink: { color: '#5e2e10', textDecoration: 'none', fontSize: '12px' },
        loadingSpinner: { textAlign: 'center', padding: '40px', color: theme.text }
    };

    const hoverLift = (bgIn, bgOut, shadowIn, shadowOut) => ({
        onMouseEnter: (e) => {
            if (e.currentTarget.disabled) return;
            e.currentTarget.style.backgroundColor = bgIn;
            e.currentTarget.style.transform = 'translateY(-2px)';
            if (shadowIn) e.currentTarget.style.boxShadow = shadowIn;
        },
        onMouseLeave: (e) => {
            e.currentTarget.style.backgroundColor = bgOut;
            e.currentTarget.style.transform = 'translateY(0)';
            if (shadowOut) e.currentTarget.style.boxShadow = shadowOut;
        }
    });

    return (
        <div style={styles.container} className="container-fluid p-0">
            <div className="d-flex">
                <Sidebar theme={theme} isCollapsed={isCollapsed} activeView="users" />

                <div style={styles.mainArea} className="flex-grow-1">
                    <Header theme={theme} isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} toggleSidebar={toggleSidebar} />

                    <div style={styles.contentContainer}>
                        <div style={styles.contentScroll} className="aff-content">
                            {/* Header with Add Button */}
                            <div style={styles.headerSection}>
                                <h2 style={styles.pageTitle}>Affiliate Partners</h2>
                                <button
                                    style={styles.addButton}
                                    onClick={openAddModal}
                                    {...hoverLift('#8B4513', '#5e2e10', '0 6px 20px rgba(94, 46, 16, 0.4)', '0 4px 15px rgba(94, 46, 16, 0.3)')}
                                >
                                    <i className="bi bi-plus-lg"></i>
                                    Add New Affiliate
                                </button>
                            </div>

                            {/* Error Alert (modal বন্ধ থাকলে এখানে দেখাবে) */}
                            {errors.api && !showModal && (
                                <div className="alert alert-danger mb-3" role="alert">
                                    {errors.api}
                                </div>
                            )}

                            {/* Table */}
                            <div style={styles.tableWrapper}>
                                {loading && affiliates.length === 0 ? (
                                    <div style={styles.loadingSpinner}>
                                        <div className="spinner-border" role="status" style={{ color: '#5e2e10' }}>
                                            <span className="visually-hidden">Loading...</span>
                                        </div>
                                        <p className="mt-3">Loading affiliates...</p>
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <table className="table align-middle" style={styles.table}>
                                            <thead style={styles.tableHeader}>
                                                <tr>
                                                    <th style={{ padding: '12px' }}>Image</th>
                                                    <th style={{ padding: '12px' }}>Title</th>
                                                    <th style={{ padding: '12px' }}>Description</th>
                                                    <th style={{ padding: '12px' }}>Website</th>
                                                    <th style={{ padding: '12px' }}>Status</th>
                                                    <th style={{ padding: '12px' }}>Created At</th>
                                                    <th style={{ padding: '12px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {affiliates.map((affiliate) => {
                                                    const isActive = !affiliate.status || affiliate.status === 'active' || affiliate.status === 1 || affiliate.status === '1';
                                                    return (
                                                        <tr key={affiliate.id}>
                                                            <td style={{ padding: '12px' }}>
                                                                <img
                                                                    src={affiliate.image_url}
                                                                    alt={affiliate.title}
                                                                    style={{ width: '50px', height: '50px', borderRadius: '8px', objectFit: 'cover' }}
                                                                    onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = NO_IMAGE; }}
                                                                />
                                                            </td>
                                                            <td style={{ padding: '12px', fontWeight: '500' }}>{affiliate.title}</td>
                                                            <td style={{ padding: '12px' }}>
                                                                {affiliate.description && affiliate.description.length > 60
                                                                    ? `${affiliate.description.substring(0, 60)}...`
                                                                    : affiliate.description}
                                                            </td>
                                                            <td style={{ padding: '12px' }}>
                                                                {affiliate.website ? (
                                                                    <a href={affiliate.website} target="_blank" rel="noopener noreferrer" style={styles.websiteLink}>
                                                                        {affiliate.website.length > 30 ? `${affiliate.website.substring(0, 30)}...` : affiliate.website}
                                                                    </a>
                                                                ) : '—'}
                                                            </td>
                                                            <td style={{ padding: '12px' }}>
                                                                <span style={{
                                                                    ...styles.statusBadge,
                                                                    backgroundColor: isActive ? '#d4edda' : '#f8d7da',
                                                                    color: isActive ? '#155724' : '#721c24'
                                                                }}>
                                                                    {isActive ? 'Active' : 'Inactive'}
                                                                </span>
                                                            </td>
                                                            <td style={{ padding: '12px', whiteSpace: 'nowrap' }}>{formatDate(affiliate.created_at)}</td>
                                                            <td style={{ padding: '12px' }}>
                                                                <div style={styles.actionButtons}>
                                                                    <button
                                                                        style={styles.editBtn}
                                                                        onClick={() => handleEdit(affiliate)}
                                                                        {...hoverLift('#8B4513', '#5e2e10')}
                                                                    >
                                                                        <i className="bi bi-pencil"></i> Edit
                                                                    </button>
                                                                    <button
                                                                        style={styles.deleteBtn}
                                                                        onClick={() => handleDelete(affiliate.id)}
                                                                        disabled={deletingId === affiliate.id}
                                                                        {...hoverLift('#c82333', '#dc3545')}
                                                                    >
                                                                        {deletingId === affiliate.id
                                                                            ? <span className="spinner-border spinner-border-sm"></span>
                                                                            : <><i className="bi bi-trash"></i> Delete</>}
                                                                    </button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                                {!loading && affiliates.length === 0 && (
                                    <div style={{ textAlign: 'center', padding: '40px', color: theme.text }}>
                                        <i className="bi bi-inbox" style={{ fontSize: '48px' }}></i>
                                        <p style={{ marginTop: '10px' }}>No affiliates found. Click "Add New Affiliate" to create one.</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div style={styles.footerWrapper}>
                            <Footer theme={theme} />
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal */}
            {showModal && (
                <div style={styles.modalOverlay} onClick={handleCloseModal}>
                    <form style={styles.modalContainer} onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit} noValidate>
                        <div style={styles.modalHeader}>
                            <h3 style={styles.modalTitle}>
                                {editingId ? 'Edit Affiliate' : 'Add New Affiliate'}
                            </h3>
                            <button type="button" style={styles.closeButton} onClick={handleCloseModal}>
                                <i className="bi bi-x"></i>
                            </button>
                        </div>

                        <div style={styles.modalBody}>
                            {errors.api && (
                                <div className="alert alert-danger mb-3 py-2" role="alert" style={{ fontSize: '13px' }}>
                                    {errors.api}
                                </div>
                            )}

                            {/* Image Upload */}
                            <div style={styles.formGroup}>
                                <label style={styles.label}>
                                    Affiliate Logo/Image {!editingId && <span style={styles.requiredStar}>*</span>}
                                </label>
                                <div style={styles.imageUploadArea} onClick={() => fileInputRef.current?.click()}>
                                    {formData.imagePreview ? (
                                        <>
                                            <img
                                                src={formData.imagePreview}
                                                alt="Preview"
                                                style={styles.imagePreview}
                                                onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = NO_IMAGE; }}
                                            />
                                            <div style={styles.uploadSubtext}>Click to change image</div>
                                        </>
                                    ) : (
                                        <>
                                            <div style={styles.uploadIcon}>
                                                <i className="bi bi-cloud-upload"></i>
                                            </div>
                                            <div style={styles.uploadText}>Click to upload image</div>
                                            <div style={styles.uploadSubtext}>PNG, JPG, GIF, WEBP up to 2MB</div>
                                        </>
                                    )}
                                </div>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    style={{ display: 'none' }}
                                    accept="image/jpeg,image/png,image/gif,image/webp"
                                    onChange={handleImageChange}
                                />
                                {errors.image && <div style={styles.errorText}>{errors.image}</div>}
                            </div>

                            {/* Title */}
                            <div style={styles.formGroup}>
                                <label style={styles.label}>
                                    Title <span style={styles.requiredStar}>*</span>
                                </label>
                                <input
                                    type="text"
                                    name="title"
                                    value={formData.title}
                                    onChange={handleInputChange}
                                    placeholder="Enter affiliate title"
                                    style={styles.input}
                                />
                                {errors.title && <div style={styles.errorText}>{errors.title}</div>}
                            </div>

                            {/* Description */}
                            <div style={styles.formGroup}>
                                <label style={styles.label}>
                                    Description <span style={styles.requiredStar}>*</span>
                                </label>
                                <textarea
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    placeholder="Enter description"
                                    style={styles.textarea}
                                />
                                {errors.description && <div style={styles.errorText}>{errors.description}</div>}
                            </div>

                            {/* Website URL */}
                            <div style={styles.formGroup}>
                                <label style={styles.label}>
                                    Website URL <span style={styles.requiredStar}>*</span>
                                </label>
                                <input
                                    type="text"
                                    name="website"
                                    value={formData.website}
                                    onChange={handleInputChange}
                                    placeholder="https://example.com"
                                    style={styles.input}
                                />
                                {errors.website && <div style={styles.errorText}>{errors.website}</div>}
                            </div>
                        </div>

                        <div style={styles.modalFooter}>
                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={handleCloseModal}
                                style={{ padding: '8px 20px' }}
                                disabled={submitting}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="btn text-white"
                                style={{ backgroundColor: '#5e2e10', border: 'none', padding: '8px 24px', boxShadow: '0 4px 15px rgba(94, 46, 16, 0.3)' }}
                                {...hoverLift('#8B4513', '#5e2e10', '0 6px 20px rgba(94, 46, 16, 0.4)', '0 4px 15px rgba(94, 46, 16, 0.3)')}
                                disabled={submitting}
                            >
                                {submitting ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                                        {editingId ? 'Updating...' : 'Saving...'}
                                    </>
                                ) : (
                                    editingId ? 'Update Affiliate' : 'Save Affiliate'
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Animation styles */}
            <style>{`
                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                @keyframes slideIn {
                    from { transform: translateY(-50px); opacity: 0; }
                    to { transform: translateY(0); opacity: 1; }
                }
                input:focus, textarea:focus {
                    outline: none;
                    border-color: #5e2e10 !important;
                    box-shadow: 0 0 0 2px rgba(94, 46, 16, 0.1);
                }
                .table-responsive { overflow-x: auto; }
                @media (max-width: 768px) {
                    .aff-content { padding: 16px !important; }
                    .table { font-size: 12px; }
                    td, th { padding: 8px !important; }
                }
                button:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                }
            `}</style>
        </div>
    );
};

export default AdminSister;
