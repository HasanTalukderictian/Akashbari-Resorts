import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Line } from 'react-chartjs-2';
import {
    Chart as ChartJS, CategoryScale, LinearScale, PointElement,
    LineElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { MONTHS, UP_COLOR, DOWN_COLOR, toChartData, tooltipAfterLabel, allChanges } from "../assets/Frontend/packageChart";
import PackagePriceRecords from '../assets/Frontend/PackagePriceRecords';
import Sidebar from './Sidebar';
import Header from './Header';
import Footer from './Footer';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

const API_BASE_URL = import.meta.env.VITE_BASE_URL;
const THIS_YEAR = new Date().getFullYear();
const THIS_MONTH = new Date().getMonth() + 1;
const PICK_YEARS = Array.from({ length: 10 }, (_, i) => THIS_YEAR - i);
const EMPTY_FORM = {
    name: '', old_price: '', price: '', discount: '', color: '#111111',
    price_year: THIS_YEAR, price_month: THIS_MONTH,   // month the (new) price starts
    old_year: '', old_month: '',                      // month the old price started (optional)
    dateTouched: false
};

// Month + year picker used under the price fields
const MonthYearPicker = ({ theme, year, month, onChange, disabled, optional }) => {
    const sel = {
        flex: 1, minWidth: 0, padding: '8px 10px', borderRadius: '10px', border: `1px solid ${theme.border}`,
        backgroundColor: theme.bg, color: theme.text, fontSize: '13px', outline: 'none'
    };
    const y = Number(year) || '';
    return (
        <div className="d-flex gap-2 mt-2">
            <select style={sel} value={month} disabled={disabled} aria-label="Month"
                onChange={(e) => onChange({ month: e.target.value === '' ? '' : Number(e.target.value), year: year || (e.target.value === '' ? '' : THIS_YEAR) })}>
                {optional && <option value="">Month</option>}
                {MONTHS.map((m, i) => (
                    <option key={m} value={i + 1} disabled={y === THIS_YEAR && i + 1 > THIS_MONTH}>{m}</option>
                ))}
            </select>
            <select style={sel} value={year} disabled={disabled} aria-label="Year"
                onChange={(e) => {
                    const ny = e.target.value === '' ? '' : Number(e.target.value);
                    const nm = ny === THIS_YEAR && Number(month) > THIS_MONTH ? THIS_MONTH : month;
                    onChange({ year: ny, month: ny === '' ? '' : (nm || (optional ? '' : THIS_MONTH)) });
                }}>
                {optional && <option value="">Year</option>}
                {PICK_YEARS.map(py => <option key={py} value={py}>{py}</option>)}
            </select>
        </div>
    );
};

const getAuthHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem('token')}`,
    Role: localStorage.getItem('Role') || 'admin',
    'Content-Type': 'application/json'
});

const formatPrice = (price) =>
    new Intl.NumberFormat('bn-BD', { style: 'currency', currency: 'BDT', minimumFractionDigits: 0, maximumFractionDigits: 0 })
        .format(parseFloat(price) || 0).replace('BDT', '৳');

const getFinalPrice = (pkg) => {
    if (pkg.final_price !== undefined && pkg.final_price !== null) return parseFloat(pkg.final_price);
    return (parseFloat(pkg.price) || 0) - (parseFloat(pkg.discount) || 0);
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
            width: '100%', maxWidth: width || '520px', maxHeight: '90vh',
            display: 'flex', flexDirection: 'column', animation: 'slideUp .25s ease'
        }}>
            <div style={{
                padding: '18px 24px', borderBottom: `1px solid ${theme.border}`,
                display: 'flex', justifyContent: 'space-between', alignItems: 'center'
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

const Packagestatistics = ({ theme: propsTheme }) => {
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [activeTab, setActiveTab] = useState('packages');
    const [selectedPackage, setSelectedPackage] = useState('all');
    const [loading, setLoading] = useState(false);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [authError, setAuthError] = useState(null);
    const [toast, setToast] = useState({ show: false, message: '', type: '' });

    const [packageData, setPackageData] = useState({ current: [], history: { months: MONTHS, datasets: [] } });
    const [year, setYear] = useState(THIS_YEAR);
    const [years, setYears] = useState([THIS_YEAR]);

    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('add');
    const [editingPackage, setEditingPackage] = useState(null);
    const [formData, setFormData] = useState(EMPTY_FORM);
    const [deletingPackage, setDeletingPackage] = useState(null);

    const theme = propsTheme || {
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

    const toggleSidebar = () => setIsCollapsed(!isCollapsed);
    const toggleDarkMode = () => setIsDarkMode(!isDarkMode);

    const checkAuth = () => {
        if (!localStorage.getItem('token')) {
            setAuthError('Please login to access this page');
            setTimeout(() => { window.location.href = '/login'; }, 2000);
            return false;
        }
        return true;
    };

    const handleAuthFailure = (setter = setAuthError) => {
        localStorage.removeItem('token');
        localStorage.removeItem('Role');
        setter('Session expired. Please login again.');
        setTimeout(() => { window.location.href = '/login'; }, 2000);
    };

    const showToast = (message, type = 'success') => {
        setToast({ show: true, message, type });
        setTimeout(() => setToast({ show: false, message: '', type: '' }), 3000);
    };

    const fetchPackages = async () => {
        if (!checkAuth()) return;
        setLoading(true);
        setAuthError(null);
        try {
            const res = await axios.get(`${API_BASE_URL}/packages`, { headers: getAuthHeaders() });
            if (res.data.success === true) {
                setPackageData(prev => ({ ...prev, current: res.data.data }));
            }
        } catch (err) {
            console.error(err);
            if (err.response?.status === 401) handleAuthFailure();
            else showToast('Failed to load packages', 'error');
        } finally {
            setLoading(false);
        }
    };

    // Monthly price of every package for one year (real data from package_price_histories)
    const fetchPriceHistory = async (packageId = null, forYear = year) => {
        if (!checkAuth()) return;
        setHistoryLoading(true);
        try {
            const url = packageId && packageId !== 'all'
                ? `${API_BASE_URL}/packages/${packageId}/history`
                : `${API_BASE_URL}/packages/history`;
            const res = await axios.get(url, { headers: getAuthHeaders(), params: { year: forYear } });
            if (res.data.status === true || res.data.success === true) {
                const d = res.data.data || {};
                setPackageData(prev => ({ ...prev, history: { months: d.months || MONTHS, datasets: d.datasets || [] } }));
                if (Array.isArray(d.years) && d.years.length) {
                    setYears([...new Set([...d.years, THIS_YEAR])].sort((a, b) => b - a));
                }
            }
        } catch (err) {
            console.error('Error fetching price history:', err);
            if (err.response?.status === 401) handleAuthFailure();
            else showToast('Failed to load price history', 'error');
        } finally {
            setHistoryLoading(false);
        }
    };

    useEffect(() => { fetchPackages(); }, []);
    useEffect(() => {
        if (activeTab === 'history') fetchPriceHistory(selectedPackage === 'all' ? null : selectedPackage, year);
    }, [activeTab, selectedPackage, year]);

    const openAddModal = () => { setModalMode('add'); setFormData(EMPTY_FORM); setShowModal(true); };

    const openEditModal = (pkg) => {
        setModalMode('edit');
        setEditingPackage(pkg);
        setFormData({
            ...EMPTY_FORM,
            name: pkg.name, old_price: pkg.old_price || '', price: pkg.price,
            discount: pkg.discount || '', color: pkg.color || '#111111'
        });
        setShowModal(true);
    };

    const closeModal = () => { setShowModal(false); setEditingPackage(null); setFormData(EMPTY_FORM); };

    const handleSubmit = async () => {
        if (!checkAuth()) return;
        if (!formData.name || !formData.price) return showToast('Please fill all required fields', 'error');

        const price = parseFloat(formData.price) || 0;
        const old_price = parseFloat(formData.old_price) || 0;
        const discount = parseFloat(formData.discount) || 0;
        if (discount > price) return showToast('The discount cannot be more than the price.', 'error');

        const payload = { name: formData.name, old_price, price, discount, final_price: price - discount, color: formData.color };

        // month the new price starts: always on add; on edit only if the price or the month was changed
        const priceChanged = editingPackage
            && (Math.abs(price - (parseFloat(editingPackage.price) || 0)) > 0.001
                || Math.abs(discount - (parseFloat(editingPackage.discount) || 0)) > 0.001);
        if (modalMode === 'add' || priceChanged || formData.dateTouched) {
            payload.price_year = formData.price_year;
            payload.price_month = formData.price_month;
        }
        // month the old price started (optional)
        if (old_price > 0 && formData.old_year && formData.old_month) {
            const oldKey = formData.old_year * 12 + formData.old_month;
            const newKey = formData.price_year * 12 + formData.price_month;
            if (oldKey >= newKey) return showToast('The old price month must be before the new price month.', 'error');
            payload.old_price_year = formData.old_year;
            payload.old_price_month = formData.old_month;
        }

        setLoading(true);
        try {
            const res = modalMode === 'add'
                ? await axios.post(`${API_BASE_URL}/packages`, payload, { headers: getAuthHeaders() })
                : await axios.put(`${API_BASE_URL}/packages/${editingPackage.id}`, payload, { headers: getAuthHeaders() });

            if (res.data.success === true) {
                showToast(res.data.message || (modalMode === 'add' ? 'Package added successfully!' : 'Package updated successfully!'));
                closeModal();
                fetchPackages();
                if (activeTab === 'history') fetchPriceHistory(selectedPackage === 'all' ? null : selectedPackage, year);
            } else {
                showToast(res.data.message || 'Request failed', 'error');
            }
        } catch (err) {
            console.error(err);
            if (err.response?.status === 401) handleAuthFailure((m) => showToast(m, 'error'));
            else {
                const errs = err.response?.data?.errors;
                const first = errs && Object.values(errs)[0];
                showToast((Array.isArray(first) ? first[0] : first) || err.response?.data?.message || 'Request failed', 'error');
            }
        } finally {
            setLoading(false);
        }
    };

    const confirmDelete = async () => {
        if (!deletingPackage || !checkAuth()) return;
        setLoading(true);
        try {
            const res = await axios.delete(`${API_BASE_URL}/packages/${deletingPackage.id}`, { headers: getAuthHeaders() });
            if (res.data.success === true) {
                showToast('Package deleted successfully!');
                if (selectedPackage === String(deletingPackage.id)) setSelectedPackage('all');
                fetchPackages();
            } else {
                showToast(res.data.message || 'Delete failed', 'error');
            }
            setDeletingPackage(null);
        } catch (err) {
            console.error('Error deleting package:', err);
            if (err.response?.status === 401) handleAuthFailure((m) => showToast(m, 'error'));
            else showToast(err.response?.data?.message || 'Failed to delete package', 'error');
        } finally {
            setLoading(false);
        }
    };

    const calculateFinalPrice = () => (parseFloat(formData.price) || 0) - (parseFloat(formData.discount) || 0);

    const historyChanges = allChanges(packageData.history);
    const historyHasData = (packageData.history?.datasets || []).some(ds => (ds.data || []).some(v => v !== null));

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
            legend: { position: 'top', labels: { font: { size: 12 }, usePointStyle: true, boxWidth: 10, color: theme.text } },
            tooltip: {
                filter: (item) => item.raw !== null,
                callbacks: {
                    title: (items) => (items[0] ? `${items[0].label} ${year}` : ''),
                    label: (ctx) => `${ctx.dataset.label || ''}: ${formatPrice(ctx.raw)}`,
                    afterLabel: tooltipAfterLabel
                }
            }
        },
        scales: {
            x: {
                ticks: { color: theme.textLight }, grid: { color: theme.border },
                title: { display: true, text: `Months (${year})`, color: theme.textLight }
            },
            y: { beginAtZero: false, ticks: { callback: (v) => formatPrice(v), color: theme.textLight }, grid: { color: theme.border } }
        }
    };

    const tabs = [
        { key: 'packages', label: 'Packages', icon: 'bi-box-seam' },
        { key: 'history', label: 'Price History', icon: 'bi-graph-up' },
        { key: 'insights', label: 'Insights', icon: 'bi-lightbulb' }
    ];

    const pillStyle = (isActive) => ({
        padding: '8px 18px', borderRadius: '999px', cursor: 'pointer', fontSize: '13px', fontWeight: 500,
        backgroundColor: isActive ? accent : 'transparent',
        color: isActive ? accentOn : theme.text,
        border: `1px solid ${theme.border}`
    });

    return (
        <div style={{ backgroundColor: theme.bg, minHeight: '100vh' }} className="container-fluid p-0">
            <div className="d-flex">
                <Sidebar theme={theme} isCollapsed={isCollapsed} activeView="users" />

                <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }} className="flex-grow-1">
                    <Header theme={theme} isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} toggleSidebar={toggleSidebar} />

                    <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
                        <div style={{ padding: '24px' }}>
                            {/* Header */}
                            <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
                                <div>
                                    <h2 style={{ color: theme.text, fontWeight: 700 }}>
                                        <i className="bi bi-graph-up me-2"></i>Package Management
                                    </h2>
                                    <p style={{ color: theme.textLight, margin: 0 }}>Manage your package pricing, discounts, and view historical trends</p>
                                </div>
                                <button
                                    onClick={openAddModal}
                                    disabled={loading}
                                    style={{ backgroundColor: accent, color: accentOn, border: 'none', padding: '10px 22px', borderRadius: '10px', fontWeight: 600, fontSize: '14px', cursor: 'pointer' }}
                                >
                                    <i className="bi bi-plus-circle me-2"></i>Add New Package
                                </button>
                            </div>

                            {authError && (
                                <div className="alert" role="alert" style={{ border: `1px solid ${theme.border}`, backgroundColor: theme.card, color: theme.text }}>
                                    <i className="bi bi-exclamation-triangle-fill me-2"></i>{authError}
                                </div>
                            )}

                            {/* Tabs */}
                            <div className="d-flex gap-2 mb-4 flex-wrap">
                                {tabs.map(tab => (
                                    <button
                                        key={tab.key}
                                        onClick={() => setActiveTab(tab.key)}
                                        style={{
                                            padding: '9px 20px', borderRadius: '999px', cursor: 'pointer', fontWeight: 500, fontSize: '14px',
                                            backgroundColor: activeTab === tab.key ? accent : 'transparent',
                                            color: activeTab === tab.key ? accentOn : theme.text,
                                            border: `1px solid ${activeTab === tab.key ? accent : theme.border}`
                                        }}
                                    >
                                        <i className={`bi ${tab.icon} me-2`}></i>{tab.label}
                                    </button>
                                ))}
                            </div>

                            {/* Packages Tab */}
                            {activeTab === 'packages' && (
                                loading && packageData.current.length === 0 ? (
                                    <div className="text-center py-5">
                                        <div className="spinner-border" style={{ color: accent }} role="status"></div>
                                        <p className="mt-3" style={{ color: theme.textLight }}>Loading packages...</p>
                                    </div>
                                ) : packageData.current.length === 0 ? (
                                    <div className="text-center py-5" style={{ backgroundColor: theme.card, border: `1px solid ${theme.border}`, borderRadius: '16px' }}>
                                        <i className="bi bi-box-seam display-4 d-block mb-3" style={{ opacity: 0.4 }}></i>
                                        <h5 style={{ color: theme.text }}>No Packages Found</h5>
                                        <p style={{ color: theme.textLight }}>Click "Add New Package" to create your first package.</p>
                                    </div>
                                ) : (
                                    <div className="row g-3">
                                        {packageData.current.map(pkg => {
                                            const finalPrice = getFinalPrice(pkg);
                                            return (
                                                <div className="col-6 col-md-4 col-lg-3" key={pkg.id}>
                                                    <div style={{ backgroundColor: theme.card, border: `1px solid ${theme.border}`, borderRadius: '16px', padding: '18px' }}>
                                                        <div className="d-flex justify-content-between align-items-start mb-3">
                                                            <div style={{ width: '42px', height: '42px', borderRadius: '10px', border: `1px solid ${theme.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                                <i className="bi bi-gem" style={{ color: theme.text, fontSize: '18px' }}></i>
                                                            </div>
                                                            <div className="d-flex gap-2">
                                                                <button onClick={() => openEditModal(pkg)} disabled={loading} style={{ background: 'transparent', border: 'none', color: theme.text, opacity: 0.7, cursor: 'pointer' }} title="Edit">
                                                                    <i className="bi bi-pencil"></i>
                                                                </button>
                                                                <button onClick={() => setDeletingPackage(pkg)} disabled={loading} style={{ background: 'transparent', border: 'none', color: theme.text, opacity: 0.7, cursor: 'pointer' }} title="Delete">
                                                                    <i className="bi bi-trash"></i>
                                                                </button>
                                                            </div>
                                                        </div>
                                                        <h6 style={{ color: theme.text, fontWeight: 600, marginBottom: '8px', fontSize: '15px' }}>{pkg.name}</h6>
                                                        <div className="mb-2">
                                                            <span style={{ fontSize: '20px', fontWeight: 700, color: theme.text }}>{formatPrice(finalPrice)}</span>
                                                            {parseFloat(pkg.discount) > 0 && (
                                                                <span style={{ fontSize: '12px', color: theme.textLight, textDecoration: 'line-through', marginLeft: '8px' }}>
                                                                    {formatPrice(pkg.price)}
                                                                </span>
                                                            )}
                                                        </div>
                                                        {parseFloat(pkg.discount) > 0 && (
                                                            <span style={{ border: `1px solid ${theme.text}`, color: theme.text, padding: '3px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: 600 }}>
                                                                Save {formatPrice(pkg.discount)}
                                                            </span>
                                                        )}
                                                        {parseFloat(pkg.old_price) > 0 && (
                                                            <div style={{ fontSize: '11px', color: theme.textLight, marginTop: '6px' }}>
                                                                Old Price: {formatPrice(pkg.old_price)}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )
                            )}

                            {/* History Tab */}
                            {activeTab === 'history' && (
                                <>
                                    <div className="d-flex gap-2 mb-4 flex-wrap align-items-center">
                                        <select
                                            value={year}
                                            onChange={(e) => setYear(Number(e.target.value))}
                                            disabled={historyLoading}
                                            style={{ ...pillStyle(true), appearance: 'auto', marginRight: '6px' }}
                                            aria-label="Year"
                                        >
                                            {years.map(y => <option key={y} value={y}>{y}</option>)}
                                        </select>

                                        <button onClick={() => setSelectedPackage('all')} disabled={historyLoading} style={pillStyle(selectedPackage === 'all')}>
                                            All Packages
                                        </button>
                                        {packageData.current.map(pkg => {
                                            const key = String(pkg.id);
                                            return (
                                                <button key={pkg.id} onClick={() => setSelectedPackage(key)} disabled={historyLoading} style={pillStyle(selectedPackage === key)}>
                                                    {pkg.name}
                                                </button>
                                            );
                                        })}
                                    </div>

                                    <div style={{ backgroundColor: theme.card, border: `1px solid ${theme.border}`, borderRadius: '16px', padding: '20px', height: '460px' }}>
                                        {historyLoading ? (
                                            <div className="text-center py-5">
                                                <div className="spinner-border" style={{ color: accent }} role="status"></div>
                                            </div>
                                        ) : !historyHasData ? (
                                            <div className="text-center py-5" style={{ color: theme.textLight }}>No price data for {year}.</div>
                                        ) : (
                                            <Line data={toChartData(packageData.history)} options={chartOptions} />
                                        )}
                                    </div>

                                    {/* Price changes of the year */}
                                    <div style={{ backgroundColor: theme.card, border: `1px solid ${theme.border}`, borderRadius: '16px', padding: '20px', marginTop: '16px' }}>
                                        <h5 className="mb-3" style={{ color: theme.text }}>
                                            <i className="bi bi-arrow-up-right-circle me-2"></i>Price changes in {year}
                                        </h5>
                                        {historyChanges.length === 0 ? (
                                            <p style={{ color: theme.textLight, margin: 0, fontSize: '14px' }}>No price change in {year}.</p>
                                        ) : (
                                            <div className="table-responsive">
                                                <table className="table table-sm mb-0" style={{ color: theme.text, '--bs-table-bg': 'transparent', '--bs-table-color': theme.text, borderColor: theme.border }}>
                                                    <thead>
                                                        <tr style={{ color: theme.textLight, fontSize: '12px' }}>
                                                            <th>Package</th>
                                                            <th>Month</th>
                                                            <th>Old price</th>
                                                            <th>New price</th>
                                                            <th className="text-end">Change</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {historyChanges.map((c, i) => (
                                                            <tr key={i} style={{ fontSize: '14px' }}>
                                                                <td>
                                                                    <span style={{ display: 'inline-block', width: '10px', height: '10px', borderRadius: '50%', background: c.color, marginRight: '8px' }}></span>
                                                                    {c.label}
                                                                </td>
                                                                <td>{c.month}</td>
                                                                <td style={{ color: theme.textLight }}>{formatPrice(c.from)}</td>
                                                                <td style={{ fontWeight: 600 }}>{formatPrice(c.to)}</td>
                                                                <td className="text-end" style={{ fontWeight: 700, color: c.type === 'up' ? UP_COLOR : DOWN_COLOR }}>
                                                                    {c.type === 'up' ? '▲ +' : '▼ '}{formatPrice(Math.abs(c.diff))}
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </div>

                                    {/* Add / edit the price of any month (old prices too) */}
                                    {packageData.current.length > 0 && (
                                        <PackagePriceRecords
                                            theme={theme}
                                            packages={packageData.current}
                                            selectedId={selectedPackage}
                                            showToast={showToast}
                                            onAuthFailure={() => handleAuthFailure((m) => showToast(m, 'error'))}
                                            onChanged={() => {
                                                fetchPackages();
                                                fetchPriceHistory(selectedPackage === 'all' ? null : selectedPackage, year);
                                            }}
                                        />
                                    )}
                                </>
                            )}

                            {/* Insights Tab */}
                            {activeTab === 'insights' && (
                                <div className="row g-3">
                                    <div className="col-md-6">
                                        <div style={{ backgroundColor: theme.card, border: `1px solid ${theme.border}`, borderRadius: '16px', padding: '20px' }}>
                                            <h5 className="mb-3" style={{ color: theme.text }}><i className="bi bi-graph-up-arrow me-2"></i>Price Trends</h5>
                                            {packageData.current.map(pkg => (
                                                <div className="mb-3" key={pkg.id}>
                                                    <div className="d-flex justify-content-between mb-2" style={{ color: theme.text }}>
                                                        <span>{pkg.name}</span>
                                                        <span>{parseFloat(pkg.discount) > 0 ? `-${formatPrice(pkg.discount)}` : 'No Discount'}</span>
                                                    </div>
                                                    <div style={{ height: '8px', borderRadius: '4px', backgroundColor: theme.border }}>
                                                        <div style={{
                                                            height: '100%', borderRadius: '4px', backgroundColor: accent,
                                                            width: `${Math.min((parseFloat(pkg.discount) / parseFloat(pkg.price)) * 100 || 0, 100)}%`
                                                        }}></div>
                                                    </div>
                                                    <div className="d-flex justify-content-between mt-1" style={{ fontSize: '11px', color: theme.textLight }}>
                                                        <span>Final: {formatPrice(getFinalPrice(pkg))}</span>
                                                        <span>Discount: {formatPrice(pkg.discount)}</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="col-md-6">
                                        <div style={{ backgroundColor: theme.card, border: `1px solid ${theme.border}`, borderRadius: '16px', padding: '20px' }}>
                                            <h5 className="mb-3" style={{ color: theme.text }}><i className="bi bi-star me-2"></i>Recommendations</h5>
                                            {packageData.current.filter(p => parseFloat(p.discount) > 0).length > 0 && (
                                                <div className="mb-3 p-3 rounded" style={{ backgroundColor: theme.bg, color: theme.text }}>
                                                    <i className="bi bi-lightbulb me-2"></i>
                                                    <strong>Best Value:</strong> {packageData.current.find(p => parseFloat(p.discount) > 0)?.name} with {formatPrice(packageData.current.find(p => parseFloat(p.discount) > 0)?.discount)} discount
                                                </div>
                                            )}
                                            <div className="mb-3 p-3 rounded" style={{ backgroundColor: theme.bg, color: theme.text }}>
                                                <i className="bi bi-graph-up me-2"></i>
                                                <strong>Total Packages:</strong> {packageData.current.length} active packages
                                            </div>
                                            <div className="p-3 rounded" style={{ backgroundColor: theme.bg, color: theme.text }}>
                                                <i className="bi bi-bar-chart me-2"></i>
                                                <strong>Average Price:</strong> {formatPrice(packageData.current.reduce((sum, p) => sum + parseFloat(p.price), 0) / (packageData.current.length || 1))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                        <Footer theme={theme} />
                    </div>
                </div>
            </div>

            {/* Add/Edit Modal */}
            {showModal && (
                <Modal
                    theme={theme}
                    title={modalMode === 'add' ? 'Add New Package' : 'Edit Package'}
                    onClose={closeModal}
                    footer={<>
                        <button onClick={handleSubmit} disabled={loading} className="flex-fill btn" style={{ backgroundColor: accent, color: accentOn, border: 'none' }}>
                            {loading ? (<><span className="spinner-border spinner-border-sm me-2"></span>Processing...</>) : (modalMode === 'add' ? 'Add Package' : 'Update Package')}
                        </button>
                        <button onClick={closeModal} disabled={loading} className="flex-fill btn btn-outline-dark">Cancel</button>
                    </>}
                >
                    <div className="mb-3">
                        <label style={{ fontWeight: 600, fontSize: '13px', marginBottom: '6px', display: 'block' }}>
                            Package Name <span className="text-danger">*</span>
                        </label>
                        <input style={fieldStyle} placeholder="Enter package name (e.g., Premium Package)" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} disabled={loading} />
                    </div>

                    <div className="row g-3 mb-3">
                        <div className="col-6">
                            <label style={{ fontWeight: 600, fontSize: '13px', marginBottom: '6px', display: 'block' }}>Old Price <span style={{ color: theme.textLight, fontWeight: 400, fontSize: '12px' }}>(Optional)</span></label>
                            <input type="number" min="0" style={fieldStyle} placeholder="0" value={formData.old_price} onChange={(e) => setFormData({ ...formData, old_price: e.target.value })} disabled={loading} />
                            <div style={{ fontSize: '11px', color: theme.textLight, marginTop: '8px' }}>Old price was from</div>
                            <MonthYearPicker
                                theme={theme}
                                optional
                                year={formData.old_year}
                                month={formData.old_month}
                                disabled={loading || !(parseFloat(formData.old_price) > 0)}
                                onChange={({ year: y, month: m }) => setFormData({ ...formData, old_year: y, old_month: m })}
                            />
                        </div>
                        <div className="col-6">
                            <label style={{ fontWeight: 600, fontSize: '13px', marginBottom: '6px', display: 'block' }}>New Price <span className="text-danger">*</span></label>
                            <input type="number" min="0" style={fieldStyle} placeholder="Enter price" value={formData.price} onChange={(e) => setFormData({ ...formData, price: e.target.value })} disabled={loading} />
                            <div style={{ fontSize: '11px', color: theme.textLight, marginTop: '8px' }}>New price starts from</div>
                            <MonthYearPicker
                                theme={theme}
                                year={formData.price_year}
                                month={formData.price_month}
                                disabled={loading}
                                onChange={({ year: y, month: m }) => setFormData({ ...formData, price_year: y || THIS_YEAR, price_month: m || THIS_MONTH, dateTouched: true })}
                            />
                        </div>
                    </div>

                    <div className="mb-3">
                        <label style={{ fontWeight: 600, fontSize: '13px', marginBottom: '6px', display: 'block' }}>Discount (Amount) <span style={{ color: theme.textLight, fontWeight: 400, fontSize: '12px' }}>(Optional)</span></label>
                        <input type="number" min="0" style={fieldStyle} placeholder="Enter discount amount" value={formData.discount} onChange={(e) => setFormData({ ...formData, discount: e.target.value })} disabled={loading} />
                    </div>

                    <div className="mb-3">
                        <label style={{ fontWeight: 600, fontSize: '13px', marginBottom: '6px', display: 'block' }}>Package Color</label>
                        <div className="d-flex align-items-center gap-3">
                            <input type="color" style={{ width: '46px', height: '46px', borderRadius: '10px', border: `1px solid ${theme.border}`, cursor: 'pointer', padding: '2px' }} value={formData.color} onChange={(e) => setFormData({ ...formData, color: e.target.value })} disabled={loading} />
                            <div style={{ padding: '8px 16px', border: `1px solid ${theme.border}`, borderRadius: '8px', color: theme.text, fontWeight: 500, fontSize: '14px' }}>
                                Color Preview
                            </div>
                        </div>
                    </div>

                    {formData.price && (
                        <div style={{ backgroundColor: theme.bg, borderRadius: '12px', padding: '16px' }}>
                            <div className="d-flex justify-content-between py-1">
                                <span style={{ fontSize: '13px', color: theme.text }}>
                                    Old Price{formData.old_year && formData.old_month ? ` (from ${MONTHS[formData.old_month - 1]} ${formData.old_year})` : ''}
                                </span>
                                <span style={{ color: theme.textLight, textDecoration: 'line-through', fontSize: '14px' }}>{formatPrice(formData.old_price)}</span>
                            </div>
                            <div className="d-flex justify-content-between py-1">
                                <span style={{ fontSize: '13px', color: theme.text }}>
                                    New Price (from {MONTHS[formData.price_month - 1]} {formData.price_year})
                                </span>
                                <span style={{ color: theme.text, fontSize: '14px', fontWeight: 600 }}>{formatPrice(formData.price)}</span>
                            </div>
                            {parseFloat(formData.discount) > 0 ? (
                                <>
                                    <div className="d-flex justify-content-between py-1">
                                        <span style={{ fontSize: '13px', color: theme.text }}>Discount</span>
                                        <span style={{ color: theme.text, fontSize: '14px', fontWeight: 600 }}>-{formatPrice(formData.discount)}</span>
                                    </div>
                                    <div className="d-flex justify-content-between align-items-center pt-2 mt-1" style={{ borderTop: `1px solid ${theme.border}` }}>
                                        <span style={{ fontSize: '14px', fontWeight: 700, color: theme.text }}>Final Price</span>
                                        <span style={{ border: `2px solid ${theme.text}`, borderRadius: '8px', padding: '6px 14px', fontWeight: 700, fontSize: '18px', color: theme.text }}>
                                            {formatPrice(calculateFinalPrice())}
                                        </span>
                                    </div>
                                </>
                            ) : (
                                <div className="d-flex justify-content-between align-items-center pt-2 mt-1" style={{ borderTop: `1px solid ${theme.border}` }}>
                                    <span style={{ fontSize: '14px', fontWeight: 700, color: theme.text }}>Final Price</span>
                                    <span style={{ border: `2px solid ${theme.text}`, borderRadius: '8px', padding: '6px 14px', fontWeight: 700, fontSize: '18px', color: theme.text }}>
                                        {formatPrice(formData.price)}
                                    </span>
                                </div>
                            )}
                            {formData.old_price && parseFloat(formData.old_price) > parseFloat(formData.price) && (
                                <div className="pt-2" style={{ fontSize: '12px', color: theme.text }}>
                                    <i className="bi bi-arrow-down me-1"></i>
                                    You saved {formatPrice(parseFloat(formData.old_price) - parseFloat(formData.price))}
                                </div>
                            )}
                        </div>
                    )}
                </Modal>
            )}

            {/* Delete Confirmation Modal */}
            {deletingPackage && (
                <div
                    style={{
                        position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.65)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        zIndex: 2000, padding: '20px', animation: 'fadeIn .2s ease'
                    }}
                    onClick={(e) => e.target === e.currentTarget && !loading && setDeletingPackage(null)}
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
                        <h5 style={{ margin: '0 0 8px', fontWeight: 600 }}>Delete this package?</h5>
                        <p style={{ margin: '0 0 22px', color: theme.textLight, fontSize: '14px' }}>
                            "<strong>{deletingPackage.name}</strong>" will be permanently removed. This can't be undone.
                        </p>
                        <div className="d-flex gap-2">
                            <button onClick={() => setDeletingPackage(null)} disabled={loading} className="btn btn-outline-dark flex-fill">Cancel</button>
                            <button onClick={confirmDelete} disabled={loading} className="btn flex-fill" style={{ backgroundColor: accent, color: accentOn, border: 'none' }}>
                                {loading ? 'Deleting...' : 'Delete'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Toast */}
            {toast.show && (
                <div style={{
                    position: 'fixed', bottom: '20px', right: '20px', zIndex: 2000,
                    padding: '12px 20px', borderRadius: '10px', fontSize: '14px', fontWeight: 500,
                    backgroundColor: accent, color: accentOn
                }}>
                    {toast.message}
                </div>
            )}

            <style jsx>{`
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                @keyframes slideUp { from { transform: translateY(24px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
                .form-control, .form-select { background-color: ${theme.bg} !important; color: ${theme.text} !important; border-color: ${theme.border} !important; }
                ::-webkit-scrollbar { width: 6px; height: 6px; }
                ::-webkit-scrollbar-track { background: ${theme.bg}; }
                ::-webkit-scrollbar-thumb { background: ${theme.border}; border-radius: 10px; }
            `}</style>
        </div>
    );
};

export default Packagestatistics;
