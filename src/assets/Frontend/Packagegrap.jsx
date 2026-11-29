import React, { useState, useEffect } from 'react';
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
  MONTHS, UP_COLOR, DOWN_COLOR,
  formatPrice, toChartData, tooltipAfterLabel, allChanges, colorFor, yAxisTick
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

const PackageGraph = () => {
  const [packages, setPackages] = useState([]);
  const [selectedPackage, setSelectedPackage] = useState('all');
  const [year, setYear] = useState(THIS_YEAR);
  const [years, setYears] = useState([THIS_YEAR]);
  const [history, setHistory] = useState({ months: MONTHS, datasets: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Brand color
  const brandColor = '#5e2e10';

  // Packages (for the filter buttons)
  useEffect(() => {
    axios.get(`${API_BASE_URL}/packages`)
      .then((res) => {
        if (res.data.success === true) setPackages(res.data.data || []);
      })
      .catch((err) => console.error('Error fetching packages:', err));
  }, []);

  // Real monthly price history from the API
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

  const changes = allChanges(history);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    plugins: {
      legend: {
        position: 'top',
        labels: {
          font: { size: 12, weight: 'bold', family: 'Poppins, sans-serif' },
          usePointStyle: true,
          boxWidth: 10,
          padding: 15
        }
      },
      tooltip: {
        backgroundColor: brandColor,
        titleColor: '#fff',
        bodyColor: '#ddd',
        borderColor: brandColor,
        borderWidth: 1,
        filter: (item) => item.raw !== null,
        callbacks: {
          title: (items) => (items[0] ? `${items[0].label} ${year}` : ''),
          label: (context) => `${context.dataset.label || ''}: ${formatPrice(context.raw)}`,
          afterLabel: tooltipAfterLabel
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: 'rgba(0,0,0,0.08)',
          drawBorder: true,
        },
        title: {
          display: true,
          text: '💰 Price (BDT)',
          font: { size: 12, weight: 'bold' },
          color: '#555'
        },
        ticks: {
          callback: yAxisTick,
          font: { size: 11 }
        }
      },
      x: {
        grid: {
          display: true,
          color: 'rgba(0,0,0,0.05)'
        },
        title: {
          display: true,
          text: `📅 Months (${year})`,
          font: { size: 12, weight: 'bold' },
          color: '#555'
        },
        ticks: {
          font: { size: 11 }
        }
      }
    }
  };

  const hasData = history.datasets.some((ds) => (ds.data || []).some((v) => v !== null));

  const pill = (active, color) => ({
    padding: '6px 18px',
    background: active ? (color || brandColor) : '#f0f0f0',
    color: active ? 'white' : '#555',
    border: 'none',
    borderRadius: '20px',
    cursor: 'pointer',
    fontWeight: active ? '600' : '400',
    transition: 'all 0.3s ease',
    fontSize: '12px'
  });

  return (
    <div style={{
      width: '100%',
      minHeight: '100vh',
      background: '#f8f9fa',
      fontFamily: 'Poppins, sans-serif',
      padding: '30px 0'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '1350px',
        margin: '0 auto',
        padding: '0 20px'
      }}>
        {/* Title */}
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <h2 style={{
            fontSize: '28px',
            fontWeight: '700',
            color: '#5e2e10',
            marginBottom: '5px',
            fontFamily: 'serif'
          }}>
            Package Price History
          </h2>
          <p style={{ fontSize: '14px', color: '#777' }}>
            Month-by-month price of every package, and the month each price changed
          </p>
        </div>

        {/* Year + Package Filters */}
        <div style={{
          marginBottom: '25px',
          padding: '15px 20px',
          background: 'white',
          borderRadius: '12px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '10px',
          justifyContent: 'center',
          alignItems: 'center'
        }}>
          <span style={{ fontSize: '13px', fontWeight: '600', color: '#555' }}>Year:</span>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            style={{
              padding: '6px 14px', borderRadius: '20px', border: `1px solid ${brandColor}`,
              color: brandColor, fontWeight: 600, fontSize: '12px', background: 'white', cursor: 'pointer',
              marginRight: '12px'
            }}
          >
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>

          <span style={{ fontSize: '13px', fontWeight: '600', color: '#555', marginRight: '4px' }}>
            Filter:
          </span>
          <button onClick={() => setSelectedPackage('all')} style={pill(selectedPackage === 'all')}>
            All Packages
          </button>
          {packages.map((pkg, idx) => {
            const color = colorFor(pkg, idx);
            const key = String(pkg.id);
            return (
              <button key={pkg.id} onClick={() => setSelectedPackage(key)} style={pill(selectedPackage === key, color)}>
                {pkg.name || `Package ${idx + 1}`}
              </button>
            );
          })}
        </div>

        {/* Line Chart Container */}
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '25px',
          boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
          marginBottom: '25px',
          height: '450px',
          width: '100%',
          border: '1px solid #e8e8e8'
        }}>
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border" role="status" style={{ width: '3rem', height: '3rem', color: brandColor }}>
                <span className="visually-hidden">Loading...</span>
              </div>
              <p className="mt-3" style={{ color: '#555' }}>Loading price history...</p>
            </div>
          ) : error ? (
            <div className="text-center py-5"><p className="text-muted">{error}</p></div>
          ) : !hasData ? (
            <div className="text-center py-5"><p className="text-muted">No price data for {year}.</p></div>
          ) : (
            <Line data={toChartData(history)} options={chartOptions} />
          )}
        </div>

        {/* Legend */}
        {history.datasets.length > 0 && (
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '25px',
            flexWrap: 'wrap',
            padding: '15px',
            background: 'white',
            borderRadius: '12px',
            border: '1px solid #e8e8e8',
            marginBottom: '25px'
          }}>
            {history.datasets.map((ds, idx) => {
              const color = colorFor(ds, idx);
              return (
                <div key={ds.package_id || idx} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '13px',
                  color: '#333',
                  fontWeight: '500'
                }}>
                  <span style={{ display: 'inline-block', width: '25px', height: '3px', background: color, borderRadius: '2px' }}></span>
                  <span style={{
                    display: 'inline-block', width: '10px', height: '10px', borderRadius: '50%',
                    background: color, border: '2px solid white', boxShadow: '0 0 0 1px ' + color
                  }}></span>
                  {ds.label}
                  <span style={{ color: '#777', fontWeight: 400 }}>· now {formatPrice(ds.current_price)}</span>
                  {(ds.changes || []).map((c) => (
                    <span key={c.index} style={{
                      background: c.type === 'up' ? '#f59e0b' : DOWN_COLOR,
                      color: 'white',
                      fontSize: '10px',
                      padding: '2px 8px',
                      borderRadius: '12px',
                      marginLeft: '4px'
                    }}>
                      {c.type === 'up' ? '↑' : '↓'} {MONTHS[c.index]}
                    </span>
                  ))}
                </div>
              );
            })}
          </div>
        )}

        {/* Price changes of the year */}
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '20px 25px',
          border: '1px solid #e8e8e8',
          marginBottom: '25px'
        }}>
          <h3 style={{ fontSize: '17px', fontWeight: 700, color: brandColor, marginBottom: '12px' }}>
            📈 Price changes in {year}
          </h3>
          {changes.length === 0 ? (
            <p style={{ color: '#777', fontSize: '13px', margin: 0 }}>No price change in {year}.</p>
          ) : (
            <div style={{ display: 'grid', gap: '8px' }}>
              {changes.map((c, i) => (
                <div key={i} style={{
                  display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px',
                  padding: '10px 14px', borderRadius: '10px', background: '#f8f9fa', fontSize: '13px'
                }}>
                  <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: c.color }}></span>
                  <b style={{ minWidth: '120px' }}>{c.label}</b>
                  <span style={{ color: '#555', minWidth: '80px' }}>{c.month}</span>
                  <span>{formatPrice(c.from)} → <b>{formatPrice(c.to)}</b></span>
                  <span style={{ marginLeft: 'auto', fontWeight: 700, color: c.type === 'up' ? UP_COLOR : DOWN_COLOR }}>
                    {c.type === 'up' ? '▲ +' : '▼ '}{formatPrice(Math.abs(c.diff))}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Investment Tips */}
        <div style={{
          background: brandColor,
          borderRadius: '16px',
          padding: '25px',
          color: 'white',
          textAlign: 'center',
          border: '1px solid rgba(255,215,0,0.15)'
        }}>
          <h3 style={{ marginBottom: '15px', color: '#ffd700', fontSize: '18px' }}>💡 Investment Tips</h3>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '15px',
            marginTop: '15px'
          }}>
            <div style={{ background: 'rgba(255,255,255,0.1)', padding: '12px', borderRadius: '12px' }}>
              <div style={{ fontSize: '24px', marginBottom: '8px' }}>📈</div>
              <p style={{ fontSize: '13px' }}>Diversify your portfolio</p>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.1)', padding: '12px', borderRadius: '12px' }}>
              <div style={{ fontSize: '24px', marginBottom: '8px' }}>⏰</div>
              <p style={{ fontSize: '13px' }}>Long-term investments</p>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.1)', padding: '12px', borderRadius: '12px' }}>
              <div style={{ fontSize: '24px', marginBottom: '8px' }}>🎯</div>
              <p style={{ fontSize: '13px' }}>Monitor price trends</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PackageGraph;
