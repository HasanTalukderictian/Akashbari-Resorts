// import React, { useState, useEffect } from 'react';
// import { Line } from 'react-chartjs-2';
// import axios from 'axios';
// import {
//   Chart as ChartJS,
//   CategoryScale,
//   LinearScale,
//   PointElement,
//   LineElement,
//   Title,
//   Tooltip,
//   Legend,
//   Filler
// } from 'chart.js';
// import {
//   MONTHS, DOWN_COLOR,
//   formatPrice, toChartData, tooltipAfterLabel, colorFor, yAxisTick
// } from './packageChart';

// ChartJS.register(
//   CategoryScale,
//   LinearScale,
//   PointElement,
//   LineElement,
//   Title,
//   Tooltip,
//   Legend,
//   Filler
// );

// const API_BASE_URL = import.meta.env.VITE_BASE_URL;
// const THIS_YEAR = new Date().getFullYear();
// const BRAND = '#5e2e10';

// // Screen ছোট কিনা (chart এর option বদলাতে লাগে — CSS দিয়ে chart বদলানো যায় না)
// const useIsMobile = (breakpoint = 576) => {
//   const [isMobile, setIsMobile] = useState(
//     () => typeof window !== 'undefined' && window.innerWidth < breakpoint
//   );

//   useEffect(() => {
//     const onResize = () => setIsMobile(window.innerWidth < breakpoint);
//     window.addEventListener('resize', onResize);
//     return () => window.removeEventListener('resize', onResize);
//   }, [breakpoint]);

//   return isMobile;
// };

// const PackageGraph = () => {
//   const [packages, setPackages] = useState([]);
//   const [selectedPackage, setSelectedPackage] = useState('all');
//   const [year, setYear] = useState(THIS_YEAR);
//   const [years, setYears] = useState([THIS_YEAR]);
//   const [history, setHistory] = useState({ months: MONTHS, datasets: [] });
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState('');

//   const isMobile = useIsMobile();

//   // Packages (for the filter buttons)
//   useEffect(() => {
//     axios.get(`${API_BASE_URL}/packages`)
//       .then((res) => {
//         if (res.data.success === true) setPackages(res.data.data || []);
//       })
//       .catch((err) => console.error('Error fetching packages:', err));
//   }, []);

//   // Real monthly price history from the API
//   useEffect(() => {
//     const url = selectedPackage === 'all'
//       ? `${API_BASE_URL}/packages/history`
//       : `${API_BASE_URL}/packages/${selectedPackage}/history`;

//     setLoading(true);
//     setError('');
//     axios.get(url, { params: { year } })
//       .then((res) => {
//         const d = res.data?.data || {};
//         setHistory({ months: d.months || MONTHS, datasets: d.datasets || [] });
//         if (Array.isArray(d.years) && d.years.length) {
//           setYears([...new Set([...d.years, THIS_YEAR])].sort((a, b) => b - a));
//         }
//       })
//       .catch((err) => {
//         console.error('Error fetching price history:', err);
//         setError('Could not load the price history.');
//         setHistory({ months: MONTHS, datasets: [] });
//       })
//       .finally(() => setLoading(false));
//   }, [selectedPackage, year]);

