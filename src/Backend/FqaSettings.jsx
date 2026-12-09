import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import Header from './Header';
import Sidebar from './Sidebar';
import Footer from './Footer';

// ⚠️ আপনার project অনুযায়ী বদলান
const API_BASE = import.meta.env.VITE_BASE_URL  || 'http://127.0.0.1:8000/api';

const api = axios.create({ baseURL: API_BASE });
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    config.headers.Accept = 'application/json';
    return config;
});

const emptyFaq = { faq_category_id: '', faq_question: '', faq_answe: '', sort_order: 0 };
const emptyCat = { name: '', sort_order: 0, status: true };

const errorText = (err) => {
    const errors = err?.response?.data?.errors;
    if (errors) return Object.values(errors).flat().join(' ');
    return err?.response?.data?.message || 'কিছু একটা ভুল হয়েছে।';
};

const FqaSettings = ({ theme: propsTheme }) => {
    /* ---------- layout state ---------- */
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isDarkMode, setIsDarkMode] = useState(false);

    const theme = propsTheme || {
        isDarkMode,
        bg: isDarkMode ? '#1a1a2e' : '#f2edf3',
        card: isDarkMode ? '#16213e' : '#ffffff',
        text: isDarkMode ? '#e9ecef' : '#3e4b5b',
        border: isDarkMode ? '#2d3436' : '#ebedf2',
        sidebarText: isDarkMode ? '#b2bec3' : '#3e4b5b'
    };
    const dark = theme.isDarkMode;

    const toggleSidebar = () => setIsCollapsed(!isCollapsed);
    const toggleDarkMode = () => setIsDarkMode(!isDarkMode);

    const styles = {
        container: { backgroundColor: theme.bg, minHeight: '100vh', transition: 'all 0.3s ease' },
        mainArea: { height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' },
        contentContainer: { flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' },
        contentScroll: { flex: '1 0 auto', padding: '24px' },
        footerWrapper: { flexShrink: 0 },

        card: { backgroundColor: theme.card, color: theme.text, borderColor: theme.border, borderRadius: 10 },
        cardHeader: { backgroundColor: 'transparent', color: theme.text, borderColor: theme.border, fontWeight: 600 },
        input: {
            backgroundColor: dark ? '#1a1a2e' : '#fff',
            color: theme.text,
            borderColor: theme.border
        },
        listItem: (active) => ({
            backgroundColor: active ? '#6f42c1' : theme.card,
            color: active ? '#fff' : theme.text,
            borderColor: theme.border,
            cursor: 'pointer'
        })
    };

    /* ---------- data state ---------- */
    const [categories, setCategories] = useState([]);
    const [faqs, setFaqs] = useState([]);
    const [filter, setFilter] = useState(''); // '' = all, 'none' = uncategorized, id
    const [loading, setLoading] = useState(false);

    const [faqForm, setFaqForm] = useState(emptyFaq);
    const [editingFaqId, setEditingFaqId] = useState(null);

    const [catForm, setCatForm] = useState(emptyCat);
    const [editingCatId, setEditingCatId] = useState(null);

    const [msg, setMsg] = useState({ type: '', text: '' });

    /* ---------- load ---------- */
    const loadCategories = async () => {
        const { data } = await api.get('/faq-categories');
        setCategories(data.data || []);
    };

    const loadFaqs = async () => {
        setLoading(true);
        try {
            const { data } = await api.get('/faqs', { params: filter ? { category_id: filter } : {} });
            setFaqs(data.data || []);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadCategories().catch((e) => setMsg({ type: 'danger', text: errorText(e) }));
    }, []);

    useEffect(() => {
        loadFaqs().catch((e) => setMsg({ type: 'danger', text: errorText(e) }));
    }, [filter]);

    const flash = (type, text) => {
        setMsg({ type, text });
        setTimeout(() => setMsg({ type: '', text: '' }), 3000);
    };

    /* ---------- category ---------- */
    const saveCategory = async (e) => {
        e.preventDefault();
        try {
            if (editingCatId) await api.put(`/faq-categories/${editingCatId}`, catForm);
            else await api.post('/faq-categories', catForm);
            setCatForm(emptyCat);
            setEditingCatId(null);
            await loadCategories();
            flash('success', 'Category saved.');
        } catch (err) {
            flash('danger', errorText(err));
        }
    };

    const editCategory = (c) => {
        setEditingCatId(c.id);
        setCatForm({ name: c.name, sort_order: c.sort_order, status: c.status });
    };

    const deleteCategory = async (c) => {
        if (!window.confirm(`"${c.name}" delete করবেন? এর ভেতরের FAQ গুলো "General" এ চলে যাবে।`)) return;
        try {
            await api.delete(`/faq-categories/${c.id}`);
            if (String(filter) === String(c.id)) setFilter('');
            await Promise.all([loadCategories(), loadFaqs()]);
            flash('success', 'Category deleted.');
        } catch (err) {
            flash('danger', errorText(err));
        }
    };

    /* ---------- faq ---------- */
    const saveFaq = async (e) => {
        e.preventDefault();
        const payload = { ...faqForm, faq_category_id: faqForm.faq_category_id || null };
        try {
            if (editingFaqId) await api.put(`/faqs/${editingFaqId}`, payload);
            else await api.post('/faqs', payload);
            setFaqForm(emptyFaq);
            setEditingFaqId(null);
            await Promise.all([loadFaqs(), loadCategories()]);
            flash('success', 'FAQ saved.');
        } catch (err) {
            flash('danger', errorText(err));
        }
    };

    const editFaq = (f) => {
        setEditingFaqId(f.id);
        setFaqForm({
            faq_category_id: f.faq_category_id ?? '',
            faq_question: f.faq_question,
            faq_answe: f.faq_answe,
            sort_order: f.sort_order ?? 0
        });
    };

    const deleteFaq = async (f) => {
        if (!window.confirm('এই FAQ delete করবেন?')) return;
        try {
            await api.delete(`/faqs/${f.id}`);
            await Promise.all([loadFaqs(), loadCategories()]);
            flash('success', 'FAQ deleted.');
        } catch (err) {
            flash('danger', errorText(err));
        }
    };

    const totalFaq = useMemo(
        () => categories.reduce((sum, c) => sum + (c.faqs_count || 0), 0),
        [categories]
    );

    return (
        <div style={styles.container} className="container-fluid p-0">
            <div className="d-flex">
                <Sidebar theme={theme} isCollapsed={isCollapsed} activeView="faq" />

                <div style={styles.mainArea} className="flex-grow-1">
                    <Header
                        theme={theme}
                        isDarkMode={isDarkMode}
                        toggleDarkMode={toggleDarkMode}
                        toggleSidebar={toggleSidebar}
                    />

                    <div style={styles.contentContainer}>
                        <div style={styles.contentScroll}>
                            <h3 className="mb-4" style={{ color: theme.text }}>FAQ Settings</h3>

                            {msg.text && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

                            <div className="row g-4">
                                {/* ---------- Category panel ---------- */}
                                <div className="col-lg-4">
                                    <div className="card shadow-sm" style={styles.card}>
                                        <div className="card-header" style={styles.cardHeader}>
                                            {editingCatId ? 'Edit Category' : 'Add Category'}
                                        </div>
                                        <div className="card-body">
                                            <form onSubmit={saveCategory}>
                                                <input
                                                    className="form-control mb-2"
                                                    style={styles.input}
                                                    placeholder="Category name (যেমন: Investment)"
                                                    value={catForm.name}
                                                    onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                                                    required
                                                />
                                                <div className="d-flex gap-2 mb-2">
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        className="form-control"
                                                        style={styles.input}
                                                        placeholder="Order"
                                                        value={catForm.sort_order}
                                                        onChange={(e) => setCatForm({ ...catForm, sort_order: Number(e.target.value) })}
                                                    />
                                                    <div className="form-check form-switch d-flex align-items-center ms-2">
                                                        <input
                                                            className="form-check-input me-2"
                                                            type="checkbox"
                                                            checked={catForm.status}
                                                            onChange={(e) => setCatForm({ ...catForm, status: e.target.checked })}
                                                        />
                                                        <label className="form-check-label">Active</label>
                                                    </div>
                                                </div>
                                                <button className="btn btn-primary btn-sm me-2">
                                                    {editingCatId ? 'Update' : 'Add'}
                                                </button>
                                                {editingCatId && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-secondary btn-sm"
                                                        onClick={() => { setEditingCatId(null); setCatForm(emptyCat); }}
                                                    >
                                                        Cancel
                                                    </button>
                                                )}
                                            </form>
                                        </div>

                                        <ul className="list-group list-group-flush">
                                            <li
                                                className="list-group-item"
                                                style={styles.listItem(filter === '')}
                                                onClick={() => setFilter('')}
                                            >
                                                All FAQ
                                            </li>

                                            {categories.map((c) => {
                                                const active = String(filter) === String(c.id);
                                                return (
                                                    <li
                                                        key={c.id}
                                                        className="list-group-item d-flex justify-content-between align-items-center"
                                                        style={styles.listItem(active)}
                                                        onClick={() => setFilter(c.id)}
                                                    >
                                                        <span>
                                                            {c.name}{' '}
                                                            <span className="badge bg-secondary">{c.faqs_count}</span>
                                                            {!c.status && <span className="badge bg-warning text-dark ms-1">Hidden</span>}
                                                        </span>
                                                        <span onClick={(e) => e.stopPropagation()}>
                                                            <button className="btn btn-sm btn-outline-info me-1" onClick={() => editCategory(c)}>✎</button>
                                                            <button className="btn btn-sm btn-outline-danger" onClick={() => deleteCategory(c)}>✕</button>
                                                        </span>
                                                    </li>
                                                );
                                            })}

                                            <li
                                                className="list-group-item"
                                                style={styles.listItem(filter === 'none')}
                                                onClick={() => setFilter('none')}
                                            >
                                                General (category ছাড়া)
                                            </li>
                                        </ul>
                                        <div className="card-footer small" style={{ ...styles.cardHeader, fontWeight: 400 }}>
                                            Categorized FAQ: {totalFaq}
                                        </div>
                                    </div>
                                </div>

                                {/* ---------- FAQ panel ---------- */}
                                <div className="col-lg-8">
                                    <div className="card shadow-sm mb-4" style={styles.card}>
                                        <div className="card-header" style={styles.cardHeader}>
                                            {editingFaqId ? 'Edit FAQ' : 'Add FAQ'}
                                        </div>
                                        <div className="card-body">
                                            <form onSubmit={saveFaq}>
                                                <div className="row g-2 mb-2">
                                                    <div className="col-md-8">
                                                        <select
                                                            className="form-select"
                                                            style={styles.input}
                                                            value={faqForm.faq_category_id}
                                                            onChange={(e) => setFaqForm({ ...faqForm, faq_category_id: e.target.value })}
                                                        >
                                                            <option value="">— General (no category) —</option>
                                                            {categories.map((c) => (
                                                                <option key={c.id} value={c.id}>{c.name}</option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                    <div className="col-md-4">
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            className="form-control"
                                                            style={styles.input}
                                                            placeholder="Order"
                                                            value={faqForm.sort_order}
                                                            onChange={(e) => setFaqForm({ ...faqForm, sort_order: Number(e.target.value) })}
                                                        />
                                                    </div>
                                                </div>
                                                <input
                                                    className="form-control mb-2"
                                                    style={styles.input}
                                                    placeholder="Question"
                                                    value={faqForm.faq_question}
                                                    onChange={(e) => setFaqForm({ ...faqForm, faq_question: e.target.value })}
                                                    required
                                                />
                                                <textarea
                                                    className="form-control mb-2"
                                                    style={styles.input}
                                                    rows="4"
                                                    placeholder="Answer"
                                                    value={faqForm.faq_answe}
                                                    onChange={(e) => setFaqForm({ ...faqForm, faq_answe: e.target.value })}
                                                    required
                                                />
                                                <button className="btn btn-primary me-2">
                                                    {editingFaqId ? 'Update FAQ' : 'Add FAQ'}
                                                </button>
                                                {editingFaqId && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-secondary"
                                                        onClick={() => { setEditingFaqId(null); setFaqForm(emptyFaq); }}
                                                    >
                                                        Cancel
                                                    </button>
                                                )}
                                            </form>
                                        </div>
                                    </div>

                                    <div className="card shadow-sm" style={styles.card}>
                                        <div className="table-responsive">
                                            <table className={`table table-hover align-middle mb-0 ${dark ? 'table-dark' : ''}`}>
                                                <thead className={dark ? '' : 'table-light'}>
                                                    <tr>
                                                        <th>#</th>
                                                        <th>Category</th>
                                                        <th>Question</th>
                                                        <th style={{ width: 130 }}>Action</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {loading ? (
                                                        <tr><td colSpan="4" className="text-center py-4">Loading...</td></tr>
                                                    ) : faqs.length === 0 ? (
                                                        <tr><td colSpan="4" className="text-center py-4">কোনো FAQ নেই</td></tr>
                                                    ) : (
                                                        faqs.map((f, i) => (
                                                            <tr key={f.id}>
                                                                <td>{i + 1}</td>
                                                                <td>
                                                                    <span className="badge bg-info text-dark">{f.category?.name || 'General'}</span>
                                                                </td>
                                                                <td>{f.faq_question}</td>
                                                                <td>
                                                                    <button className="btn btn-sm btn-outline-primary me-1" onClick={() => editFaq(f)}>Edit</button>
                                                                    <button className="btn btn-sm btn-outline-danger" onClick={() => deleteFaq(f)}>Del</button>
                                                                </td>
                                                            </tr>
                                                        ))
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div style={styles.footerWrapper}>
                            <Footer theme={theme} />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default FqaSettings;