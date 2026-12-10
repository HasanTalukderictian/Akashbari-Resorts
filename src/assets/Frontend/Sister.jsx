import React, { useState, useEffect } from 'react';
import axios from 'axios';
import 'bootstrap/dist/css/bootstrap.min.css';
import '../css/sister.css';

// API + ছবির domain (.env এর VITE_BASE_URL থেকে, না থাকলে app domain)
const API_BASE_URL = (import.meta.env.VITE_BASE_URL || 'https://app.akashbariresort.com/api').replace(/\/+$/, '');
const API_URL = API_BASE_URL.replace(/\/api$/, '');

// Offline placeholder (via.placeholder.com বন্ধ হয়ে গেছে)
const LOGO_PLACEHOLDER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="100%" height="100%" rx="12" fill="#f6eee9"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="Arial" font-size="13" fill="#5e2e10">Logo</text></svg>');

// "/storage/affiliates/x.jpg" → "https://app.akashbariresort.com/storage/affiliates/x.jpg"
const getImageUrl = (imagePath) => {
  if (!imagePath) return LOGO_PLACEHOLDER;
  const value = String(imagePath).trim();
  if (/^https?:\/\//i.test(value) && !/localhost|127\.0\.0\.1/i.test(value)) return value;
  const clean = value.replace(/^https?:\/*[^/]+/i, '').replace(/^\/+/, '');
  return clean.startsWith('storage/') ? `${API_URL}/${clean}` : `${API_URL}/storage/${clean}`;
};

const Sister = () => {
  const [affiliates, setAffiliates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Brand Color
  const brandColor = '#5e2e10';

  useEffect(() => {
    fetchAffiliates();
  }, []);

  const fetchAffiliates = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_BASE_URL}/affiliates`);
      if (response.data.success) {
        const list = Array.isArray(response.data.data) ? response.data.data : [];
        setAffiliates(
          list
            .filter((a) => !a.status || a.status === 'active')
            .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
        );
      }
    } catch (err) {
      console.error('Error fetching affiliates:', err);
      setError('Failed to load affiliates');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center py-5">
        <div className="text-secondary">Loading affiliates...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-danger text-center py-5">
        {error}
      </div>
    );
  }

  if (affiliates.length === 0) return null;

  // ডুপ্লিকেট ডেটা তৈরি করুন স্লাইডিং ইফেক্টের জন্য
  const duplicateAffiliates = [...affiliates, ...affiliates, ...affiliates];

  return (
    <div className="bg-white py-5">
      <div className="container">
        {/* Header - Center and Brand Color */}
        <h2
          className="display-6 fw-bold mb-4 affiliate-header"
          style={{
            color: brandColor,
            textAlign: 'center',
            fontWeight: 700,
            fontFamily: 'serif'
          }}
        >
          Our Sister Concerns
        </h2>

        {/* Decorative Line with Brand Color */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '15px',
          marginBottom: '30px',
        }}>
          <span style={{
            flex: '0 0 60px',
            height: '2px',
            background: `linear-gradient(90deg, transparent, ${brandColor})`,
          }}></span>
          <span style={{
            color: brandColor,
            fontSize: '18px',
          }}>✦</span>
          <span style={{
            flex: '0 0 60px',
            height: '2px',
            background: `linear-gradient(90deg, ${brandColor}, transparent)`,
          }}></span>
        </div>

        {/* Clients Slider */}
        <div className="affiliate-container">
          <div className="affiliate-slider">
            {duplicateAffiliates.map((affiliate, index) => (
              <a
                key={`${affiliate.id}-${index}`}
                href={affiliate.website || undefined}
                target="_blank"
                rel="noopener noreferrer"
                title={affiliate.title}
                className="affiliate-box d-flex flex-column align-items-center justify-content-center text-decoration-none"
                style={{
                  borderColor: brandColor // ইনলাইন স্টাইলেও বর্ডার কালার সেট
                }}
                aria-hidden={index >= affiliates.length ? 'true' : undefined}
                tabIndex={index >= affiliates.length ? -1 : undefined}
              >
                {/* Image Container */}
                <div className="affiliate-img-wrapper">
                  <img
                    src={getImageUrl(affiliate.image)}
                    alt={affiliate.title}
                    className="affiliate-img"
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = LOGO_PLACEHOLDER;
                    }}
                  />
                </div>

                {/* Company Name */}
                <h6 className="affiliate-title">
                  {affiliate.title}
                </h6>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sister;