//   const chartOptions = {
//     responsive: true,
//     maintainAspectRatio: false,
//     interaction: {
//       mode: 'index',
//       intersect: false,
//     },
//     layout: {
//       padding: isMobile ? { left: 0, right: 4 } : 0
//     },
//     plugins: {
//       legend: {
//         // Mobile এ নিচের legend list ই যথেষ্ট — chart এর legend জায়গা খায়
//         display: !isMobile,
//         position: 'top',
//         labels: {
//           font: { size: 12, weight: 'bold', family: 'Poppins, sans-serif' },
//           usePointStyle: true,
//           boxWidth: 10,
//           padding: 15
//         }
//       },
//       tooltip: {
//         backgroundColor: BRAND,
//         titleColor: '#fff',
//         bodyColor: '#ddd',
//         borderColor: BRAND,
//         borderWidth: 1,
//         bodyFont: { size: isMobile ? 11 : 12 },
//         filter: (item) => item.raw !== null,
//         callbacks: {
//           title: (items) => (items[0] ? `${items[0].label} ${year}` : ''),
//           label: (context) => `${context.dataset.label || ''}: ${formatPrice(context.raw)}`,
//           afterLabel: tooltipAfterLabel
//         }
//       }
//     },
//     scales: {
//       y: {
//         beginAtZero: true,
//         grid: {
//           color: 'rgba(0,0,0,0.08)',
//           drawBorder: true,
//         },
//         title: {
//           display: !isMobile,
//           text: '💰 Price (BDT)',
//           font: { size: 12, weight: 'bold' },
//           color: '#555'
//         },
//         ticks: {
//           callback: yAxisTick,
//           font: { size: isMobile ? 9 : 11 },
//           maxTicksLimit: isMobile ? 5 : 8
//         }
//       },
//       x: {
//         grid: {
//           display: !isMobile,
//           color: 'rgba(0,0,0,0.05)'
//         },
//         title: {
//           display: !isMobile,
//           text: `📅 Months (${year})`,
//           font: { size: 12, weight: 'bold' },
//           color: '#555'
//         },
//         ticks: {
//           font: { size: isMobile ? 9 : 11 },
//           // Mobile এ মাসের নাম বাঁকা না করে সোজা রাখো, জায়গা না হলে কিছু skip করো
//           maxRotation: isMobile ? 0 : 50,
//           minRotation: 0,
//           autoSkip: true,
//           autoSkipPadding: isMobile ? 6 : 3
//         }
//       }
//     }
//   };

//   const hasData = history.datasets.some((ds) => (ds.data || []).some((v) => v !== null));

//   const pill = (active, color) => ({
//     padding: '6px 18px',
//     background: active ? (color || BRAND) : '#f0f0f0',
//     color: active ? 'white' : '#555',
//     border: 'none',
//     borderRadius: '20px',
//     cursor: 'pointer',
//     fontWeight: active ? '600' : '400',
//     transition: 'all 0.3s ease',
//     fontSize: '12px',
//     whiteSpace: 'nowrap'
//   });

//   return (
//     <div className="pg-page">
//       <div className="pg-container">
//         {/* Title */}
//         <div className="pg-header">
//           <h2 className="pg-title">Package Price History</h2>
//           <p className="pg-subtitle">
//             Month-by-month price of every package, and the month each price changed
//           </p>
//         </div>

//         {/* Year + Package Filters */}
//         <div className="pg-filters">
//           <div className="pg-year">
//             <span className="pg-filter-label">Year:</span>
//             <select
//               value={year}
//               onChange={(e) => setYear(Number(e.target.value))}
//               className="pg-year-select"
//             >
//               {years.map((y) => <option key={y} value={y}>{y}</option>)}
//             </select>
//           </div>

//           <div className="pg-pkg-filter">
//             <span className="pg-filter-label">Filter:</span>
//             <div className="pg-pills">
//               <button
//                 className="pg-pill pg-pill-all"
//                 onClick={() => setSelectedPackage('all')}
//                 style={pill(selectedPackage === 'all')}
//               >
//                 All Packages
//               </button>
//               {packages.map((pkg, idx) => {
//                 const color = colorFor(pkg, idx);
//                 const key = String(pkg.id);
//                 const name = pkg.name || `Package ${idx + 1}`;
//                 return (
//                   <button
//                     key={pkg.id}
//                     className="pg-pill"
//                     title={name}
//                     onClick={() => setSelectedPackage(key)}
//                     style={pill(selectedPackage === key, color)}
//                   >
//                     {name}
//                   </button>
//                 );
//               })}
//             </div>
//           </div>
//         </div>

