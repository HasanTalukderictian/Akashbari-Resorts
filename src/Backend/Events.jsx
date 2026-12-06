import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Header from './Header';
import Footer from './Footer';
import Sidebar from './Sidebar';

const ITEMS_PER_PAGE = 6;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_GALLERY = 30;
const PLACEHOLDER = 'https://via.placeholder.com/400x200?text=Event+Image';

const EVENT_TYPES = [
    'Corporate Event', 'Conference', 'Seminar', 'Wedding', 'Birthday Party',
    'Family Get-together', 'Picnic', 'Concert', 'Cultural Program', 'Other'
];

const EMPTY_FORM = {
    event_type: '', title: '', venue: '', event_datetime: '', end_datetime: '', visitors: '',
    main_title: '', subtitle: '', posted_by: '', description: '',
    key_points: [], thumb_img: null, main_img: null
};

const getAuthToken = () => localStorage.getItem('token');

const toInputValue = (value) => {
    if (!value) return '';
    const d = new Date(value);
    if (isNaN(d)) return '';
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

const formatDateTime = (datetime) => {
    if (!datetime) return '';
    return new Date(datetime).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const getEventStatus = (event) => {
    if (event.eventStatus) return event.eventStatus;
    const now = new Date();
    const start = new Date(event.event_datetime);
    const end = event.end_datetime ? new Date(event.end_datetime) : start;
    if (start > now) return 'upcoming';
    return end >= now ? 'ongoing' : 'completed';
};

const STATUS_LABEL = { upcoming: 'Upcoming', ongoing: 'Ongoing', completed: 'Completed' };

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
            width: '100%', maxWidth: width || '860px', maxHeight: '90vh',
            display: 'flex', flexDirection: 'column', animation: 'slideUp .2s ease'
        }}>
            <div style={{
                padding: '18px 24px', borderBottom: `1px solid ${theme.border}`,
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                position: 'sticky', top: 0, backgroundColor: theme.card, borderRadius: '18px 18px 0 0'
            }}>
                <h5 style={{ margin: 0, fontWeight: 600 }}>{title}</h5>
                <button onClick={onClose} style={{ background: 'transparent', border: 'none', fontSize: '22px', color: theme.text, opacity: 0.6, cursor: 'pointer' }}>✕</button>
            </div>
            <div style={{ padding: '24px', overflowY: 'auto' }}>{children}</div>
            {footer && (
                <div style={{ padding: '16px 24px', borderTop: `1px solid ${theme.border}`, display: 'flex', gap: '10px' }}>
                    {footer}
                </div>
            )}
        </div>
    </div>
);

