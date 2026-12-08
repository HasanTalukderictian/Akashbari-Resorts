import React, { useState, useEffect, useMemo } from 'react';
import { Line } from 'react-chartjs-2';
import axios from 'axios';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { MONTHS, formatPrice } from './packageChart';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

/**
 * MODE:
 *  'trend'  → A: প্রতিটা line একদম সোজা (বছরের গড় বৃদ্ধি), ছবির মতো fan
 *  'actual' → B: প্রতিটা dot সেই মাসের আসল দাম
 */
const MODE = 'trend';

const API_BASE_URL = import.meta.env.VITE_BASE_URL;
const THIS_YEAR = new Date().getFullYear();
const BRAND = '#5e2e10';
const AXIS_COLOR = '#3d1f0a';
const ORIGIN_LABEL = '';

// প্রতিটা package এর আলাদা, সহজে চেনা যায় এমন রঙ
const PALETTE = [
  '#5eeb34', // green
  '#162ddb', // blue
  '#eb0c1e', // red
  '#5e2e10', // brand brown (background color)
  '#d97706', // amber
  '#7c3aed', // purple
  '#0e7490', // teal
  '#db2777', // pink
];

/** হালকা রঙের উপর কালো লেখা, গাঢ় রঙের উপর সাদা লেখা */
const textOn = (hex) => {
  const h = String(hex || '').replace('#', '');
  if (h.length !== 6) return '#fff';
  const n = parseInt(h, 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.6 ? '#1a1a1a' : '#fff';
};

// ---------- Helpers ----------
const isNum = (v) => v !== null && v !== undefined && !Number.isNaN(v);

/** ৳6,50,000 -> ৳6.5L */
const shortPrice = (v) => {
  const n = Number(v) || 0;
  if (n >= 10000000) return `৳${+(n / 10000000).toFixed(2)}Cr`;
  if (n >= 100000) return `৳${+(n / 100000).toFixed(2)}L`;
  if (n >= 1000) return `৳${+(n / 1000).toFixed(1)}K`;
  return `৳${n}`;
};

const pctText = (p) => `${p >= 0 ? '+' : ''}${(+p.toFixed(1))}%`;

const hexA = (hex, alpha) => {
  const h = String(hex || BRAND).replace('#', '');
  if (h.length !== 6) return hex;
  const n = parseInt(h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
};

/**
 * মাসের দাম থেকে graph এর % value বানায়।
 * সবার শুরু 0 (origin) থেকে।
 */
const buildGrowth = (prices) => {
  const firstIdx = prices.findIndex(isNum);
  if (firstIdx === -1) return { values: [], base: null, last: null, total: 0, firstIdx: -1, lastIdx: -1, increases: [] };

  let lastIdx = firstIdx;
  prices.forEach((v, i) => { if (isNum(v)) lastIdx = i; });

  const base = prices[firstIdx];
  const last = prices[lastIdx];
  const total = base ? ((last - base) / base) * 100 : 0;

  let values;
  if (MODE === 'trend') {
    // A: origin থেকে শেষ মাস পর্যন্ত সমান হারে — একদম সোজা line
    const steps = lastIdx - firstIdx + 1;
    values = prices.map((_, i) =>
      i < firstIdx || i > lastIdx ? null : (total * (i - firstIdx + 1)) / steps
    );
  } else {
    // B: প্রতি মাসের আসল দাম কত % বেড়েছে
    values = prices.map((v) => (isNum(v) && base ? ((v - base) / base) * 100 : null));
  }

  // কোন কোন মাসে দাম বেড়েছে: [{ i, from, to }]
  const increases = [];
  let prev = null;
  prices.forEach((v, i) => {
    if (!isNum(v)) return;
    if (prev !== null && v > prev) increases.push({ i, from: prev, to: v });
    prev = v;
  });

  return { values, base, last, total, firstIdx, lastIdx, increases };
};

// ---------- Chart plugin: line এর শেষে "+30% · ৳6.5L" ----------
const endLabelPlugin = {
  id: 'endLabels',
  afterDatasetsDraw(chart, _args, opts) {
    const { ctx, chartArea } = chart;
    const mobile = opts?.mobile;
    const placed = [];

    chart.data.datasets.forEach((ds, di) => {
      const meta = chart.getDatasetMeta(di);
      if (meta.hidden || !ds._end) return;
      const pt = meta.data[ds._end.index];
      if (!pt || pt.skip) return;

      const text = mobile
        ? pctText(ds._end.total)
        : `${pctText(ds._end.total)} · ${shortPrice(ds._end.price)}`;

      ctx.save();
      ctx.font = `700 ${mobile ? 10 : 11}px Poppins, sans-serif`;
      const w = ctx.measureText(text).width + (mobile ? 12 : 16);
      const h = mobile ? 18 : 22;

      // Desktop: point এর ডানে; Mobile: point এর বামে-উপরে
      let x = mobile ? pt.x - w - 6 : pt.x + 10;
      let y = mobile ? pt.y - h - 6 : pt.y - h / 2;
      x = Math.max(chartArea.left, x);

      // একটার উপর আরেকটা label পড়লে সরিয়ে দাও
      placed.forEach((r) => {
        if (Math.abs(r.y - y) < h + 2 && Math.abs(r.x - x) < w) y = r.y + (y >= r.y ? h + 3 : -(h + 3));
      });
      placed.push({ x, y });

      ctx.fillStyle = ds.borderColor;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, h / 2);
      else ctx.rect(x, y, w, h);
      ctx.fill();

      ctx.fillStyle = textOn(ds.borderColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x + w / 2, y + h / 2 + 0.5);
      ctx.restore();
    });
  }
};

// Screen ছোট কিনা
const useIsMobile = (breakpoint = 576) => {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < breakpoint
  );
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < breakpoint);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [breakpoint]);
  return isMobile;
};

