import React, { useState, useEffect, useRef, useCallback } from 'react';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Header from './Header';
import Sidebar from './Sidebar';
import Footer from './Footer';

const API_BASE = (import.meta.env.VITE_BASE_URL || 'https://app.akashbariresort.com/api').replace(/\/+$/, '');
// .env না বদলে domain বের করা: https://app.akashbariresort.com/api -> https://app.akashbariresort.com
const STORAGE_BASE = API_BASE.replace(/\/api$/, '');

const MAX_SIZE_MB = 100;
const ALLOWED_EXT = ['mp4', 'mov', 'webm', 'mkv', 'avi'];

const formatSize = (bytes) =>
    bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;

const getToken = () => localStorage.getItem('token');

// ================= VIDEO URL FIX =================
// backend "http:localhost/storage/..." পাঠায় (APP_URL ভুল), তাই video_path থেকে সঠিক URL বানাই
const pathToUrl = (path) => {
    if (!path) return null;
    const value = String(path).trim();
    if (/^(blob:|data:)/i.test(value)) return value;
    if (/^https?:\/\//i.test(value) && !/localhost|127\.0\.0\.1/i.test(value)) return value;
    const clean = value
        .replace(/^https?:\/*[^/]+/i, '') // ভুল/localhost domain বাদ
        .replace(/^\/+/, '')
        .replace(/^storage\//, '')
        .split('?')[0];
    return `${STORAGE_BASE}/storage/${clean}`;
};

const getVideoUrl = (v) => pathToUrl(v?.video_path || v?.video_url);

const VideoReview = ({ theme: propsTheme }) => {
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isDarkMode, setIsDarkMode] = useState(false);

    const [videos, setVideos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [queue, setQueue] = useState([]); // upload এর অপেক্ষায় থাকা video
    const [uploading, setUploading] = useState(false);
    const [dragOver, setDragOver] = useState(false);
    const [editItem, setEditItem] = useState(null);
    const [brokenVideos, setBrokenVideos] = useState({}); // play না হওয়া video
    const fileInputRef = useRef(null);

    const theme = propsTheme || {
        isDarkMode,
        bg: isDarkMode ? '#1a1a2e' : '#f2edf3',
        card: isDarkMode ? '#16213e' : '#ffffff',
        text: isDarkMode ? '#e9ecef' : '#3e4b5b',
        border: isDarkMode ? '#2d3436' : '#ebedf2',
        sidebarText: isDarkMode ? '#b2bec3' : '#3e4b5b'
    };

    const toggleSidebar = () => setIsCollapsed(!isCollapsed);
    const toggleDarkMode = () => setIsDarkMode(!isDarkMode);

    // ================= FETCH =================
    const fetchVideos = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch(`${API_BASE}/video-reviews`, {
                headers: { Accept: 'application/json', Authorization: `Bearer ${getToken()}` }
            });
            const data = await res.json();
            if (res.ok) {
                setVideos(data.data || []);
                setBrokenVideos({});
            } else toast.error(data.message || 'Failed to load videos');
        } catch {
            toast.error('Network error');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchVideos(); }, [fetchVideos]);

    // unmount হলে preview URL free করা
    const queueRef = useRef(queue);
    queueRef.current = queue;
    useEffect(() => () => queueRef.current.forEach(q => URL.revokeObjectURL(q.preview)), []);

    // ================= QUEUE =================
    const addFiles = (fileList) => {
        const items = [];
        Array.from(fileList).forEach(file => {
            const ext = file.name.split('.').pop().toLowerCase();
            if (!ALLOWED_EXT.includes(ext)) {
                toast.error(`${file.name}: only ${ALLOWED_EXT.join(', ').toUpperCase()} allowed`);
                return;
            }
            if (file.size > MAX_SIZE_MB * 1024 * 1024) {
                toast.error(`${file.name}: max ${MAX_SIZE_MB} MB`);
                return;
            }
            items.push({
                key: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
                file,
                preview: URL.createObjectURL(file),
                title: file.name.replace(/\.[^.]+$/, ''),
                customer_name: '',
                country: '',
                progress: 0,
                status: 'pending', // pending | uploading | done | error
                error: null
            });
        });
        if (items.length) setQueue(q => [...q, ...items]);
    };

    const updateQueueItem = (key, patch) =>
        setQueue(q => q.map(i => (i.key === key ? { ...i, ...patch } : i)));

    const removeQueueItem = (key) =>
        setQueue(q => {
            const item = q.find(i => i.key === key);
            if (item) URL.revokeObjectURL(item.preview);
            return q.filter(i => i.key !== key);
        });

    const clearQueue = () => {
        queue.forEach(i => URL.revokeObjectURL(i.preview));
        setQueue([]);
    };

    // ================= UPLOAD (একটা একটা করে, progress সহ) =================
    const uploadOne = (item) =>
        new Promise((resolve) => {
            const fd = new FormData();
            fd.append('videos[0][file]', item.file);
            fd.append('videos[0][title]', item.title);
            fd.append('videos[0][customer_name]', item.customer_name);
            fd.append('videos[0][country]', item.country);

            const xhr = new XMLHttpRequest();
            xhr.open('POST', `${API_BASE}/video-reviews`);
            xhr.setRequestHeader('Accept', 'application/json');
            xhr.setRequestHeader('Authorization', `Bearer ${getToken()}`);

            xhr.upload.onprogress = (e) => {
                if (e.lengthComputable) {
                    updateQueueItem(item.key, { progress: Math.round((e.loaded / e.total) * 100) });
                }
            };

            xhr.onload = () => {
                let data = {};
                try { data = JSON.parse(xhr.responseText); } catch { /* non-JSON response */ }

                if (xhr.status >= 200 && xhr.status < 300) {
                    updateQueueItem(item.key, { status: 'done', progress: 100 });
                    resolve(true);
                } else {
                    const msg = data.errors
                        ? Object.values(data.errors).flat()[0]
                        : xhr.status === 413
                            ? 'File too large for server'
                            : data.message || `Upload failed (${xhr.status})`;
                    updateQueueItem(item.key, { status: 'error', error: msg });
                    resolve(false);
                }
            };

            xhr.onerror = () => {
                updateQueueItem(item.key, { status: 'error', error: 'Network error' });
                resolve(false);
            };

            updateQueueItem(item.key, { status: 'uploading', progress: 0, error: null });
            xhr.send(fd);
        });

    const uploadAll = async () => {
        const pending = queue.filter(i => i.status === 'pending' || i.status === 'error');
        if (!pending.length) {
            toast.info('No videos to upload');
            return;
        }

        setUploading(true);
        let ok = 0;
        for (const item of pending) {
            if (await uploadOne(item)) ok++;
        }
        setUploading(false);

        if (ok) {
            toast.success(`${ok} video uploaded ✅`);
            fetchVideos();
        }
        if (ok < pending.length) toast.error(`${pending.length - ok} video failed`);

        // সফলগুলো queue থেকে সরিয়ে দাও
        setQueue(q => {
            q.filter(i => i.status === 'done').forEach(i => URL.revokeObjectURL(i.preview));
            return q.filter(i => i.status !== 'done');
        });
    };

    // ================= LIST ACTIONS =================
    const apiJson = async (url, method, body) => {
        const res = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                Authorization: `Bearer ${getToken()}`
            },
            body: body ? JSON.stringify(body) : undefined
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || 'Request failed');
        return data;
    };

    const toggleStatus = async (v) => {
        try {
            const data = await apiJson(`${API_BASE}/video-reviews/${v.id}/toggle-status`, 'POST');
            setVideos(list => list.map(x => (x.id === v.id ? (data.data || { ...x, is_active: !x.is_active }) : x)));
            toast.success(data.message || 'Status updated');
        } catch (err) {
            toast.error(err.message);
        }
    };

    const deleteVideo = async (v) => {
        if (!window.confirm(`Delete "${v.title || 'this video'}"? This cannot be undone.`)) return;
        try {
            await apiJson(`${API_BASE}/video-reviews/${v.id}`, 'DELETE');
            setVideos(list => list.filter(x => x.id !== v.id));
            toast.success('Video deleted');
        } catch (err) {
            toast.error(err.message);
        }
    };

    const saveEdit = async (e) => {
        e.preventDefault();
        try {
            const data = await apiJson(`${API_BASE}/video-reviews/${editItem.id}/update`, 'POST', {
                title: editItem.title || null,
                customer_name: editItem.customer_name || null,
                country: editItem.country || null,
                sort_order: Number(editItem.sort_order) || 0
            });
            setVideos(list => list.map(x => (x.id === editItem.id ? (data.data || { ...x, ...editItem }) : x)));
            setEditItem(null);
            toast.success('Video updated');
        } catch (err) {
            toast.error(err.message);
        }
    };

    // ================= STYLES =================
    const styles = {
        container: { backgroundColor: theme.bg, minHeight: '100vh', transition: 'all 0.3s ease' },
        mainArea: { height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' },
        contentContainer: { flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' },
        contentScroll: { flex: '1 0 auto', padding: '24px', color: theme.text },
        footerWrapper: { flexShrink: 0 },
        card: {
            backgroundColor: theme.card,
            border: `1px solid ${theme.border}`,
            borderRadius: 14,
            padding: 20,
            marginBottom: 24,
            boxShadow: '0 2px 10px rgba(0,0,0,0.04)'
        },
        dropzone: {
            border: `2px dashed ${dragOver ? '#9a55ff' : theme.border}`,
            backgroundColor: dragOver ? 'rgba(154,85,255,0.06)' : 'transparent',
            borderRadius: 12,
            padding: '36px 20px',
            textAlign: 'center',
            cursor: uploading ? 'not-allowed' : 'pointer',
            transition: 'all 0.2s'
        },
        input: {
            backgroundColor: theme.bg,
            color: theme.text,
            border: `1px solid ${theme.border}`,
            fontSize: 14
        },
        queueRow: {
            display: 'flex',
            gap: 16,
            alignItems: 'flex-start',
            padding: 12,
            border: `1px solid ${theme.border}`,
            borderRadius: 10,
            marginBottom: 12,
            flexWrap: 'wrap'
        },
        preview: { width: 160, height: 100, objectFit: 'cover', borderRadius: 8, backgroundColor: '#000' },
        gradientBtn: {
            background: 'linear-gradient(135deg, #da8cff, #9a55ff)',
            border: 'none',
            color: '#fff'
        },
        videoPlayer: { width: '100%', height: 200, objectFit: 'contain', backgroundColor: '#000', borderRadius: '10px 10px 0 0', display: 'block' },
        videoError: {
            width: '100%', height: 200, backgroundColor: '#111', color: '#ddd',
            borderRadius: '10px 10px 0 0', display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 12, fontSize: 13
        },
        modalOverlay: {
            position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1050
        },
        modalBox: {
            backgroundColor: theme.card, color: theme.text, borderRadius: 14,
            width: '90%', maxWidth: 480, padding: 24
        }
    };

    const pendingCount = queue.filter(i => i.status === 'pending' || i.status === 'error').length;

    return (
        <div style={styles.container} className="container-fluid p-0">
            <ToastContainer position="top-right" autoClose={3000} newestOnTop />
            <div className="d-flex">
                <Sidebar theme={theme} isCollapsed={isCollapsed} activeView="reviews" />

                <div style={styles.mainArea} className="flex-grow-1">
                    <Header
                        theme={theme}
                        isDarkMode={isDarkMode}
                        toggleDarkMode={toggleDarkMode}
                        toggleSidebar={toggleSidebar}
                    />

                    <div style={styles.contentContainer}>
                        <div style={styles.contentScroll}>
                            {/* Page title */}
                            <div className="d-flex align-items-center justify-content-between mb-4 flex-wrap gap-2">
                                <h4 className="m-0 d-flex align-items-center gap-2">
                                    <i className="bi bi-camera-video-fill" style={{ color: '#9a55ff' }}></i>
                                    Video Reviews
                                </h4>
                                <span className="badge rounded-pill" style={{ backgroundColor: '#9a55ff' }}>
                                    {videos.length} videos
                                </span>
                            </div>

                            {/* ================= UPLOAD PANEL ================= */}
                            <div style={styles.card}>
                                <h6 className="mb-3">
                                    <i className="bi bi-cloud-arrow-up-fill me-2"></i>Upload Videos
                                </h6>

                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="video/*"
                                    multiple
                                    hidden
                                    onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }}
                                />

                                <div
                                    style={styles.dropzone}
                                    onClick={() => !uploading && fileInputRef.current?.click()}
                                    onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                                    onDragLeave={() => setDragOver(false)}
                                    onDrop={(e) => {
                                        e.preventDefault();
                                        setDragOver(false);
                                        if (!uploading) addFiles(e.dataTransfer.files);
                                    }}
                                >
                                    <i className="bi bi-camera-reels-fill" style={{ fontSize: 40, color: '#9a55ff' }}></i>
                                    <p className="mt-2 mb-1 fw-semibold">Click or drag & drop videos here</p>
                                    <small style={{ opacity: 0.7 }}>
                                        {ALLOWED_EXT.join(', ').toUpperCase()} • Max {MAX_SIZE_MB} MB each • Multiple allowed
                                    </small>
                                </div>

                                {/* Queue */}
                                {queue.length > 0 && (
                                    <div className="mt-4">
                                        {queue.map(item => (
                                            <div key={item.key} style={styles.queueRow}>
                                                <video src={item.preview} style={styles.preview} muted controls playsInline preload="metadata" />

                                                <div className="flex-grow-1" style={{ minWidth: 240 }}>
                                                    <div className="row g-2">
                                                        <div className="col-md-12">
                                                            <input
                                                                className="form-control form-control-sm"
                                                                style={styles.input}
                                                                placeholder="Title"
                                                                value={item.title}
                                                                disabled={item.status === 'uploading'}
                                                                onChange={(e) => updateQueueItem(item.key, { title: e.target.value })}
                                                            />
                                                        </div>
                                                        <div className="col-md-6">
                                                            <input
                                                                className="form-control form-control-sm"
                                                                style={styles.input}
                                                                placeholder="Customer name"
                                                                value={item.customer_name}
                                                                disabled={item.status === 'uploading'}
                                                                onChange={(e) => updateQueueItem(item.key, { customer_name: e.target.value })}
                                                            />
                                                        </div>
                                                        <div className="col-md-6">
                                                            <input
                                                                className="form-control form-control-sm"
                                                                style={styles.input}
                                                                placeholder="Country (visa)"
                                                                value={item.country}
                                                                disabled={item.status === 'uploading'}
                                                                onChange={(e) => updateQueueItem(item.key, { country: e.target.value })}
                                                            />
                                                        </div>
                                                    </div>

                                                    <div className="d-flex justify-content-between mt-2" style={{ fontSize: 12, opacity: 0.8 }}>
                                                        <span className="text-truncate" style={{ maxWidth: '70%' }}>
                                                            {item.file.name} • {formatSize(item.file.size)}
                                                        </span>
                                                        <span>
                                                            {item.status === 'uploading' && `${item.progress}%`}
                                                            {item.status === 'done' && <span className="text-success">Uploaded ✓</span>}
                                                            {item.status === 'error' && <span className="text-danger">{item.error}</span>}
                                                        </span>
                                                    </div>

                                                    {(item.status === 'uploading' || item.status === 'done') && (
                                                        <div className="progress mt-1" style={{ height: 6 }}>
                                                            <div
                                                                className={`progress-bar ${item.status === 'done' ? 'bg-success' : ''}`}
                                                                style={{
                                                                    width: `${item.progress}%`,
                                                                    ...(item.status !== 'done' && { background: 'linear-gradient(90deg, #da8cff, #9a55ff)' })
                                                                }}
                                                            />
                                                        </div>
                                                    )}
                                                </div>

                                                <button
                                                    className="btn btn-sm btn-outline-danger"
                                                    title="Remove"
                                                    disabled={item.status === 'uploading'}
                                                    onClick={() => removeQueueItem(item.key)}
                                                >
                                                    <i className="bi bi-x-lg"></i>
                                                </button>
                                            </div>
                                        ))}

                                        <div className="d-flex gap-2 flex-wrap justify-content-end">
                                            <button
                                                className="btn btn-outline-secondary btn-sm"
                                                disabled={uploading}
                                                onClick={() => fileInputRef.current?.click()}
                                            >
                                                <i className="bi bi-plus-lg me-1"></i>Add More Videos
                                            </button>
                                            <button className="btn btn-outline-danger btn-sm" disabled={uploading} onClick={clearQueue}>
                                                Clear
                                            </button>
                                            <button
                                                className="btn btn-sm"
                                                style={styles.gradientBtn}
                                                disabled={uploading || pendingCount === 0}
                                                onClick={uploadAll}
                                            >
                                                {uploading ? (
                                                    <><span className="spinner-border spinner-border-sm me-2"></span>Uploading...</>
                                                ) : (
                                                    <><i className="bi bi-upload me-1"></i>Upload All ({pendingCount})</>
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* ================= VIDEO LIST ================= */}
                            <div style={styles.card}>
                                <h6 className="mb-3">
                                    <i className="bi bi-collection-play-fill me-2"></i>Uploaded Videos
                                </h6>

                                {loading ? (
                                    <div className="text-center py-5">
                                        <span className="spinner-border" style={{ color: '#9a55ff' }}></span>
                                    </div>
                                ) : videos.length === 0 ? (
                                    <div className="text-center py-5" style={{ opacity: 0.6 }}>
                                        <i className="bi bi-camera-video-off" style={{ fontSize: 40 }}></i>
                                        <p className="mt-2 mb-0">No videos uploaded yet</p>
                                    </div>
                                ) : (
                                    <div className="row g-3">
                                        {videos.map(v => {
                                            const videoUrl = getVideoUrl(v);
                                            return (
                                                <div key={v.id} className="col-sm-6 col-lg-4 col-xxl-3">
                                                    <div
                                                        style={{
                                                            border: `1px solid ${theme.border}`,
                                                            borderRadius: 10,
                                                            opacity: v.is_active ? 1 : 0.55,
                                                            height: '100%',
                                                            display: 'flex',
                                                            flexDirection: 'column'
                                                        }}
                                                    >
                                                        {videoUrl && !brokenVideos[v.id] ? (
                                                            <video
                                                                key={videoUrl}
                                                                style={styles.videoPlayer}
                                                                controls
                                                                playsInline
                                                                preload="metadata"
                                                                onError={() => setBrokenVideos(b => ({ ...b, [v.id]: true }))}
                                                            >
                                                                <source src={videoUrl} type={v.mime_type || 'video/mp4'} />
                                                            </video>
                                                        ) : (
                                                            <div style={styles.videoError}>
                                                                <i className="bi bi-exclamation-triangle" style={{ fontSize: 28, color: '#ffc107' }}></i>
                                                                <span className="mt-2">Video can't be played here</span>
                                                                {videoUrl && (
                                                                    <a href={videoUrl} target="_blank" rel="noopener noreferrer" className="mt-1" style={{ color: '#da8cff' }}>
                                                                        Open in new tab
                                                                    </a>
                                                                )}
                                                            </div>
                                                        )}
                                                        <div className="p-3 d-flex flex-column flex-grow-1">
                                                            <div className="d-flex justify-content-between align-items-start gap-2">
                                                                <strong className="text-truncate">{v.title || 'Untitled'}</strong>
                                                                <span className={`badge ${v.is_active ? 'bg-success' : 'bg-secondary'}`}>
                                                                    {v.is_active ? 'Active' : 'Hidden'}
                                                                </span>
                                                            </div>
                                                            <small style={{ opacity: 0.75 }}>
                                                                {[v.customer_name, v.country].filter(Boolean).join(' • ') || '—'}
                                                            </small>
                                                            <small style={{ opacity: 0.6 }}>
                                                                Order: {v.sort_order}{v.file_size ? ` • ${formatSize(v.file_size)}` : ''}
                                                            </small>

                                                            <div className="d-flex gap-2 mt-auto pt-3">
                                                                <button className="btn btn-sm btn-outline-primary flex-fill" onClick={() => setEditItem({ ...v })} title="Edit">
                                                                    <i className="bi bi-pencil-square"></i>
                                                                </button>
                                                                <button
                                                                    className={`btn btn-sm flex-fill ${v.is_active ? 'btn-outline-warning' : 'btn-outline-success'}`}
                                                                    onClick={() => toggleStatus(v)}
                                                                    title={v.is_active ? 'Hide' : 'Show'}
                                                                >
                                                                    <i className={`bi ${v.is_active ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                                                                </button>
                                                                <button className="btn btn-sm btn-outline-danger flex-fill" onClick={() => deleteVideo(v)} title="Delete">
                                                                    <i className="bi bi-trash"></i>
                                                                </button>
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

                        <div style={styles.footerWrapper}>
                            <Footer theme={theme} />
                        </div>
                    </div>
                </div>
            </div>

            {/* ================= EDIT MODAL ================= */}
            {editItem && (
                <div style={styles.modalOverlay} onClick={() => setEditItem(null)}>
                    <div style={styles.modalBox} onClick={(e) => e.stopPropagation()}>
                        <div className="d-flex justify-content-between align-items-center mb-3">
                            <h5 className="m-0">Edit Video</h5>
                            <button className="btn btn-sm" style={{ color: theme.text }} onClick={() => setEditItem(null)}>
                                <i className="bi bi-x-lg"></i>
                            </button>
                        </div>
                        <form onSubmit={saveEdit}>
                            <label className="form-label small">Title</label>
                            <input className="form-control mb-2" style={styles.input}
                                value={editItem.title || ''}
                                onChange={(e) => setEditItem({ ...editItem, title: e.target.value })} />

                            <label className="form-label small">Customer Name</label>
                            <input className="form-control mb-2" style={styles.input}
                                value={editItem.customer_name || ''}
                                onChange={(e) => setEditItem({ ...editItem, customer_name: e.target.value })} />

                            <label className="form-label small">Country</label>
                            <input className="form-control mb-2" style={styles.input}
                                value={editItem.country || ''}
                                onChange={(e) => setEditItem({ ...editItem, country: e.target.value })} />

                            <label className="form-label small">Sort Order (ছোট সংখ্যা আগে দেখাবে)</label>
                            <input type="number" min="0" className="form-control mb-3" style={styles.input}
                                value={editItem.sort_order ?? 0}
                                onChange={(e) => setEditItem({ ...editItem, sort_order: e.target.value })} />

                            <div className="d-flex justify-content-end gap-2">
                                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditItem(null)}>Cancel</button>
                                <button type="submit" className="btn btn-sm" style={styles.gradientBtn}>Save</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default VideoReview;