//         {/* Line Chart Container */}
//         <div className="pg-chart-card">
//           {loading ? (
//             <div className="text-center py-5">
//               <div className="spinner-border" role="status" style={{ width: '3rem', height: '3rem', color: BRAND }}>
//                 <span className="visually-hidden">Loading...</span>
//               </div>
//               <p className="mt-3" style={{ color: '#555' }}>Loading price history...</p>
//             </div>
//           ) : error ? (
//             <div className="text-center py-5"><p className="text-muted">{error}</p></div>
//           ) : !hasData ? (
//             <div className="text-center py-5"><p className="text-muted">No price data for {year}.</p></div>
//           ) : (
//             <Line data={toChartData(history)} options={chartOptions} />
//           )}
//         </div>

//         {/* Mobile এ chart এর নিচে বছরটা লেখা (axis title লুকানো থাকে) */}
//         {isMobile && hasData && !loading && !error && (
//           <p className="pg-mobile-caption">📅 Months ({year}) · 💰 Price (BDT)</p>
//         )}

//         {/* Legend */}
//         {history.datasets.length > 0 && (
//           <div className="pg-legend">
//             {history.datasets.map((ds, idx) => {
//               const color = colorFor(ds, idx);
//               return (
//                 <div key={ds.package_id || idx} className="pg-legend-row">
//                   <div className="pg-legend-name">
//                     <span className="pg-legend-line" style={{ background: color }}></span>
//                     <span
//                       className="pg-legend-dot"
//                       style={{ background: color, boxShadow: `0 0 0 1px ${color}` }}
//                     ></span>
//                     <span className="pg-legend-label">{ds.label}</span>
//                   </div>

//                   <span className="pg-legend-price">· now {formatPrice(ds.current_price)}</span>

//                   {(ds.changes || []).length > 0 && (
//                     <div className="pg-legend-chips">
//                       {ds.changes.map((c) => (
//                         <span
//                           key={c.index}
//                           className="pg-chip"
//                           style={{ background: c.type === 'up' ? '#f59e0b' : DOWN_COLOR }}
//                         >
//                           {c.type === 'up' ? '↑' : '↓'} {MONTHS[c.index]}
//                         </span>
//                       ))}
//                     </div>
//                   )}
//                 </div>
//               );
//             })}
//           </div>
//         )}

//         {/* Investment Tips */}
//         <div className="pg-tips">
//           <h3 className="pg-tips-title">💡 Investment Tips</h3>
//           <div className="pg-tips-grid">
//             <div className="pg-tip">
//               <div className="pg-tip-icon">📈</div>
//               <p>Diversify your portfolio</p>
//             </div>
//             <div className="pg-tip">
//               <div className="pg-tip-icon">⏰</div>
//               <p>Long-term investments</p>
//             </div>
//             <div className="pg-tip">
//               <div className="pg-tip-icon">🎯</div>
//               <p>Monitor price trends</p>
//             </div>
//           </div>
//         </div>
//       </div>

//       <style>{`
//         .pg-page {
//           width: 100%;
//           min-height: 100vh;
//           background: #f8f9fa;
//           font-family: Poppins, sans-serif;
//           padding: 30px 0;
//         }

//         .pg-container {
//           width: 100%;
//           max-width: 1350px;
//           margin: 0 auto;
//           padding: 0 20px;
//         }

//         /* ===== Header ===== */
//         .pg-header {
//           text-align: center;
//           margin-bottom: 30px;
//         }

//         .pg-title {
//           font-size: 28px;
//           font-weight: 700;
//           color: ${BRAND};
//           margin-bottom: 5px;
//           font-family: serif;
//         }

//         .pg-subtitle {
//           font-size: 14px;
//           color: #777;
//           margin: 0;
//         }

//         /* ===== Filters ===== */
//         .pg-filters {
//           margin-bottom: 25px;
//           padding: 15px 20px;
//           background: white;
//           border-radius: 12px;
//           box-shadow: 0 2px 8px rgba(0,0,0,0.08);
//           display: flex;
//           flex-wrap: wrap;
//           gap: 10px;
//           justify-content: center;
//           align-items: center;
//         }

//         .pg-year,
//         .pg-pkg-filter,
//         .pg-pills {
//           display: flex;
//           align-items: center;
//           gap: 10px;
//           flex-wrap: wrap;
//           justify-content: center;
//         }