const PackageGraphTrend = () => {
  const [packages, setPackages] = useState([]);
  const [selectedPackage, setSelectedPackage] = useState('all');
  const [year, setYear] = useState(THIS_YEAR);
  const [years, setYears] = useState([THIS_YEAR]);
  const [history, setHistory] = useState({ months: MONTHS, datasets: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isMobile = useIsMobile();

  useEffect(() => {
    axios.get(`${API_BASE_URL}/packages`)
      .then((res) => {
        if (res.data.success === true) setPackages(res.data.data || []);
      })
      .catch((err) => console.error('Error fetching packages:', err));
  }, []);

  useEffect(() => {
    const url = selectedPackage === 'all'
      ? `${API_BASE_URL}/packages/history`
      : `${API_BASE_URL}/packages/${selectedPackage}/history`;

    setLoading(true);
    setError('');
    axios.get(url, { params: { year } })
      .then((res) => {
        const d = res.data?.data || {};
        setHistory({ months: d.months || MONTHS, datasets: d.datasets || [] });
        if (Array.isArray(d.years) && d.years.length) {
          setYears([...new Set([...d.years, THIS_YEAR])].sort((a, b) => b - a));
        }
      })
      .catch((err) => {
        console.error('Error fetching price history:', err);
        setError('Could not load the price history.');
        setHistory({ months: MONTHS, datasets: [] });
      })
      .finally(() => setLoading(false));
  }, [selectedPackage, year]);

  const months = history.months || MONTHS;

  // package id -> রঙ (filter button আর line এ একই রঙ)
  const colorById = useMemo(() => {
    const map = {};
    packages.forEach((pkg, idx) => { map[String(pkg.id)] = PALETTE[idx % PALETTE.length]; });
    return map;
  }, [packages]);

  const series = useMemo(() => history.datasets.map((ds, idx) => {
    const prices = (ds.data || []).map((v) => (isNum(v) ? Number(v) : null));
    const g = buildGrowth(prices);
    return {
      ...ds,
      prices,
      ...g,
      color: colorById[String(ds.package_id)] || PALETTE[idx % PALETTE.length],
      current: ds.current_price != null ? Number(ds.current_price) : g.last,
    };
  }), [history, colorById]);

  const hasData = series.some((s) => s.firstIdx !== -1);

  // যে মাসে কোনো package এর দাম বেড়েছে (x-axis এ ওই মাস bold হবে)
  const increaseMonths = useMemo(
    () => new Set(series.flatMap((s) => s.increases.map((c) => c.i + 1))),
    [series]
  );

  const chartData = useMemo(() => ({
    labels: [ORIGIN_LABEL, ...months],
    datasets: series.filter((s) => s.firstIdx !== -1).map((s) => {
      const data = [0, ...s.values];
      const r = isMobile ? 3.5 : 5;
      const big = isMobile ? 7 : 9;                 // দাম বাড়ার মাসে বড় dot
      const lineW = isMobile ? 2.5 : 3;
      const incIdx = new Set(s.increases.map((c) => c.i + 1));
      const incMap = Object.fromEntries(s.increases.map((c) => [c.i + 1, c]));
      return {
        label: s.label,
        data,
        _prices: [null, ...s.prices],
        _end: { index: s.lastIdx + 1, total: s.total, price: s.current },
        _inc: incMap,
        borderColor: s.color,
        backgroundColor: s.color,
        borderWidth: lineW,
        // দাম বাড়ার মাসে ঢোকার অংশটা মোটা (bold)
        segment: {
          borderWidth: (ctx) => (incIdx.has(ctx.p1DataIndex) ? lineW * 2 : lineW),
        },
        tension: 0,
        fill: false,
        spanGaps: true,
        pointRadius: data.map((v, i) => (i === 0 || !isNum(v) ? 0 : incIdx.has(i) ? big : r)),
        pointHoverRadius: data.map((_, i) => (incIdx.has(i) ? big + 2 : r + 2)),
        pointHitRadius: 12,
        pointBackgroundColor: s.color,
        pointBorderColor: data.map((_, i) => (incIdx.has(i) ? hexA(s.color, 0.3) : '#fff')),
        pointBorderWidth: data.map((_, i) => (incIdx.has(i) ? (isMobile ? 3 : 4) : 2)),
      };
    })
  }), [series, months, isMobile]);

  const minPct = Math.min(0, ...series.map((s) => Math.min(...s.values.filter(isNum), 0)));

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    layout: {
      padding: isMobile
        ? { top: 26, right: 10, left: 0, bottom: 0 }
        : { top: 20, right: 140, left: 0, bottom: 0 }  // ডানে label এর জায়গা
    },
    plugins: {
      legend: { display: false },
      endLabels: { mobile: isMobile },
      tooltip: {
        backgroundColor: '#fff',
        titleColor: BRAND,
        bodyColor: '#333',
        borderColor: '#eadfd7',
        borderWidth: 1,
        padding: 12,
        usePointStyle: true,
        boxPadding: 4,
        titleFont: { weight: 'bold', size: 13 },
        bodyFont: { size: isMobile ? 11 : 12 },
        filter: (item) => item.dataIndex !== 0 && isNum(item.raw),
        callbacks: {
          title: (items) => (items[0] && items[0].label ? `${items[0].label} ${year}` : ''),
          label: (ctx) => {
            const price = ctx.dataset._prices?.[ctx.dataIndex];
            return MODE === 'trend'
              ? ` ${ctx.dataset.label}: ${price != null ? formatPrice(price) : '—'}`
              : ` ${ctx.dataset.label}: ${formatPrice(price)} (${pctText(ctx.raw)})`;
          },
          afterLabel: (ctx) => {
            const c = ctx.dataset._inc?.[ctx.dataIndex];
            return c ? `   ▲ Price increased: ${shortPrice(c.from)} → ${shortPrice(c.to)}` : '';
          },
          afterBody: (items) =>
            MODE === 'trend' && items.length ? ['', 'Line = average yearly growth'] : [],
          labelPointStyle: () => ({ pointStyle: 'circle', rotation: 0 }),
          labelColor: (ctx) => ({ borderColor: ctx.dataset.borderColor, backgroundColor: ctx.dataset.borderColor }),
        }
      }
    },
    scales: {
      y: {
        min: minPct < 0 ? undefined : 0,
        grace: '12%',
        grid: { color: 'rgba(0,0,0,0.05)' },
        border: { display: true, color: AXIS_COLOR, width: 2 },
        title: {
          display: !isMobile,
          text: MODE === 'trend' ? 'Average price growth' : 'Price increase since start of year',
          color: '#666',
          font: { size: 12, weight: '600' },
        },
        ticks: {
          callback: (v) => `${v}%`,
          color: '#888',
          font: { size: isMobile ? 9 : 11 },
          maxTicksLimit: isMobile ? 5 : 8,
        }
      },
      x: {
        offset: false,   // origin একদম কোণায়
        grid: { display: false },
        border: { display: true, color: AXIS_COLOR, width: 2 },
        ticks: {
          // দাম বাড়ার মাস bold + গাঢ় রঙে
          color: (c) => (increaseMonths.has(c.index) ? BRAND : '#999'),
          font: (c) => ({
            size: isMobile ? 9 : (increaseMonths.has(c.index) ? 12 : 11),
            weight: increaseMonths.has(c.index) ? 'bold' : 'normal',
          }),
          maxRotation: 0,
          autoSkip: true,
          autoSkipPadding: isMobile ? 6 : 4,
        }
      }
    }
  };

  const pill = (active, color) => ({
    padding: '6px 18px',
    background: active ? (color || BRAND) : '#f0f0f0',
    color: active ? textOn(color || BRAND) : '#555',
    border: 'none',
    borderRadius: '20px',
    cursor: 'pointer',
    fontWeight: active ? '600' : '400',
    transition: 'all 0.3s ease',
    fontSize: '12px',
    whiteSpace: 'nowrap'
  });

  // সবচেয়ে বেশি বেড়েছে কোনটা
  const ranked = [...series].filter((s) => s.firstIdx !== -1).sort((a, b) => b.total - a.total);

  return (
    <div className="pg-page">
      <div className="pg-container">
        {/* Title */}
        <div className="pg-header">
          <h2 className="pg-title">Package Price Growth</h2>
          <p className="pg-subtitle">
            {MODE === 'trend'
              ? 'The steeper the line, the faster that package’s price is growing'
              : 'How much each package’s price has increased, month by month'}
          </p>
        </div>

        {/* Year + Package Filters */}
        <div className="pg-filters">
          <div className="pg-year">
            <span className="pg-filter-label">Year:</span>
            <select value={year} onChange={(e) => setYear(Number(e.target.value))} className="pg-year-select">
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>

          <div className="pg-pkg-filter">
            <span className="pg-filter-label">Filter:</span>
            <div className="pg-pills">
              <button
                className="pg-pill pg-pill-all"
                onClick={() => setSelectedPackage('all')}
                style={pill(selectedPackage === 'all')}
              >
                All Packages
              </button>
              {packages.map((pkg, idx) => {
                const color = PALETTE[idx % PALETTE.length];
                const key = String(pkg.id);
                const name = pkg.name || `Package ${idx + 1}`;
                return (
                  <button
                    key={pkg.id}
                    className="pg-pill"
                    title={name}
                    onClick={() => setSelectedPackage(key)}
                    style={pill(selectedPackage === key, color)}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Chart */}
        <div className="pg-chart-card">
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border" role="status" style={{ width: '3rem', height: '3rem', color: BRAND }}>
                <span className="visually-hidden">Loading...</span>
              </div>
              <p className="mt-3" style={{ color: '#555' }}>Loading price history...</p>
            </div>
          ) : error ? (
            <div className="text-center py-5"><p className="text-muted">{error}</p></div>
          ) : !hasData ? (
            <div className="text-center py-5"><p className="text-muted">No price data for {year}.</p></div>
          ) : (
            <div className="pg-chart-box">
              <Line data={chartData} options={chartOptions} plugins={[endLabelPlugin]} />
            </div>
          )}
          {!loading && !error && hasData && (
            <div className="pg-chart-note">
              <span className="pg-note-dot"></span>
              Big dot &amp; <b>bold month</b> = price increased that month
            </div>
          )}
        </div>

        {/* Ranking list (legend) */}
        {!loading && !error && ranked.length > 0 && (
          <div className="pg-rank">
            {ranked.map((s, i) => {
              const pkgId = s.package_id != null ? String(s.package_id) : null;
              const clickable = pkgId && selectedPackage === 'all';
              return (
                <button
                  type="button"
                  key={s.package_id || i}
                  className={`pg-rank-row ${clickable ? 'is-clickable' : ''}`}
                  style={{ '--pg-c': s.color }}
                  onClick={() => clickable && setSelectedPackage(pkgId)}
                >
                  <span className="pg-rank-no">{i + 1}</span>
                  <span className="pg-rank-dot"></span>
                  <span className="pg-rank-name">{s.label}</span>
                  <span className="pg-rank-from">{shortPrice(s.base)} → {shortPrice(s.current)}</span>
                  <span className={`pg-rank-pct ${s.total >= 0 ? 'up' : 'down'}`}>
                    {s.total >= 0 ? '▲' : '▼'} {Math.abs(+s.total.toFixed(1))}%
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Investment Tips */}
        <div className="pg-tips">
          <h3 className="pg-tips-title">💡 Investment Tips</h3>
          <div className="pg-tips-grid">
            <div className="pg-tip"><div className="pg-tip-icon">📈</div><p>Diversify your portfolio</p></div>
            <div className="pg-tip"><div className="pg-tip-icon">⏰</div><p>Long-term investments</p></div>
            <div className="pg-tip"><div className="pg-tip-icon">🎯</div><p>Monitor price trends</p></div>
          </div>
        </div>
      </div>

      <style>{`
        .pg-page {
          width: 100%;
          min-height: 100vh;
          background: #f8f9fa;
          font-family: Poppins, sans-serif;
          padding: 30px 0;
          overflow-x: hidden;
        }
        .pg-page *, .pg-page *::before, .pg-page *::after { box-sizing: border-box; }
        .pg-container { width: 100%; max-width: 1350px; margin: 0 auto; padding: 0 20px; }

        /* ===== Header ===== */
        .pg-header { text-align: center; margin-bottom: 30px; }
        .pg-title { font-size: 28px; font-weight: 700; color: ${BRAND}; margin-bottom: 5px; font-family: serif; }
        .pg-subtitle { font-size: 14px; color: #777; margin: 0; }

        /* ===== Filters ===== */
        .pg-filters {
          margin-bottom: 20px;
          padding: 15px 20px;
          background: white;
          border-radius: 12px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.06);
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          justify-content: center;
          align-items: center;
        }
        .pg-year, .pg-pkg-filter, .pg-pills {
          display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: center;
        }
        .pg-filter-label { font-size: 13px; font-weight: 600; color: #555; }
        .pg-year-select {
          padding: 6px 14px; border-radius: 20px; border: 1px solid ${BRAND}; color: ${BRAND};
          font-weight: 600; font-size: 12px; background: white; cursor: pointer; margin-right: 12px;
        }

        /* ===== Chart ===== */
        .pg-chart-card {
          background: white;
          border-radius: 16px;
          padding: 24px 20px 16px;
          box-shadow: 0 2px 12px rgba(0,0,0,0.06);
          margin-bottom: 20px;
          width: 100%;
          border: 1px solid #eee;
        }
        .pg-chart-box { height: 440px; width: 100%; }
        .pg-chart-note {
          display: flex; align-items: center; justify-content: center; gap: 8px;
          font-size: 12px; color: #777; margin-top: 10px;
        }
        .pg-chart-note b { color: ${BRAND}; }
        .pg-note-dot {
          width: 14px; height: 14px; border-radius: 50%; background: ${BRAND};
          box-shadow: 0 0 0 3px ${hexA(BRAND, 0.25)}; flex-shrink: 0;
        }

        /* ===== Ranking ===== */
        .pg-rank {
          background: #fff;
          border: 1px solid #eee;
          border-radius: 14px;
          padding: 6px 16px;
          margin-bottom: 25px;
        }
        .pg-rank-row {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 0;
          border: none;
          border-bottom: 1px solid #f2f2f2;
          background: none;
          text-align: left;
          font-family: inherit;
          cursor: default;
        }
        .pg-rank-row:last-child { border-bottom: none; }
        .pg-rank-row.is-clickable { cursor: pointer; }
        .pg-rank-row.is-clickable:hover .pg-rank-name { color: ${BRAND}; text-decoration: underline; }
        .pg-rank-no {
          width: 22px; height: 22px; border-radius: 50%; background: #f6eee9; color: ${BRAND};
          font-size: 11px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        .pg-rank-dot { width: 12px; height: 12px; border-radius: 50%; background: var(--pg-c); flex-shrink: 0; }
        .pg-rank-name { font-size: 14px; font-weight: 600; color: #333; flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .pg-rank-from { font-size: 12px; color: #888; white-space: nowrap; }
        .pg-rank-pct { font-size: 12px; font-weight: 700; padding: 3px 10px; border-radius: 999px; white-space: nowrap; min-width: 70px; text-align: center; }
        .pg-rank-pct.up { background: ${hexA(BRAND, 0.1)}; color: ${BRAND}; }
        .pg-rank-pct.down { background: #e7f8ef; color: #15803d; }

        /* ===== Investment Tips ===== */
        .pg-tips {
          background: ${BRAND}; border-radius: 16px; padding: 25px; color: white; text-align: center;
          border: 1px solid rgba(255,215,0,0.15);
        }
        .pg-tips-title { margin-bottom: 15px; color: #ffd700; font-size: 18px; }
        .pg-tips-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-top: 15px; }
        .pg-tip { background: rgba(255,255,255,0.1); padding: 12px; border-radius: 12px; }
        .pg-tip-icon { font-size: 24px; margin-bottom: 8px; }
        .pg-tip p { font-size: 13px; margin: 0; }

        /* ==================== MOBILE ==================== */
        @media (max-width: 575.98px) {
          .pg-page { padding: 20px 0; }
          .pg-container { padding: 0 12px; }
          .pg-header { margin-bottom: 20px; }
          .pg-title { font-size: 22px; }
          .pg-subtitle { font-size: 12px; }

          .pg-filters { padding: 14px; flex-direction: column; align-items: stretch; gap: 14px; }
          .pg-year { flex-wrap: nowrap; justify-content: flex-start; }
          .pg-year .pg-filter-label { min-width: 48px; }
          .pg-year-select { flex: 1; margin-right: 0; padding: 8px 14px; font-size: 13px; }
          .pg-pkg-filter { flex-direction: column; align-items: stretch; gap: 8px; }
          .pg-pills { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
          .pg-pill {
            width: 100%; padding: 9px 10px !important; font-size: 12px !important;
            overflow: hidden; text-overflow: ellipsis; text-align: center;
          }
          .pg-pill-all { grid-column: 1 / -1; }

          .pg-chart-card { padding: 14px 8px 10px; border-radius: 12px; }
          .pg-chart-box { height: 320px; }

          .pg-rank { padding: 4px 12px; }
          .pg-rank-row { flex-wrap: wrap; gap: 6px 8px; }
          .pg-rank-name { font-size: 13px; }
          .pg-rank-from { order: 5; width: 100%; padding-left: 50px; font-size: 11px; }
          .pg-rank-pct { font-size: 11px; min-width: 0; }

          .pg-tips { padding: 18px 12px; border-radius: 12px; }
          .pg-tips-title { font-size: 16px; margin-bottom: 10px; }
          .pg-tips-grid { grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 10px; }
          .pg-tip { padding: 10px 6px; border-radius: 10px; }
          .pg-tip-icon { font-size: 20px; margin-bottom: 4px; }
          .pg-tip p { font-size: 11px; line-height: 1.3; }
        }
      `}</style>
    </div>
  );
};

export default PackageGraphTrend;
