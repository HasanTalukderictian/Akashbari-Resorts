import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import Header from './Header';
import Sidebar from './Sidebar';
import Footer from './Footer';

// ---------- Config ----------
const API_BASE = import.meta.env.VITE_BASE_URL || 'https://backend.akashbariresort.com/api';
// ⚠️ QR এর ভেতরে এই domain লেখা থাকবে — print করার আগে final domain দিন
const SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://test.akashbariresort.com').replace(/\/+$/, '');
// ⚠️ Website এ About page এর route যেটা (App.jsx এ দেখে নিন): '/about' বা '/about-us'
const ABOUT_PATH = '/about';

const brandColor = '#5e2e10';
const brandDark = '#3d1f0a';
const brandTint = '#f6eee9';

export const memberProfileUrl = (id) => `${SITE_URL}/team/${id}`;

// ---------- Helpers ----------
const makeQr = (text) =>
    QRCode.toDataURL(text, {
        width: 600,
        margin: 2,
        errorCorrectionLevel: 'H',
        color: { dark: brandDark, light: '#ffffff' },
    });

const loadImage = (src) =>
    new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
    });

// লেখা বেশি লম্বা হলে font ছোট করে দেয়
const fitFont = (ctx, text, maxWidth, size, weight) => {
    let s = size;
    ctx.font = `${weight} ${s}px sans-serif`;
    while (ctx.measureText(text).width > maxWidth && s > 12) {
        s -= 1;
        ctx.font = `${weight} ${s}px sans-serif`;
    }
};

// QR + নাম + পদ — একটা PNG card
const buildCardImage = async (qrDataUrl, member) => {
    const W = 700;
    const H = 880;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = brandColor;
    ctx.fillRect(0, 0, W, 14);
    ctx.fillRect(0, H - 14, W, 14);

    const qr = await loadImage(qrDataUrl);
    ctx.drawImage(qr, 50, 40, 600, 600);

    ctx.textAlign = 'center';

    const name = member.name || 'Team Member';
    ctx.fillStyle = '#1d1d1d';
    fitFont(ctx, name, 620, 38, 700);
    ctx.fillText(name, W / 2, 710);

    if (member.designation) {
        ctx.fillStyle = brandColor;
        fitFont(ctx, member.designation, 620, 26, 600);
        ctx.fillText(member.designation, W / 2, 755);
    }

    ctx.fillStyle = '#8a6a55';
    ctx.font = '400 20px sans-serif';
    ctx.fillText('Scan to view profile • Akashbari', W / 2, 830);

    return canvas.toDataURL('image/png');
};

const slugify = (s) =>
    (s || 'member').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'member';

const downloadDataUrl = (dataUrl, filename) => {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
};

const copyText = async (text) => {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        return ok;
    }
};