//         .pg-filter-label {
//           font-size: 13px;
//           font-weight: 600;
//           color: #555;
//         }

//         .pg-year-select {
//           padding: 6px 14px;
//           border-radius: 20px;
//           border: 1px solid ${BRAND};
//           color: ${BRAND};
//           font-weight: 600;
//           font-size: 12px;
//           background: white;
//           cursor: pointer;
//           margin-right: 12px;
//         }

//         /* ===== Chart ===== */
//         .pg-chart-card {
//           background: white;
//           border-radius: 16px;
//           padding: 25px;
//           box-shadow: 0 2px 12px rgba(0,0,0,0.08);
//           margin-bottom: 25px;
//           height: 450px;
//           width: 100%;
//           border: 1px solid #e8e8e8;
//         }

//         .pg-mobile-caption {
//           text-align: center;
//           font-size: 11px;
//           color: #777;
//           margin: -15px 0 20px;
//         }

//         /* ===== Legend ===== */
//         .pg-legend {
//           display: flex;
//           justify-content: center;
//           gap: 12px 25px;
//           flex-wrap: wrap;
//           padding: 15px;
//           background: white;
//           border-radius: 12px;
//           border: 1px solid #e8e8e8;
//           margin-bottom: 25px;
//         }

//         .pg-legend-row {
//           display: flex;
//           align-items: center;
//           flex-wrap: wrap;
//           gap: 6px 8px;
//           font-size: 13px;
//           color: #333;
//           font-weight: 500;
//         }

//         .pg-legend-name {
//           display: flex;
//           align-items: center;
//           gap: 8px;
//         }

//         .pg-legend-line {
//           display: inline-block;
//           width: 25px;
//           height: 3px;
//           border-radius: 2px;
//           flex-shrink: 0;
//         }

//         .pg-legend-dot {
//           display: inline-block;
//           width: 10px;
//           height: 10px;
//           border-radius: 50%;
//           border: 2px solid white;
//           flex-shrink: 0;
//         }

//         .pg-legend-label {
//           font-weight: 600;
//         }

//         .pg-legend-price {
//           color: #777;
//           font-weight: 400;
//           white-space: nowrap;
//         }

//         .pg-legend-chips {
//           display: flex;
//           flex-wrap: wrap;
//           gap: 4px;
//         }

//         .pg-chip {
//           color: white;
//           font-size: 10px;
//           padding: 2px 8px;
//           border-radius: 12px;
//           white-space: nowrap;
//         }

//         /* ===== Investment Tips ===== */
//         .pg-tips {
//           background: ${BRAND};
//           border-radius: 16px;
//           padding: 25px;
//           color: white;
//           text-align: center;
//           border: 1px solid rgba(255,215,0,0.15);
//         }

//         .pg-tips-title {
//           margin-bottom: 15px;
//           color: #ffd700;
//           font-size: 18px;
//         }

//         .pg-tips-grid {
//           display: grid;
//           grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
//           gap: 15px;
//           margin-top: 15px;
//         }

//         .pg-tip {
//           background: rgba(255,255,255,0.1);
//           padding: 12px;
//           border-radius: 12px;
//         }

//         .pg-tip-icon {
//           font-size: 24px;
//           margin-bottom: 8px;
//         }

//         .pg-tip p {
//           font-size: 13px;
//           margin: 0;
//         }

//         /* ==================== MOBILE ==================== */
//         @media (max-width: 575.98px) {
//           .pg-page {
//             padding: 20px 0;
//           }

//           .pg-container {
//             padding: 0 12px;
//           }

//           .pg-header {
//             margin-bottom: 20px;
//           }

//           .pg-title {
//             font-size: 22px;
//           }

//           .pg-subtitle {
//             font-size: 12px;
//           }

//           /* ===== Filter (mobile) ===== */
//           .pg-filters {
//             padding: 14px;
//             flex-direction: column;
//             align-items: stretch;
//             gap: 14px;
//           }

//           /* Year: label + পুরো চওড়া dropdown */
//           .pg-year {
//             flex-wrap: nowrap;
//             justify-content: flex-start;
//           }