const Events = () => {
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [activeView, setActiveView] = useState('events');

    const [events, setEvents] = useState([]);
    const [fetchLoading, setFetchLoading] = useState(true);
    const [loading, setLoading] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [editingEvent, setEditingEvent] = useState(null);
    const [deletingEvent, setDeletingEvent] = useState(null);
    const [viewGallery, setViewGallery] = useState(null);

    const [formData, setFormData] = useState(EMPTY_FORM);
    const [thumbPreview, setThumbPreview] = useState(null);
    const [mainPreview, setMainPreview] = useState(null);
    const [keyPointInput, setKeyPointInput] = useState('');
    const [galleryFiles, setGalleryFiles] = useState([]);       // new: [{ file, preview }]
    const [existingGallery, setExistingGallery] = useState([]); // old: [{ path, url }]
    const [showMore, setShowMore] = useState(false);

    const [searchTerm, setSearchTerm] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);

    const [toast, setToast] = useState({ show: false, message: '', type: '' });

    const theme = {
        isDarkMode,
        bg: isDarkMode ? '#0a0a0a' : '#f5f5f5',
        card: isDarkMode ? '#141414' : '#ffffff',
        text: isDarkMode ? '#f5f5f5' : '#111111',
        textLight: isDarkMode ? '#a3a3a3' : '#6b6b6b',
        border: isDarkMode ? '#2b2b2b' : '#dcdcdc'
    };
    const accent = theme.text;
    const accentOn = theme.card;

    const fieldStyle = {
        width: '100%', padding: '10px 14px', borderRadius: '10px',
        border: `1px solid ${theme.border}`, backgroundColor: theme.bg,
        color: theme.text, fontSize: '14px', outline: 'none'
    };
    const labelStyle = { fontSize: '13px' };
    const chipStyle = { border: `1px solid ${theme.border}`, color: theme.text, padding: '3px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: 500 };

    const API_BASE = import.meta.env.VITE_BASE_URL;
    const API_URL = import.meta.env.VITE_BASE_URL;

    const showToast = (message, type = 'success') => {
        setToast({ show: true, message, type });
        setTimeout(() => setToast({ show: false, message: '', type: '' }), 3500);
    };

    const getImageUrl = (imagePath) => {
        if (!imagePath) return null;
        if (imagePath.startsWith('http')) return imagePath;
        const cleanPath = imagePath.replace(/^\/storage\/storage\//, '/storage/');
        return cleanPath.startsWith('/storage/') ? `${API_URL}${cleanPath}` : `${API_URL}/storage/${cleanPath}`;
    };

    const axiosInstance = axios.create({ baseURL: API_BASE, headers: { Accept: 'application/json' } });
    axiosInstance.interceptors.request.use((config) => {
        const token = getAuthToken();
        if (token) config.headers.Authorization = `Bearer ${token}`;
        if (config.data instanceof FormData) delete config.headers['Content-Type'];
        return config;
    });

    const fetchEvents = async () => {
        setFetchLoading(true);
        try {
            if (!getAuthToken()) { setEvents([]); return; }
            const res = await axiosInstance.get('/events/all');
            setEvents(res.data.data || []);
        } catch (err) {
            console.error('Fetch error:', err);
            setEvents([]);
        } finally {
            setFetchLoading(false);
        }
    };

    useEffect(() => { fetchEvents(); }, []);

    /* ---------- Filter / pagination ---------- */
    const term = searchTerm.toLowerCase();
    const filteredEvents = events.filter(event => {
        const matchesSearch = !term ||
            event.title?.toLowerCase().includes(term) ||
            event.venue?.toLowerCase().includes(term) ||
            event.eventType?.toLowerCase().includes(term) ||
            event.mainTitle?.toLowerCase().includes(term) ||
            event.postedBy?.toLowerCase().includes(term);
        const matchesType = !typeFilter || event.eventType === typeFilter;
        return matchesSearch && matchesType;
    });
    const totalPages = Math.ceil(filteredEvents.length / ITEMS_PER_PAGE);
    const indexOfFirstItem = (currentPage - 1) * ITEMS_PER_PAGE;
    const currentItems = filteredEvents.slice(indexOfFirstItem, indexOfFirstItem + ITEMS_PER_PAGE);

    const typeOptions = Array.from(new Set([...EVENT_TYPES, ...events.map(e => e.eventType).filter(Boolean)]));

    /* ---------- Form handlers ---------- */
    const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > MAX_IMAGE_SIZE) return showToast('Image size should be less than 5MB', 'error');
        setFormData({ ...formData, [e.target.name]: file });
        const previewUrl = URL.createObjectURL(file);
        if (e.target.name === 'thumb_img') setThumbPreview(previewUrl);
        else setMainPreview(previewUrl);
    };

    const handleGalleryChange = (e) => {
        const files = Array.from(e.target.files || []);
        e.target.value = '';
        if (!files.length) return;

        const room = MAX_GALLERY - existingGallery.length - galleryFiles.length;
        if (room <= 0) return showToast(`Maximum ${MAX_GALLERY} gallery images allowed`, 'error');

        const tooBig = files.filter(f => f.size > MAX_IMAGE_SIZE);
        const valid = files.filter(f => f.size <= MAX_IMAGE_SIZE && f.type.startsWith('image/'));
        const accepted = valid.slice(0, room);

        if (tooBig.length) showToast(`${tooBig.length} image(s) skipped (more than 5MB)`, 'error');
        else if (valid.length > room) showToast(`Only ${room} more image(s) allowed`, 'error');

        setGalleryFiles(prev => [...prev, ...accepted.map(file => ({ file, preview: URL.createObjectURL(file) }))]);
    };

    const removeNewGallery = (index) => {
        setGalleryFiles(prev => {
            URL.revokeObjectURL(prev[index]?.preview);
            return prev.filter((_, i) => i !== index);
        });
    };

    const removeExistingGallery = (path) => setExistingGallery(prev => prev.filter(g => g.path !== path));

    const addKeyPoint = () => {
        const value = keyPointInput.trim();
        if (!value) return;
        setFormData({ ...formData, key_points: [...formData.key_points, value] });
        setKeyPointInput('');
    };
    const removeKeyPoint = (index) => setFormData({ ...formData, key_points: formData.key_points.filter((_, i) => i !== index) });

    const resetForm = () => {
        galleryFiles.forEach(g => URL.revokeObjectURL(g.preview));
        setFormData(EMPTY_FORM);
        setThumbPreview(null);
        setMainPreview(null);
        setEditingEvent(null);
        setKeyPointInput('');
        setGalleryFiles([]);
        setExistingGallery([]);
        setShowMore(false);
    };

    const closeModal = () => { setShowModal(false); resetForm(); };

    const handleEdit = (event) => {
        if (!getAuthToken()) { showToast('Please login to edit events', 'error'); window.location.href = '/'; return; }
        setEditingEvent(event);
        setFormData({
            event_type: event.eventType || '',
            title: event.title || '',
            venue: event.venue || '',
            event_datetime: event.startInput || toInputValue(event.event_datetime),
            end_datetime: event.endInput || toInputValue(event.end_datetime),
            visitors: event.visitors || '',
            main_title: event.mainTitle || '',
            subtitle: event.subtitle || '',
            posted_by: event.postedBy || '',
            description: event.description || '',
            key_points: event.keyPoints || event.features || [],
            thumb_img: null,
            main_img: null
        });
        setExistingGallery(Array.isArray(event.gallery) ? event.gallery : []);
        setGalleryFiles([]);
        setThumbPreview(null);
        setMainPreview(null);
        setShowMore(!!(event.mainTitle || event.subtitle || event.postedBy));
        setShowModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!getAuthToken()) { showToast('Please login to add/edit events', 'error'); window.location.href = '/'; return; }

        if (formData.end_datetime && new Date(formData.end_datetime) < new Date(formData.event_datetime)) {
            return showToast('End date & time must be after the start date & time', 'error');
        }

        const submitData = new FormData();
        ['event_type', 'title', 'venue', 'event_datetime', 'end_datetime', 'visitors',
         'main_title', 'subtitle', 'posted_by', 'description']
            .forEach(key => submitData.append(key, formData[key] ?? ''));
        submitData.append('key_points', JSON.stringify(formData.key_points));

        if (formData.thumb_img instanceof File) submitData.append('thumb_img', formData.thumb_img);
        if (formData.main_img instanceof File) submitData.append('main_img', formData.main_img);
        galleryFiles.forEach(g => submitData.append('gallery[]', g.file));
        if (editingEvent) {
            submitData.append('existing_gallery', JSON.stringify(existingGallery.map(g => g.path)));
            submitData.append('_method', 'PUT');
        }

        setLoading(true);
        try {
            const url = editingEvent ? `/events/${editingEvent.id}` : '/events';
            const res = await axiosInstance.post(url, submitData);
            if (res.data.success) {
                showToast(editingEvent ? 'Event updated successfully!' : 'Event created successfully!');
                closeModal();
                fetchEvents();
            } else {
                showToast(res.data.message || 'Failed to save event', 'error');
            }
        } catch (err) {
            console.error('Submit error:', err);
            const status = err.response?.status;
            if (status === 401) {
                showToast('Session expired. Please login again.', 'error');
                localStorage.removeItem('token');
                window.location.href = '/';
            } else if (status === 413) {
                showToast('Upload too large. Try fewer gallery images at a time.', 'error');
            } else {
                const errors = err.response?.data?.errors;
                const firstError = errors ? Object.values(errors)[0]?.[0] : null;
                showToast(firstError || err.response?.data?.message || 'Something went wrong!', 'error');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        try {
            await axiosInstance.delete(`/events/${deletingEvent.id}`);
            fetchEvents();
            setDeletingEvent(null);
            showToast('Event deleted successfully!');
        } catch (err) {
            console.error('Delete error:', err);
            showToast('Failed to delete event', 'error');
        }
    };

    const isLoggedIn = !!getAuthToken();
    const statusCounts = events.reduce((acc, e) => {
        const s = getEventStatus(e);
        acc[s] = (acc[s] || 0) + 1;
        return acc;
    }, {});

    if (!isLoggedIn) {
        return (
            <div style={{ backgroundColor: theme.bg, minHeight: '100vh' }}>
                <div className="d-flex" style={{ height: '100vh', overflow: 'hidden' }}>
                    <Sidebar theme={theme} isCollapsed={isCollapsed} activeView={activeView} setActiveView={setActiveView} />
                    <div className="flex-grow-1 d-flex flex-column">
                        <Header theme={theme} isDarkMode={isDarkMode} toggleDarkMode={() => setIsDarkMode(!isDarkMode)} toggleSidebar={() => setIsCollapsed(!isCollapsed)} />
                        <div className="text-center py-5" style={{ color: theme.textLight }}>
                            <i className="bi bi-lock display-4 d-block mb-3" style={{ opacity: 0.4 }}></i>
                            <h4 style={{ color: theme.text }}>Please Login First</h4>
                            <p>You need to be logged in to access Event Management.</p>
                            <button className="btn btn-outline-dark mt-3" onClick={() => window.location.href = '/'}>Go to Login</button>
                        </div>
                        <Footer theme={theme} />
                    </div>
                </div>
            </div>
        );
    }

    const totalGallery = existingGallery.length + galleryFiles.length;

    return (
        <div style={{ backgroundColor: theme.bg, minHeight: '100vh' }}>
            <div className="d-flex" style={{ height: '100vh', overflow: 'hidden' }}>
                <Sidebar theme={theme} isCollapsed={isCollapsed} activeView={activeView} setActiveView={setActiveView} />

                <div className="d-flex flex-column flex-grow-1" style={{ overflow: 'hidden' }}>
                    <Header theme={theme} isDarkMode={isDarkMode} toggleDarkMode={() => setIsDarkMode(!isDarkMode)} toggleSidebar={() => setIsCollapsed(!isCollapsed)} />

                    <div style={{ flex: 1, overflowY: 'auto', padding: '28px' }} className="ev-scroll">
                        <div style={{ marginBottom: '26px' }}>
                            <h1 style={{ fontSize: '26px', fontWeight: 700, color: theme.text, margin: 0 }}>Event Management</h1>
                            <p style={{ color: theme.textLight, margin: '4px 0 0' }}>Manage and organize your events</p>
                        </div>

                        {/* Stats */}
                        <div className="row g-3 mb-4">
                            {[
                                { label: 'Total Events', value: events.length, icon: 'bi-calendar3' },
                                { label: 'Upcoming', value: statusCounts.upcoming || 0, icon: 'bi-hourglass-split' },
                                { label: 'Ongoing', value: statusCounts.ongoing || 0, icon: 'bi-broadcast' },
                                { label: 'Completed', value: statusCounts.completed || 0, icon: 'bi-check2-circle' }
                            ].map(stat => (
                                <div className="col-6 col-md-3" key={stat.label}>
                                    <div style={{ backgroundColor: theme.card, border: `1px solid ${theme.border}`, borderRadius: '14px', padding: '18px' }}>
                                        <i className={`bi ${stat.icon}`} style={{ fontSize: '18px', color: theme.textLight }}></i>
                                        <div style={{ fontSize: '22px', fontWeight: 700, color: theme.text, marginTop: '6px' }}>{stat.value}</div>
                                        <div style={{ fontSize: '13px', color: theme.textLight, fontWeight: 500 }}>{stat.label}</div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Toolbar */}
                        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
                            <div className="d-flex flex-wrap gap-2 ev-toolbar-left">
                                <input
                                    type="text"
                                    placeholder="Search by title, venue, type..."
                                    value={searchTerm}
                                    onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                                    style={{ ...fieldStyle, width: '280px', backgroundColor: theme.card }}
                                />
                                <select
                                    value={typeFilter}
                                    onChange={(e) => { setTypeFilter(e.target.value); setCurrentPage(1); }}
                                    style={{ ...fieldStyle, width: '190px', backgroundColor: theme.card }}
                                >
                                    <option value="">All Event Types</option>
                                    {typeOptions.map(t => <option key={t} value={t}>{t}</option>)}
                                </select>
                            </div>
                            <button onClick={() => { resetForm(); setShowModal(true); }} style={{ backgroundColor: accent, color: accentOn, border: 'none', padding: '10px 22px', borderRadius: '10px', fontWeight: 600, fontSize: '14px', cursor: 'pointer' }}>
                                <i className="bi bi-plus-lg me-2"></i>Add Event
                            </button>
                        </div>

                        {/* Events Grid */}
                        {fetchLoading ? (
                            <div className="text-center py-5">
                                <div className="spinner-border" style={{ color: accent }} role="status"></div>
                                <p className="mt-3" style={{ color: theme.textLight }}>Loading events...</p>
                            </div>
                        ) : currentItems.length > 0 ? (
                            <>
                                <div className="row g-3">
                                    {currentItems.map(event => {
                                        const status = getEventStatus(event);
                                        const keyPoints = event.keyPoints || event.features || [];
                                        const gallery = Array.isArray(event.gallery) ? event.gallery : [];
                                        return (
                                            <div className="col-md-6 col-lg-4" key={event.id}>
                                                <div style={{ backgroundColor: theme.card, border: `1px solid ${theme.border}`, borderRadius: '16px', overflow: 'hidden', height: '100%', display: 'flex', flexDirection: 'column' }}>
                                                    <div style={{ position: 'relative' }}>
                                                        <img
                                                            src={getImageUrl(event.thumbImg) || PLACEHOLDER}
                                                            alt={event.title}
                                                            style={{ width: '100%', height: '170px', objectFit: 'cover', display: 'block' }}
                                                            onError={(e) => { e.target.onerror = null; e.target.src = PLACEHOLDER; }}
                                                        />
                                                        <div className="d-flex flex-wrap gap-1" style={{ position: 'absolute', top: '10px', left: '10px' }}>
                                                            {event.eventType && (
                                                                <span style={{ backgroundColor: 'rgba(0,0,0,0.7)', color: '#fff', padding: '3px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: 600 }}>
                                                                    {event.eventType}
                                                                </span>
                                                            )}
                                                            <span style={{ backgroundColor: '#fff', color: '#111', padding: '3px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: 600 }}>
                                                                {STATUS_LABEL[status]}
                                                            </span>
                                                        </div>
                                                        <div className="d-flex gap-2" style={{ position: 'absolute', top: '10px', right: '10px' }}>
                                                            <button className="btn btn-sm" title="Edit" onClick={() => handleEdit(event)} style={{ backgroundColor: theme.card, border: `1px solid ${theme.border}`, color: theme.text }}>
                                                                <i className="bi bi-pencil"></i>
                                                            </button>
                                                            <button className="btn btn-sm" title="Delete" onClick={() => setDeletingEvent(event)} style={{ backgroundColor: theme.card, border: `1px solid ${theme.border}`, color: theme.text }}>
                                                                <i className="bi bi-trash"></i>
                                                            </button>
                                                        </div>
                                                    </div>

                                                    <div style={{ padding: '16px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                                                        <h3 style={{ fontSize: '16px', fontWeight: 700, color: theme.text, marginBottom: '10px' }}>{event.title}</h3>

                                                        <div className="ev-meta" style={{ color: theme.textLight }}>
                                                            <i className="bi bi-calendar-event"></i>
                                                            <span>{event.time || formatDateTime(event.event_datetime)}</span>
                                                        </div>
                                                        {event.venue && (
                                                            <div className="ev-meta" style={{ color: theme.textLight }}>
                                                                <i className="bi bi-geo-alt"></i><span>{event.venue}</span>
                                                            </div>
                                                        )}
                                                        {event.visitors && (
                                                            <div className="ev-meta" style={{ color: theme.textLight }}>
                                                                <i className="bi bi-people"></i><span>{event.visitors} Visitors</span>
                                                            </div>
                                                        )}

                                                        {keyPoints.length > 0 && (
                                                            <div className="d-flex flex-wrap gap-2 mt-2">
                                                                {keyPoints.slice(0, 3).map((point, idx) => (
                                                                    <span key={idx} style={chipStyle}>{point}</span>
                                                                ))}
                                                                {keyPoints.length > 3 && (
                                                                    <span style={{ ...chipStyle, color: theme.textLight }}>+{keyPoints.length - 3} more</span>
                                                                )}
                                                            </div>
                                                        )}

                                                        {gallery.length > 0 && (
                                                            <div className="d-flex align-items-center gap-1 mt-3" style={{ cursor: 'pointer' }} onClick={() => setViewGallery(event)}>
                                                                {gallery.slice(0, 4).map((g, i) => (
                                                                    <img key={g.path || i} src={getImageUrl(g.url)} alt="" style={{ width: '42px', height: '42px', objectFit: 'cover', borderRadius: '8px', border: `1px solid ${theme.border}` }} />
                                                                ))}
                                                                <span style={{ fontSize: '12px', color: theme.textLight, marginLeft: '6px' }}>
                                                                    <i className="bi bi-images me-1"></i>{gallery.length} photo{gallery.length > 1 ? 's' : ''}
                                                                </span>
                                                            </div>
                                                        )}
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
                                <i className="bi bi-calendar-x display-4 d-block mb-3" style={{ opacity: 0.4 }}></i>
                                <h5 style={{ color: theme.text }}>No events found</h5>
                                <p className="mb-3">{searchTerm || typeFilter ? 'No results match your filters' : 'Start by adding your first event'}</p>
                                {!searchTerm && !typeFilter && (
                                    <button onClick={() => { resetForm(); setShowModal(true); }} style={{ backgroundColor: accent, color: accentOn, border: 'none', padding: '10px 22px', borderRadius: '10px', fontWeight: 600, fontSize: '14px', cursor: 'pointer' }}>
                                        <i className="bi bi-plus-lg me-2"></i>Add Event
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
                <Modal theme={theme} title={editingEvent ? 'Edit Event' : 'Add New Event'} onClose={closeModal}>
                    <form onSubmit={handleSubmit}>
                        <div className="row g-3">
                            {/* Event Type */}
                            <div className="col-md-6">
                                <label className="form-label fw-semibold" style={labelStyle}>Event Type *</label>
                                <input
                                    type="text"
                                    name="event_type"
                                    list="event-type-list"
                                    value={formData.event_type}
                                    onChange={handleChange}
                                    style={fieldStyle}
                                    required
                                    placeholder="Select or type (e.g., Corporate Event)"
                                />
                                <datalist id="event-type-list">
                                    {typeOptions.map(t => <option key={t} value={t} />)}
                                </datalist>
                            </div>

                            {/* Title */}
                            <div className="col-md-6">
                                <label className="form-label fw-semibold" style={labelStyle}>Event Title *</label>
                                <input type="text" name="title" value={formData.title} onChange={handleChange} style={fieldStyle} required placeholder="Enter event title" />
                            </div>

                            {/* Venue */}
                            <div className="col-md-8">
                                <label className="form-label fw-semibold" style={labelStyle}>Venue *</label>
                                <input type="text" name="venue" value={formData.venue} onChange={handleChange} style={fieldStyle} required placeholder="e.g., Akashbari Resort, Main Hall" />
                            </div>

                            {/* Visitors */}
                            <div className="col-md-4">
                                <label className="form-label fw-semibold" style={labelStyle}>Visitors</label>
                                <input type="text" name="visitors" value={formData.visitors} onChange={handleChange} style={fieldStyle} placeholder="e.g., 500+" />
                            </div>

                            {/* Time: date to date */}
                            <div className="col-md-6">
                                <label className="form-label fw-semibold" style={labelStyle}>Start Date & Time *</label>
                                <input type="datetime-local" name="event_datetime" value={formData.event_datetime} onChange={handleChange} style={fieldStyle} required />
                            </div>
                            <div className="col-md-6">
                                <label className="form-label fw-semibold" style={labelStyle}>End Date & Time</label>
                                <input type="datetime-local" name="end_datetime" value={formData.end_datetime} min={formData.event_datetime || undefined} onChange={handleChange} style={fieldStyle} />
                            </div>

                            {/* Description */}
                            <div className="col-12">
                                <label className="form-label fw-semibold" style={labelStyle}>Description *</label>
                                <textarea name="description" value={formData.description} onChange={handleChange} style={{ ...fieldStyle, minHeight: '100px', resize: 'vertical' }} required placeholder="Describe the event details..." />
                            </div>

                            {/* Key Points */}
                            <div className="col-12">
                                <label className="form-label fw-semibold" style={labelStyle}>Key Points</label>
                                <div className="d-flex gap-2 mb-2">
                                    <input
                                        type="text"
                                        value={keyPointInput}
                                        onChange={(e) => setKeyPointInput(e.target.value)}
                                        style={fieldStyle}
                                        placeholder="Add key point (e.g., Live Music, Buffet Dinner) and press Enter"
                                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addKeyPoint(); } }}
                                    />
                                    <button type="button" onClick={addKeyPoint} className="btn btn-outline-dark">Add</button>
                                </div>
                                <div className="d-flex flex-wrap gap-2">
                                    {formData.key_points.map((point, index) => (
                                        <span key={index} style={{ ...chipStyle, padding: '5px 12px', fontSize: '12px' }}>
                                            {point}
                                            <i className="bi bi-x-circle ms-2" style={{ cursor: 'pointer' }} onClick={() => removeKeyPoint(index)}></i>
                                        </span>
                                    ))}
                                </div>
                            </div>

                            {/* Thumbnail */}
                            <div className="col-md-6">
                                <label className="form-label fw-semibold" style={labelStyle}>Thumbnail Image {!editingEvent && '*'}</label>
                                <div onClick={() => document.getElementById('thumbInput').click()} style={{ border: `2px dashed ${theme.border}`, borderRadius: '12px', padding: '18px', textAlign: 'center', cursor: 'pointer', backgroundColor: theme.bg }}>
                                    {thumbPreview || editingEvent?.thumbImg ? (
                                        <>
                                            <img src={thumbPreview || getImageUrl(editingEvent?.thumbImg)} alt="Thumbnail Preview" style={{ width: '100%', height: '120px', objectFit: 'cover', borderRadius: '10px', marginBottom: '10px' }} />
                                            <p style={{ fontSize: '12px', color: theme.textLight, margin: 0 }}>Click to change image</p>
                                        </>
                                    ) : (
                                        <>
                                            <i className="bi bi-image" style={{ fontSize: '32px', color: theme.textLight }}></i>
                                            <p className="mb-0 mt-2">Click to upload thumbnail</p>
                                            <p style={{ fontSize: '11px', color: theme.textLight, margin: 0 }}>Recommended: 600x400px, max 5MB</p>
                                        </>
                                    )}
                                </div>
                                <input type="file" id="thumbInput" name="thumb_img" onChange={handleFileChange} style={{ display: 'none' }} accept="image/*" required={!editingEvent} />
                            </div>

                            {/* Main image */}
                            <div className="col-md-6">
                                <label className="form-label fw-semibold" style={labelStyle}>Main / Cover Image {!editingEvent && '*'}</label>
                                <div onClick={() => document.getElementById('mainInput').click()} style={{ border: `2px dashed ${theme.border}`, borderRadius: '12px', padding: '18px', textAlign: 'center', cursor: 'pointer', backgroundColor: theme.bg }}>
                                    {mainPreview || editingEvent?.mainImg ? (
                                        <>
                                            <img src={mainPreview || getImageUrl(editingEvent?.mainImg)} alt="Main Preview" style={{ width: '100%', height: '120px', objectFit: 'cover', borderRadius: '10px', marginBottom: '10px' }} />
                                            <p style={{ fontSize: '12px', color: theme.textLight, margin: 0 }}>Click to change image</p>
                                        </>
                                    ) : (
                                        <>
                                            <i className="bi bi-camera" style={{ fontSize: '32px', color: theme.textLight }}></i>
                                            <p className="mb-0 mt-2">Click to upload main image</p>
                                            <p style={{ fontSize: '11px', color: theme.textLight, margin: 0 }}>Recommended: 1200x700px, max 5MB</p>
                                        </>
                                    )}
                                </div>
                                <input type="file" id="mainInput" name="main_img" onChange={handleFileChange} style={{ display: 'none' }} accept="image/*" required={!editingEvent} />
                            </div>

                            {/* Gallery */}
                            <div className="col-12">
                                <div className="d-flex justify-content-between align-items-center mb-2">
                                    <label className="form-label fw-semibold mb-0" style={labelStyle}>
                                        Gallery <span style={{ color: theme.textLight, fontWeight: 400 }}>({totalGallery}/{MAX_GALLERY})</span>
                                    </label>
                                    {totalGallery > 0 && (
                                        <button type="button" className="btn btn-sm btn-outline-dark" onClick={() => document.getElementById('galleryInput').click()} disabled={totalGallery >= MAX_GALLERY}>
                                            <i className="bi bi-plus-lg me-1"></i>Add more
                                        </button>
                                    )}
                                </div>

                                {totalGallery === 0 ? (
                                    <div onClick={() => document.getElementById('galleryInput').click()} style={{ border: `2px dashed ${theme.border}`, borderRadius: '12px', padding: '22px', textAlign: 'center', cursor: 'pointer', backgroundColor: theme.bg }}>
                                        <i className="bi bi-images" style={{ fontSize: '32px', color: theme.textLight }}></i>
                                        <p className="mb-0 mt-2">Click to upload gallery images</p>
                                        <p style={{ fontSize: '11px', color: theme.textLight, margin: 0 }}>Select multiple images at once • max 5MB each • up to {MAX_GALLERY}</p>
                                    </div>
                                ) : (
                                    <div className="ev-gallery-grid">
                                        {existingGallery.map(g => (
                                            <div key={g.path} className="ev-gallery-item" style={{ borderColor: theme.border }}>
                                                <img src={getImageUrl(g.url)} alt="" />
                                                <button type="button" className="ev-gallery-remove" onClick={() => removeExistingGallery(g.path)} title="Remove">✕</button>
                                            </div>
                                        ))}
                                        {galleryFiles.map((g, i) => (
                                            <div key={g.preview} className="ev-gallery-item" style={{ borderColor: theme.border }}>
                                                <img src={g.preview} alt="" />
                                                <span className="ev-gallery-new">NEW</span>
                                                <button type="button" className="ev-gallery-remove" onClick={() => removeNewGallery(i)} title="Remove">✕</button>
                                            </div>
                                        ))}
                                        {totalGallery < MAX_GALLERY && (
                                            <div className="ev-gallery-item ev-gallery-add" style={{ borderColor: theme.border, color: theme.textLight, backgroundColor: theme.bg }} onClick={() => document.getElementById('galleryInput').click()}>
                                                <i className="bi bi-plus-lg"></i>
                                            </div>
                                        )}
                                    </div>
                                )}
                                <input type="file" id="galleryInput" multiple accept="image/*" onChange={handleGalleryChange} style={{ display: 'none' }} />
                            </div>

                            {/* Extra (optional) */}
                            <div className="col-12">
                                <button type="button" onClick={() => setShowMore(v => !v)} style={{ background: 'transparent', border: 'none', color: theme.textLight, fontSize: '13px', padding: 0, cursor: 'pointer' }}>
                                    <i className={`bi ${showMore ? 'bi-chevron-up' : 'bi-chevron-down'} me-1`}></i>
                                    More details (optional): Main Title, Subtitle, Posted By
                                </button>
                            </div>
                            {showMore && (
                                <>
                                    <div className="col-md-6">
                                        <label className="form-label fw-semibold" style={labelStyle}>Main Title</label>
                                        <input type="text" name="main_title" value={formData.main_title} onChange={handleChange} style={fieldStyle} placeholder="Enter main title" />
                                    </div>
                                    <div className="col-md-6">
                                        <label className="form-label fw-semibold" style={labelStyle}>Subtitle</label>
                                        <input type="text" name="subtitle" value={formData.subtitle} onChange={handleChange} style={fieldStyle} placeholder="Enter subtitle" />
                                    </div>
                                    <div className="col-md-6">
                                        <label className="form-label fw-semibold" style={labelStyle}>Posted By</label>
                                        <input type="text" name="posted_by" value={formData.posted_by} onChange={handleChange} style={fieldStyle} placeholder="Enter your name" />
                                    </div>
                                </>
                            )}
                        </div>

                        <div className="d-flex gap-2 mt-4">
                            <button type="submit" className="btn flex-fill" disabled={loading} style={{ backgroundColor: accent, color: accentOn, border: 'none' }}>
                                {loading ? (<><span className="spinner-border spinner-border-sm me-2"></span>{editingEvent ? 'Updating...' : 'Saving...'}</>) : (editingEvent ? 'Update Event' : 'Save Event')}
                            </button>
                            <button type="button" className="btn btn-outline-dark" onClick={closeModal}>Cancel</button>
                        </div>
                    </form>
                </Modal>
            )}

            {/* Gallery viewer */}
            {viewGallery && (
                <Modal theme={theme} title={`${viewGallery.title} — Gallery`} onClose={() => setViewGallery(null)} width="960px">
                    <div className="ev-gallery-grid ev-gallery-view">
                        {(viewGallery.gallery || []).map((g, i) => (
                            <a key={g.path || i} href={getImageUrl(g.url)} target="_blank" rel="noreferrer" className="ev-gallery-item" style={{ borderColor: theme.border }}>
                                <img src={getImageUrl(g.url)} alt="" />
                            </a>
                        ))}
                    </div>
                </Modal>
            )}

            {/* Delete Confirmation Modal */}
            {deletingEvent && (
                <div
                    style={{
                        position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.65)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        zIndex: 2000, padding: '20px', animation: 'fadeIn .2s ease'
                    }}
                    onClick={(e) => e.target === e.currentTarget && setDeletingEvent(null)}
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
                        <h5 style={{ margin: '0 0 8px', fontWeight: 600 }}>Delete this event?</h5>
                        <p style={{ margin: '0 0 22px', color: theme.textLight, fontSize: '14px' }}>
                            "<strong>{deletingEvent.title}</strong>" and all its gallery images will be permanently removed. This can't be undone.
                        </p>
                        <div className="d-flex gap-2">
                            <button onClick={() => setDeletingEvent(null)} className="btn btn-outline-dark flex-fill">Cancel</button>
                            <button onClick={handleDelete} className="btn flex-fill" style={{ backgroundColor: accent, color: accentOn, border: 'none' }}>Delete</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Toast */}
            {toast.show && (
                <div style={{
                    position: 'fixed', bottom: '20px', right: '20px', zIndex: 3000,
                    padding: '12px 20px', borderRadius: '10px', fontSize: '14px', fontWeight: 500,
                    backgroundColor: toast.type === 'error' ? '#dc3545' : accent,
                    color: toast.type === 'error' ? '#fff' : accentOn,
                    maxWidth: 'calc(100vw - 40px)'
                }}>
                    {toast.message}
                </div>
            )}

            <style>{`
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                @keyframes slideUp { from { transform: translateY(24px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
                .form-control, .form-select { background-color: ${theme.bg} !important; color: ${theme.text} !important; border-color: ${theme.border} !important; }
                .ev-meta { display: flex; align-items: flex-start; gap: 6px; font-size: 12px; margin-bottom: 4px; line-height: 1.4; }
                .ev-meta i { margin-top: 1px; }
                .ev-gallery-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); gap: 10px; }
                .ev-gallery-view { grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); }
                .ev-gallery-item { position: relative; aspect-ratio: 1 / 1; border: 1px solid; border-radius: 10px; overflow: hidden; display: block; }
                .ev-gallery-item img { width: 100%; height: 100%; object-fit: cover; display: block; }
                .ev-gallery-add { display: flex; align-items: center; justify-content: center; font-size: 24px; cursor: pointer; border-style: dashed; border-width: 2px; }
                .ev-gallery-remove { position: absolute; top: 4px; right: 4px; width: 22px; height: 22px; border-radius: 50%; border: none; background: rgba(0,0,0,0.7); color: #fff; font-size: 11px; line-height: 22px; padding: 0; cursor: pointer; }
                .ev-gallery-new { position: absolute; bottom: 4px; left: 4px; background: #fff; color: #111; font-size: 9px; font-weight: 700; padding: 1px 6px; border-radius: 4px; }
                @media (max-width: 576px) {
                    .ev-scroll { padding: 16px !important; }
                    .ev-toolbar-left, .ev-toolbar-left > * { width: 100% !important; }
                }
                ::-webkit-scrollbar { width: 6px; height: 6px; }
                ::-webkit-scrollbar-track { background: ${theme.bg}; }
                ::-webkit-scrollbar-thumb { background: ${theme.border}; border-radius: 10px; }
            `}</style>
        </div>
    );
};

export default Events;