// ---------- Component ----------
// members prop দিলে সেটা ব্যবহার করবে, না দিলে নিজে API থেকে আনবে
const TeamQrCodes = ({ theme: propsTheme, members: membersProp }) => {
    // ----- Layout (HappyClientsection এর মতো) -----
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
    const dark = !!theme.isDarkMode;

    const toggleSidebar = () => setIsCollapsed(!isCollapsed);
    const toggleDarkMode = () => setIsDarkMode(!isDarkMode);

    const styles = {
        container: { backgroundColor: theme.bg, minHeight: '100vh', transition: 'all 0.3s ease' },
        mainArea: { height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' },
        contentContainer: { flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' },
        contentScroll: { flex: '1 0 auto', padding: '24px' },
        footerWrapper: { flexShrink: 0 }
    };

    // Theme অনুযায়ী রং (CSS variable)
    const themeVars = {
        '--tq-card': theme.card,
        '--tq-text': theme.text,
        '--tq-border': dark ? theme.border : `${brandColor}26`,
        '--tq-muted': dark ? '#a3a3a3' : '#8a6a55',
        '--tq-accent': dark ? '#e0b48f' : brandColor,
        '--tq-soft': dark ? 'rgba(255,255,255,0.06)' : brandTint,
        '--tq-input': dark ? 'rgba(255,255,255,0.05)' : '#ffffff',
    };

    // ----- Data -----
    const [members, setMembers] = useState(membersProp || []);
    const [loading, setLoading] = useState(!membersProp);
    const [error, setError] = useState(null);
    const [qrMap, setQrMap] = useState({});
    const [search, setSearch] = useState('');
    const [copiedId, setCopiedId] = useState(null);
    const [downloadingId, setDownloadingId] = useState(null);

    // Members load
    useEffect(() => {
        if (membersProp) {
            setMembers(membersProp);
            return;
        }
        const controller = new AbortController();
        (async () => {
            try {
                setLoading(true);
                setError(null);
                const res = await fetch(`${API_BASE}/team-members`, {
                    signal: controller.signal,
                    headers: { Accept: 'application/json' },
                });
                const result = await res.json().catch(() => ({}));
                if (res.ok && result.status === true) setMembers(result.data || []);
                else setError(result.message || 'Failed to load team members');
            } catch (err) {
                if (err.name !== 'AbortError') setError('Network error. Please try again.');
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        })();
        return () => controller.abort();
    }, [membersProp]);

    // QR তৈরি
    useEffect(() => {
        let cancelled = false;
        (async () => {
            const entries = await Promise.all(
                members.map(async (m) => {
                    try {
                        return [m.id, await makeQr(memberProfileUrl(m.id))];
                    } catch {
                        return [m.id, null];
                    }
                })
            );
            if (!cancelled) setQrMap(Object.fromEntries(entries));
        })();
        return () => { cancelled = true; };
    }, [members]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return members;
        return members.filter((m) =>
            [m.name, m.designation, m.team_name, m.department]
                .filter(Boolean)
                .some((v) => v.toLowerCase().includes(q))
        );
    }, [members, search]);

    const handleDownload = async (member) => {
        const qr = qrMap[member.id];
        if (!qr) return;
        setDownloadingId(member.id);
        try {
            const png = await buildCardImage(qr, member);
            downloadDataUrl(png, `qr-${slugify(member.name)}-${member.id}.png`);
        } finally {
            setDownloadingId(null);
        }
    };

    const handleCopy = async (member) => {
        if (await copyText(memberProfileUrl(member.id))) {
            setCopiedId(member.id);
            setTimeout(() => setCopiedId(null), 1800);
        }
    };

    return (
        <div style={styles.container} className="container-fluid p-0 tq-root">
            <div className="d-flex">
                <div className="no-print">
                    <Sidebar theme={theme} isCollapsed={isCollapsed} activeView="teamqr" />
                </div>

                <div style={styles.mainArea} className="flex-grow-1 tq-main">
                    <div className="no-print">
                        <Header
                            theme={theme}
                            isDarkMode={isDarkMode}
                            toggleDarkMode={toggleDarkMode}
                            toggleSidebar={toggleSidebar}
                        />
                    </div>

                    <div style={styles.contentContainer} className="tq-content">
                        <div style={styles.contentScroll} className="tq-scroll">
                            <div className="tq-page" style={themeVars}>
                                {/* Toolbar */}
                                <div className="tq-toolbar no-print">
                                    <div>
                                        <h4 className="tq-title">
                                            <i className="bi bi-qr-code me-2"></i>Team QR Codes
                                        </h4>
                                        <small className="tq-sub">
                                            Scan করলে website এ ওই member এর profile খুলবে
                                        </small>
                                    </div>
                                    <div className="tq-actions">
                                        <div className="tq-search">
                                            <i className="bi bi-search"></i>
                                            <input
                                                type="text"
                                                placeholder="Search name, designation, team..."
                                                value={search}
                                                onChange={(e) => setSearch(e.target.value)}
                                            />
                                        </div>
                                        <button
                                            className="tq-btn tq-btn-solid"
                                            onClick={() => window.print()}
                                            disabled={!filtered.length}
                                        >
                                            <i className="bi bi-printer"></i> Print All
                                        </button>
                                    </div>
                                </div>

                                <div className="tq-domain no-print">
                                    <i className="bi bi-info-circle"></i>
                                    Phone দিয়ে test করলে একবারে শুধু একটা QR camera তে রাখুন
                                    <span className="tq-count">{members.length} members</span>
                                </div>

                                {loading ? (
                                    <div className="text-center py-5">
                                        <div className="spinner-border" style={{ color: 'var(--tq-accent)' }} role="status" />
                                        <p className="mt-3 tq-sub">Loading team members...</p>
                                    </div>
                                ) : error ? (
                                    <div className="text-center py-5 text-danger">⚠️ {error}</div>
                                ) : filtered.length === 0 ? (
                                    <div className="text-center py-5 tq-sub">No team members found.</div>
                                ) : (
                                    <div className="tq-grid">
                                        {filtered.map((member) => (
                                            <div className="tq-card" key={member.id}>
                                                <div className="tq-qr">
                                                    {qrMap[member.id] ? (
                                                        <img src={qrMap[member.id]} alt={`QR for ${member.name}`} />
                                                    ) : (
                                                        <div className="spinner-border spinner-border-sm" style={{ color: brandColor }} />
                                                    )}
                                                </div>

                                                <h5 className="tq-name">{member.name}</h5>
                                                {member.designation && <div className="tq-desig">{member.designation}</div>}
                                                {member.team_name && <div className="tq-team">{member.team_name}</div>}

                                                <div className="tq-card-actions no-print">
                                                    <button
                                                        className="tq-btn tq-btn-solid"
                                                        onClick={() => handleDownload(member)}
                                                        disabled={!qrMap[member.id] || downloadingId === member.id}
                                                    >
                                                        {downloadingId === member.id ? (
                                                            <span className="spinner-border spinner-border-sm" />
                                                        ) : (
                                                            <i className="bi bi-download"></i>
                                                        )}
                                                        PNG
                                                    </button>
                                                    <button className="tq-btn tq-btn-outline" onClick={() => handleCopy(member)}>
                                                        <i className={`bi ${copiedId === member.id ? 'bi-check2' : 'bi-clipboard'}`}></i>
                                                        {copiedId === member.id ? 'Copied' : 'Link'}
                                                    </button>
                                                    <a
                                                        className="tq-btn tq-btn-outline"
                                                        href={memberProfileUrl(member.id)}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        title="Open profile"
                                                    >
                                                        <i className="bi bi-box-arrow-up-right"></i>
                                                    </a>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div style={styles.footerWrapper} className="no-print">
                            <Footer theme={theme} />
                        </div>
                    </div>
                </div>
            </div>

            <style>{`
                .tq-page { color: var(--tq-text); }
                .tq-toolbar {
                    display: flex; justify-content: space-between; align-items: center;
                    flex-wrap: wrap; gap: 14px; margin-bottom: 12px;
                }
                .tq-title { margin: 0 0 2px; font-weight: 700; color: var(--tq-accent); }
                .tq-sub { color: var(--tq-muted); }
                .tq-actions { display: flex; gap: 10px; flex-wrap: wrap; }
                .tq-search {
                    display: flex; align-items: center; gap: 8px;
                    background: var(--tq-input); border: 1px solid var(--tq-border); border-radius: 10px;
                    padding: 0 12px; min-width: 260px;
                }
                .tq-search i { color: var(--tq-accent); }
                .tq-search input {
                    border: 0; outline: 0; padding: 9px 0; width: 100%;
                    background: transparent; color: var(--tq-text);
                }
                .tq-search input::placeholder { color: var(--tq-muted); }
                .tq-domain {
                    display: flex; align-items: center; flex-wrap: wrap; gap: 6px;
                    background: var(--tq-soft); color: var(--tq-accent); border-radius: 10px;
                    padding: 8px 14px; font-size: 0.85rem; margin-bottom: 18px;
                    overflow-wrap: anywhere;
                }
                .tq-domain code { color: var(--tq-accent); font-weight: 600; }
                .tq-count {
                    margin-left: auto; font-weight: 700; font-size: 0.78rem;
                    padding: 2px 10px; border-radius: 999px;
                    background: var(--tq-card); border: 1px solid var(--tq-border);
                }

                .tq-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
                    gap: 18px;
                }
                .tq-card {
                    background: var(--tq-card); border: 1px solid var(--tq-border); border-top: 4px solid ${brandColor};
                    border-radius: 14px; padding: 16px; text-align: center;
                    box-shadow: 0 4px 14px rgba(94, 46, 16, 0.06);
                    display: flex; flex-direction: column; align-items: center;
                    transition: transform 0.25s ease, box-shadow 0.25s ease;
                }
                .tq-card:hover { transform: translateY(-4px); box-shadow: 0 12px 26px rgba(94, 46, 16, 0.14); }
                .tq-qr {
                    width: 100%; aspect-ratio: 1 / 1; max-width: 200px;
                    display: flex; align-items: center; justify-content: center;
                    margin-bottom: 10px; background: #fff; border-radius: 10px; padding: 6px;
                }
                .tq-qr img { width: 100%; height: 100%; object-fit: contain; }
                .tq-name { font-size: 1rem; font-weight: 700; margin: 0 0 2px; color: var(--tq-text); }
                .tq-desig { font-size: 0.85rem; font-weight: 600; color: var(--tq-accent); }
                .tq-team { font-size: 0.75rem; color: var(--tq-muted); margin-top: 2px; }
                .tq-card-actions { display: flex; gap: 6px; margin-top: 12px; width: 100%; }
                .tq-card-actions .tq-btn { flex: 1; }
                .tq-card-actions a.tq-btn { flex: 0 0 40px; }

                .tq-btn {
                    display: inline-flex; align-items: center; justify-content: center; gap: 6px;
                    padding: 8px 12px; border-radius: 8px; font-size: 0.82rem; font-weight: 600;
                    cursor: pointer; text-decoration: none; transition: all 0.2s ease;
                }
                .tq-btn:disabled { opacity: 0.6; cursor: not-allowed; }
                .tq-btn-solid { background: ${brandColor}; color: #fff; border: 1px solid ${brandColor}; }
                .tq-btn-solid:hover:not(:disabled) { background: ${brandDark}; color: #fff; }
                .tq-btn-outline { background: transparent; color: var(--tq-accent); border: 1px solid var(--tq-accent); }
                .tq-btn-outline:hover { background: var(--tq-soft); color: var(--tq-accent); }

                @media (max-width: 576px) {
                    .tq-search { min-width: 0; flex: 1; }
                    .tq-actions { width: 100%; }
                    .tq-grid { grid-template-columns: repeat(2, 1fr); gap: 12px; }
                    .tq-count { margin-left: 0; }
                }

                /* Print: Sidebar/Header/Footer বাদ — শুধু QR card, পাতায় ৩টা করে */
                @media print {
                    .no-print { display: none !important; }
                    .tq-root { background: #fff !important; }
                    .tq-main, .tq-content { height: auto !important; overflow: visible !important; }
                    .tq-scroll { padding: 0 !important; }
                    .tq-page {
                        --tq-card: #fff; --tq-text: #1d1d1d; --tq-muted: #8a6a55;
                        --tq-accent: ${brandColor}; --tq-border: ${brandColor}26;
                    }
                    .tq-grid { grid-template-columns: repeat(3, 1fr); gap: 12px; }
                    .tq-card {
                        box-shadow: none; break-inside: avoid; page-break-inside: avoid;
                        -webkit-print-color-adjust: exact; print-color-adjust: exact;
                    }
                }
            `}</style>
        </div>
    );
};

export default TeamQrCodes;