//           .pg-year .pg-filter-label {
//             min-width: 48px;
//           }

//           .pg-year-select {
//             flex: 1;
//             margin-right: 0;
//             padding: 8px 14px;
//             font-size: 13px;
//           }

//           /* Filter: label উপরে, button নিচে */
//           .pg-pkg-filter {
//             flex-direction: column;
//             align-items: stretch;
//             gap: 8px;
//           }

//           /* Package button — ২ কলামের grid, কিছু কাটবে না */
//           .pg-pills {
//             display: grid;
//             grid-template-columns: repeat(2, minmax(0, 1fr));
//             gap: 8px;
//           }

//           .pg-pill {
//             width: 100%;
//             padding: 9px 10px !important;
//             font-size: 12px !important;
//             overflow: hidden;
//             text-overflow: ellipsis;
//             text-align: center;
//           }

//           /* All Packages পুরো সারি জুড়ে */
//           .pg-pill-all {
//             grid-column: 1 / -1;
//           }

//           /* ===== Chart ===== */
//           .pg-chart-card {
//             height: 320px;
//             padding: 12px 8px;
//             border-radius: 12px;
//             margin-bottom: 20px;
//           }

//           /* ===== Legend: প্রতিটা package আলাদা block — নাম, তার নিচে দাম, তার নিচে মাস ===== */
//           .pg-legend {
//             flex-direction: column;
//             align-items: stretch;
//             gap: 0;
//             padding: 4px 14px;
//           }

//           .pg-legend-row {
//             flex-direction: column;
//             align-items: flex-start;
//             gap: 4px;
//             padding: 12px 0;
//             border-bottom: 1px solid #f0f0f0;
//           }

//           .pg-legend-row:last-child {
//             border-bottom: none;
//           }

//           .pg-legend-line {
//             width: 18px;
//           }

//           .pg-legend-label {
//             font-size: 14px;
//           }

//           .pg-legend-price {
//             font-size: 12px;
//             padding-left: 44px; /* নামের সাথে এক সারিতে */
//           }

//           .pg-legend-chips {
//             padding-left: 44px;
//           }

//           /* ===== Tips: তিনটা ছোট box পাশাপাশি ===== */
//           .pg-tips {
//             padding: 18px 12px;
//             border-radius: 12px;
//           }

//           .pg-tips-title {
//             font-size: 16px;
//             margin-bottom: 10px;
//           }

//           .pg-tips-grid {
//             grid-template-columns: repeat(3, 1fr);
//             gap: 8px;
//             margin-top: 10px;
//           }

//           .pg-tip {
//             padding: 10px 6px;
//             border-radius: 10px;
//           }

//           .pg-tip-icon {
//             font-size: 20px;
//             margin-bottom: 4px;
//           }

//           .pg-tip p {
//             font-size: 11px;
//             line-height: 1.3;
//           }
//         }
//       `}</style>
//     </div>
//   );
// };

// export default PackageGraph;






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
import {
  MONTHS, DOWN_COLOR,
  formatPrice, toChartData, tooltipAfterLabel, colorFor, yAxisTick
} from './packageChart';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const API_BASE_URL = import.meta.env.VITE_BASE_URL;
const THIS_YEAR = new Date().getFullYear();
const BRAND = '#5e2e10';
const AXIS_COLOR = '#333';

// ---------- Straight lines from origin ----------
const ORIGIN_LABEL = '';
const POINT_ARRAY_KEYS = [
  'pointRadius', 'pointHoverRadius', 'pointHitRadius',
  'pointBackgroundColor', 'pointBorderColor', 'pointBorderWidth', 'pointStyle'
];

/**
 * সব line নিচের বাঁ কোণের (0) একই বিন্দু থেকে শুরু হবে,
 * তারপর সোজা line — প্রতি মাসে একটা dot।
 */
const toStraightLineData = (history, isMobile) => {
  const base = toChartData(history);
  const n = (base.labels || []).length;

  return {
    ...base,
    labels: [ORIGIN_LABEL, ...(base.labels || [])],
    datasets: (base.datasets || []).map((ds) => {
      const color = ds.borderColor || BRAND;
      const out = {
        ...ds,
        data: [0, ...(ds.data || [])],
        tension: 0,                     // সোজা line, বাঁকা না
        cubicInterpolationMode: 'default',
        stepped: false,
        fill: false,                    // নিচে রঙ ভরা থাকবে না
        spanGaps: true,                 // মাঝে data না থাকলেও line ভাঙবে না
        borderWidth: isMobile ? 2 : 2.5,
        pointBackgroundColor: ds.pointBackgroundColor || color,
        pointBorderColor: ds.pointBorderColor || '#fff',
        pointBorderWidth: ds.pointBorderWidth ?? 2,
      };

      // per-point array থাকলে origin এর জন্য সামনে একটা value যোগ করি
      POINT_ARRAY_KEYS.forEach((key) => {
        if (Array.isArray(out[key])) {
          out[key] = [key.includes('Radius') ? 0 : out[key][0], ...out[key]];
        }
      });

      // origin বিন্দুতে dot দেখাবে না, বাকি সব মাসে dot
      const r = isMobile ? 3.5 : 5;
      if (!Array.isArray(out.pointRadius)) {
        out.pointRadius = [0, ...Array(n).fill(ds.pointRadius ?? r)];
      }
      if (!Array.isArray(out.pointHoverRadius)) {
        out.pointHoverRadius = [0, ...Array(n).fill(ds.pointHoverRadius ?? r + 2)];
      }
      return out;
    })
  };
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

const PackageGraph = () => {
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

  const chartData = useMemo(() => toStraightLineData(history, isMobile), [history, isMobile]);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    elements: {
      line: { tension: 0, borderCapStyle: 'round', borderJoinStyle: 'round' }
    },
    layout: {
      padding: isMobile ? { left: 0, right: 8, top: 8 } : { top: 10, right: 16 }
    },
    plugins: {
      legend: {
        display: !isMobile,
        position: 'top',
        labels: {
          font: { size: 12, weight: 'bold', family: 'Poppins, sans-serif' },
          usePointStyle: true,
          boxWidth: 10,
          padding: 15
        }
      },
      tooltip: {
        backgroundColor: BRAND,
        titleColor: '#fff',
        bodyColor: '#ddd',
        borderColor: BRAND,
        borderWidth: 1,
        bodyFont: { size: isMobile ? 11 : 12 },
        // origin (0) বিন্দুর tooltip দেখাবে না
        filter: (item) => item.raw !== null && item.dataIndex !== 0,
        callbacks: {
          title: (items) => (items[0] && items[0].label ? `${items[0].label} ${year}` : ''),
          label: (context) => `${context.dataset.label || ''}: ${formatPrice(context.raw)}`,
          // origin যোগ করায় index ১ ঘর সরেছে — আসল মাসের index পাঠাই
          afterLabel: (context) => tooltipAfterLabel({ ...context, dataIndex: context.dataIndex - 1 })
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        min: 0,
        grid: {
          color: 'rgba(0,0,0,0.06)',
          drawBorder: true,           // Chart.js v3
          borderColor: AXIS_COLOR,
          borderWidth: 2,
        },
        border: { display: true, color: AXIS_COLOR, width: 2 }, // Chart.js v4
        title: {
          display: !isMobile,
          text: '💰 Price (BDT)',
          font: { size: 12, weight: 'bold' },
          color: '#555'
        },
        ticks: {
          callback: yAxisTick,
          font: { size: isMobile ? 9 : 11 },
          maxTicksLimit: isMobile ? 5 : 8
        }
      },
      x: {
        offset: false,                // প্রথম বিন্দু একদম কোণায়
        grid: {
          display: false,
          drawBorder: true,
          borderColor: AXIS_COLOR,
          borderWidth: 2,
        },
        border: { display: true, color: AXIS_COLOR, width: 2 },
        title: {
          display: !isMobile,
          text: `📅 Months (${year})`,
          font: { size: 12, weight: 'bold' },
          color: '#555'
        },
        ticks: {
          font: { size: isMobile ? 9 : 11 },
          maxRotation: isMobile ? 0 : 50,
          minRotation: 0,
          autoSkip: true,
          autoSkipPadding: isMobile ? 6 : 3
        }
      }
    }
  };

  const hasData = history.datasets.some((ds) => (ds.data || []).some((v) => v !== null));

  const pill = (active, color) => ({
    padding: '6px 18px',
    background: active ? (color || BRAND) : '#f0f0f0',
    color: active ? 'white' : '#555',
    border: 'none',
    borderRadius: '20px',
    cursor: 'pointer',
    fontWeight: active ? '600' : '400',
    transition: 'all 0.3s ease',
    fontSize: '12px',
    whiteSpace: 'nowrap'
  });

  return (
    <div className="pg-page">
      <div className="pg-container">
        {/* Title */}
        <div className="pg-header">
          <h2 className="pg-title">Package Price History</h2>
          <p className="pg-subtitle">
            Month-by-month price of every package, and the month each price changed
          </p>
        </div>

        {/* Year + Package Filters */}
        <div className="pg-filters">
          <div className="pg-year">
            <span className="pg-filter-label">Year:</span>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="pg-year-select"
            >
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
                const color = colorFor(pkg, idx);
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

        {/* Line Chart */}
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
            <Line data={chartData} options={chartOptions} />
          )}
        </div>

        {isMobile && hasData && !loading && !error && (
          <p className="pg-mobile-caption">📅 Months ({year}) · 💰 Price (BDT)</p>
        )}

        {/* Legend */}
        {history.datasets.length > 0 && (
          <div className="pg-legend">
            {history.datasets.map((ds, idx) => {
              const color = colorFor(ds, idx);
              return (
                <div key={ds.package_id || idx} className="pg-legend-row">
                  <div className="pg-legend-name">
                    <span className="pg-legend-line" style={{ background: color }}></span>
                    <span
                      className="pg-legend-dot"
                      style={{ background: color, boxShadow: `0 0 0 1px ${color}` }}
                    ></span>
                    <span className="pg-legend-label">{ds.label}</span>
                  </div>

                  <span className="pg-legend-price">· now {formatPrice(ds.current_price)}</span>

                  {(ds.changes || []).length > 0 && (
                    <div className="pg-legend-chips">
                      {ds.changes.map((c) => (
                        <span
                          key={c.index}
                          className="pg-chip"
                          style={{ background: c.type === 'up' ? '#f59e0b' : DOWN_COLOR }}
                        >
                          {c.type === 'up' ? '↑' : '↓'} {MONTHS[c.index]}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Investment Tips */}
        <div className="pg-tips">
          <h3 className="pg-tips-title">💡 Investment Tips</h3>
          <div className="pg-tips-grid">
            <div className="pg-tip">
              <div className="pg-tip-icon">📈</div>
              <p>Diversify your portfolio</p>
            </div>
            <div className="pg-tip">
              <div className="pg-tip-icon">⏰</div>
              <p>Long-term investments</p>
            </div>
            <div className="pg-tip">
              <div className="pg-tip-icon">🎯</div>
              <p>Monitor price trends</p>
            </div>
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
        }
        .pg-container {
          width: 100%;
          max-width: 1350px;
          margin: 0 auto;
          padding: 0 20px;
        }

        /* ===== Header ===== */
        .pg-header { text-align: center; margin-bottom: 30px; }
        .pg-title {
          font-size: 28px;
          font-weight: 700;
          color: ${BRAND};
          margin-bottom: 5px;
          font-family: serif;
        }
        .pg-subtitle { font-size: 14px; color: #777; margin: 0; }

        /* ===== Filters ===== */
        .pg-filters {
          margin-bottom: 25px;
          padding: 15px 20px;
          background: white;
          border-radius: 12px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.08);
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          justify-content: center;
          align-items: center;
        }
        .pg-year,
        .pg-pkg-filter,
        .pg-pills {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
          justify-content: center;
        }
        .pg-filter-label { font-size: 13px; font-weight: 600; color: #555; }
        .pg-year-select {
          padding: 6px 14px;
          border-radius: 20px;
          border: 1px solid ${BRAND};
          color: ${BRAND};
          font-weight: 600;
          font-size: 12px;
          background: white;
          cursor: pointer;
          margin-right: 12px;
        }

        /* ===== Chart ===== */
        .pg-chart-card {
          background: white;
          border-radius: 16px;
          padding: 25px;
          box-shadow: 0 2px 12px rgba(0,0,0,0.08);
          margin-bottom: 25px;
          height: 450px;
          width: 100%;
          border: 1px solid #e8e8e8;
        }
        .pg-mobile-caption {
          text-align: center;
          font-size: 11px;
          color: #777;
          margin: -15px 0 20px;
        }

        /* ===== Legend ===== */
        .pg-legend {
          display: flex;
          justify-content: center;
          gap: 12px 25px;
          flex-wrap: wrap;
          padding: 15px;
          background: white;
          border-radius: 12px;
          border: 1px solid #e8e8e8;
          margin-bottom: 25px;
        }
        .pg-legend-row {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 6px 8px;
          font-size: 13px;
          color: #333;
          font-weight: 500;
        }
        .pg-legend-name { display: flex; align-items: center; gap: 8px; }
        .pg-legend-line {
          display: inline-block;
          width: 25px;
          height: 3px;
          border-radius: 2px;
          flex-shrink: 0;
        }
        .pg-legend-dot {
          display: inline-block;
          width: 10px;
          height: 10px;
          border-radius: 50%;
          border: 2px solid white;
          flex-shrink: 0;
        }
        .pg-legend-label { font-weight: 600; }
        .pg-legend-price { color: #777; font-weight: 400; white-space: nowrap; }
        .pg-legend-chips { display: flex; flex-wrap: wrap; gap: 4px; }
        .pg-chip {
          color: white;
          font-size: 10px;
          padding: 2px 8px;
          border-radius: 12px;
          white-space: nowrap;
        }

        /* ===== Investment Tips ===== */
        .pg-tips {
          background: ${BRAND};
          border-radius: 16px;
          padding: 25px;
          color: white;
          text-align: center;
          border: 1px solid rgba(255,215,0,0.15);
        }
        .pg-tips-title { margin-bottom: 15px; color: #ffd700; font-size: 18px; }
        .pg-tips-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 15px;
          margin-top: 15px;
        }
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

          .pg-filters {
            padding: 14px;
            flex-direction: column;
            align-items: stretch;
            gap: 14px;
          }
          .pg-year { flex-wrap: nowrap; justify-content: flex-start; }
          .pg-year .pg-filter-label { min-width: 48px; }
          .pg-year-select { flex: 1; margin-right: 0; padding: 8px 14px; font-size: 13px; }
          .pg-pkg-filter { flex-direction: column; align-items: stretch; gap: 8px; }
          .pg-pills {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 8px;
          }
          .pg-pill {
            width: 100%;
            padding: 9px 10px !important;
            font-size: 12px !important;
            overflow: hidden;
            text-overflow: ellipsis;
            text-align: center;
          }
          .pg-pill-all { grid-column: 1 / -1; }

          .pg-chart-card {
            height: 320px;
            padding: 12px 8px;
            border-radius: 12px;
            margin-bottom: 20px;
          }

          .pg-legend {
            flex-direction: column;
            align-items: stretch;
            gap: 0;
            padding: 4px 14px;
          }
          .pg-legend-row {
            flex-direction: column;
            align-items: flex-start;
            gap: 4px;
            padding: 12px 0;
            border-bottom: 1px solid #f0f0f0;
          }
          .pg-legend-row:last-child { border-bottom: none; }
          .pg-legend-line { width: 18px; }
          .pg-legend-label { font-size: 14px; }
          .pg-legend-price { font-size: 12px; padding-left: 44px; }
          .pg-legend-chips { padding-left: 44px; }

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

export default PackageGraph;