import React, { useEffect, useState } from 'react';
import Header from './Common/Header';
import Footer from './Common/Footer';
import {
  FaBuilding, FaMask, FaCamera, FaCocktail, FaBirthdayCake,
  FaGem, FaPhoneAlt, FaTimes,
} from 'react-icons/fa';
import { Modal } from 'react-bootstrap';

// Swiper
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Navigation, Pagination } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';

// Membership icon — অন্য icon চাইলে শুধু এখানে বদলাও
const MembershipIcon = FaGem;

/* ---------- Colors (আগের মতোই) ---------- */
const C = {
  bg: '#0B0A08',
  panel: '#141210',
  panelAlt: '#181512',
  gold: '#C9A15C',
  goldSoft: 'rgba(201,161,92,0.16)',
  goldLine: 'rgba(201,161,92,0.35)',
  ivory: '#F2ECDE',
  muted: '#A79E8E',
  mutedDim: '#7A7266',
};

const API_BASE_URL = import.meta.env.VITE_BASE_URL;
const STORAGE_BASE = (API_BASE_URL || '').replace(/\/api\/?$/, '');
const FALLBACK_CLUB_IMAGE = 'https://i.ibb.co.com/F4wxhh4L/Whats-App-Image-2026-05-24-at-3-40-22-PM-1.jpg';

const PLACEHOLDER =
  'data:image/svg+xml;charset=UTF-8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600">
      <rect width="100%" height="100%" fill="${C.panel}"/>
      <text x="50%" y="50%" fill="${C.gold}" font-family="sans-serif" font-size="22"
        text-anchor="middle" dominant-baseline="middle">No Image</text>
    </svg>`
  );

// Laravel storage path → full URL
const getImageUrl = (path, fallback = PLACEHOLDER) => {
  if (!path) return fallback;
  if (path.startsWith('http')) return path;
  const clean = path.replace(/^\/+/, '').replace(/^storage\//, '');
  return `${STORAGE_BASE}/storage/${clean}`;
};

const SERVICES = [
  { id: 1, title: 'Corporate Events', icon: FaBuilding, text: 'Meetings, conferences and corporate gatherings in a refined private setting.' },
  { id: 2, title: 'Branded Events', icon: FaMask, text: 'Product launches and brand experiences tailored to your identity.' },
  { id: 3, title: 'Commercial Shoots', icon: FaCamera, text: 'Elegant interiors and scenic spaces for photo and video production.' },
  { id: 4, title: 'Private Parties', icon: FaCocktail, text: 'Exclusive evenings with curated drinks, music and hospitality.' },
  { id: 5, title: 'Birthday Parties', icon: FaBirthdayCake, text: 'Memorable celebrations planned and hosted with care.' },
  { id: 6, title: 'VIP Service', icon: MembershipIcon, text: 'Dedicated attention and premium amenities for our members.' },
];

const Spinner = ({ text }) => (
  <div className="club-loading">
    <div className="club-spinner" />
    {text && <p>{text}</p>}
  </div>
);

const SectionTitle = ({ eyebrow, title, subtitle }) => (
  <div className="club-section-title">
    {eyebrow && <span className="club-eyebrow">{eyebrow}</span>}
    <h2>{title}</h2>
    <span className="club-line" />
    {subtitle && <p>{subtitle}</p>}
  </div>
);

const Club = () => {
  const [showModal, setShowModal] = useState(false);
  const [clubInfo, setClubInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [galleryImages, setGalleryImages] = useState([]);
  const [galleryLoading, setGalleryLoading] = useState(true);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const fetchClubInfo = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`${API_BASE_URL}/club-infos`);
      const result = await res.json();

      if (result.success && Array.isArray(result.data) && result.data.length > 0) {
        setClubInfo(result.data[0]);
      } else {
        setError('No club information found');
      }
    } catch (err) {
      console.error('Error fetching club info:', err);
      setError('Failed to load club information');
    } finally {
      setLoading(false);
    }
  };

  const fetchGallery = async () => {
    try {
      setGalleryLoading(true);
      const res = await fetch(`${API_BASE_URL}/club-gallery`);
      const result = await res.json();
      // { data: { data: [...] } } (paginated) অথবা { data: [...] } দুটোই সামলায়
      const list = result?.data?.data || (Array.isArray(result?.data) ? result.data : []);
      setGalleryImages(result.success ? list : []);
    } catch (err) {
      console.error('Error fetching gallery:', err);
      setGalleryImages([]);
    } finally {
      setGalleryLoading(false);
    }
  };

  useEffect(() => {
    fetchClubInfo();
    fetchGallery();
  }, []);

  const clubName = clubInfo?.club_name || 'Akashbari Club';
  const clubPhone = clubInfo?.club_phone;

  return (
    <>
      <Header />

      <main className="club-page">
        {loading ? (
          <Spinner text="Loading club information…" />
        ) : error ? (
          <div className="club-loading">
            <p className="club-error">{error}</p>
            <button className="club-btn club-btn-outline" onClick={fetchClubInfo}>Try Again</button>
          </div>
        ) : (
          <>
            {/* ---------- 1. Club Info ---------- */}
            <section className="club-hero">
              <div className="container">
                <div className="row align-items-center g-5">
                  <div className="col-lg-6">
                    <span className="club-eyebrow">Private Members' Lounge</span>
                    <h1 className="club-hero-title">{clubName}</h1>
                    <span className="club-line club-line-left" />

                    <p className="club-hero-text">
                      {clubInfo?.club_history || 'No history available'}
                    </p>

                    <div className="club-hero-actions">
                      <button className="club-btn club-btn-solid" onClick={() => setShowModal(true)}>
                        <MembershipIcon /> Membership
                      </button>
                      {clubPhone && (
                        <a href={`tel:${clubPhone}`} className="club-btn club-btn-outline">
                          <FaPhoneAlt /> {clubPhone}
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="col-lg-6">
                    <div className="club-hero-img">
                      <img
                        src={getImageUrl(clubInfo?.image, FALLBACK_CLUB_IMAGE)}
                        alt={clubName}
                        onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = FALLBACK_CLUB_IMAGE; }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* ---------- 2. Services ---------- */}
            <section className="club-section club-section-alt">
              <div className="container">
                <SectionTitle
                  eyebrow="What We Offer"
                  title="Our Services"
                  subtitle="From corporate gatherings to private celebrations, every occasion is hosted with comfort, privacy and attention to detail."
                />

                <div className="row g-4">
                  {SERVICES.map(({ id, title, text, icon: Icon }) => (
                    <div key={id} className="col-md-6 col-lg-4">
                      <div className="club-service">
                        <div className="club-service-icon"><Icon size={22} /></div>
                        <h5>{title}</h5>
                        <p>{text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* ---------- 3. Facilities (Gallery API) ---------- */}
            <section className="club-section">
              <div className="container">
                <SectionTitle eyebrow="Inside the Club" title="Facilities Overview" />

                {galleryLoading ? (
                  <Spinner text="Loading gallery…" />
                ) : galleryImages.length === 0 ? (
                  <p className="text-center" style={{ color: C.muted }}>No facilities images available</p>
                ) : (
                  <Swiper
                    className="club-swiper"
                    modules={[Autoplay, Navigation, Pagination]}
                    spaceBetween={20}
                    slidesPerView={1}
                    loop={galleryImages.length > 3}
                    autoplay={{ delay: 3500, disableOnInteraction: false }}
                    navigation
                    pagination={{ clickable: true }}
                    breakpoints={{
                      768: { slidesPerView: 2 },
                      1024: { slidesPerView: 3 },
                    }}
                  >
                    {galleryImages.map((image) => (
                      <SwiperSlide key={image.id}>
                        <div className="club-facility">
                          <img
                            src={getImageUrl(image.image)}
                            alt={image.title || 'Club Facility'}
                            loading="lazy"
                            onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = PLACEHOLDER; }}
                          />
                          <div className="club-facility-caption">
                            {image.title || 'Club Facility'}
                          </div>
                        </div>
                      </SwiperSlide>
                    ))}
                  </Swiper>
                )}
              </div>
            </section>
          </>
        )}
      </main>

      <Footer />

      {/* ---------- Floating Membership button ---------- */}
      {!loading && !error && (
        <button className="club-fab" onClick={() => setShowModal(true)} aria-label="Membership">
          <MembershipIcon />
          <span>Membership</span>
        </button>
      )}

      {/* ---------- Membership Modal ---------- */}
      <Modal
        show={showModal}
        onHide={() => setShowModal(false)}
        centered
        contentClassName="club-modal"
      >
        <button className="club-modal-close" onClick={() => setShowModal(false)} aria-label="Close">
          <FaTimes />
        </button>

        <div className="club-modal-body">
          <div className="club-modal-icon"><MembershipIcon size={22} /></div>
          <span className="club-eyebrow">Coming Soon</span>
          <h3>{clubName}</h3>
          <p className="club-modal-sub">Membership</p>
          <div className="club-modal-year">2027</div>
          <p className="club-modal-text">Get ready to be part of an exclusive experience!</p>

          <div className="club-modal-actions">
            {clubPhone && (
              <a href={`tel:${clubPhone}`} className="club-btn club-btn-solid">
                <FaPhoneAlt /> Call Us
              </a>
            )}
            <button className="club-btn club-btn-outline" onClick={() => setShowModal(false)}>
              Close
            </button>
          </div>
        </div>
      </Modal>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;700&family=Jost:wght@300;400;500;600&display=swap');

        .club-page {
          background: ${C.bg};
          color: ${C.ivory};
          font-family: 'Jost', 'Inter', sans-serif;
          min-height: 60vh;
        }
        .club-page h1, .club-page h2, .club-page h3,
        .club-modal h3 {
          font-family: 'Playfair Display', Georgia, serif;
        }

        /* ---------- Shared ---------- */
        .club-eyebrow {
          display: inline-block;
          font-size: 0.72rem;
          letter-spacing: 0.3em;
          text-transform: uppercase;
          color: ${C.gold};
          font-weight: 500;
        }
        .club-line {
          display: block;
          width: 60px;
          height: 2px;
          margin: 18px auto;
          background: ${C.gold};
        }
        .club-line-left { margin-left: 0; }

        .club-btn {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 12px 26px;
          border-radius: 999px;
          font-size: 0.85rem;
          font-weight: 600;
          letter-spacing: 0.06em;
          text-decoration: none;
          cursor: pointer;
          transition: all 0.25s ease;
        }
        .club-btn-solid {
          background: ${C.gold};
          color: ${C.bg};
          border: 1px solid ${C.gold};
        }
        .club-btn-solid:hover {
          background: transparent;
          color: ${C.gold};
        }
        .club-btn-outline {
          background: transparent;
          color: ${C.gold};
          border: 1px solid ${C.goldLine};
        }
        .club-btn-outline:hover {
          border-color: ${C.gold};
          background: ${C.goldSoft};
          color: ${C.ivory};
        }

        .club-loading {
          min-height: 60vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 16px;
          color: ${C.muted};
          text-align: center;
        }
        .club-error { color: #D98A6E; margin: 0; }
        .club-spinner {
          width: 36px;
          height: 36px;
          border: 2px solid ${C.goldSoft};
          border-top-color: ${C.gold};
          border-radius: 50%;
          animation: club-spin 0.9s linear infinite;
        }
        @keyframes club-spin { to { transform: rotate(360deg); } }

        /* ---------- Hero ---------- */
        .club-hero { padding: 90px 0; }
        .club-hero-title {
          font-size: clamp(2.2rem, 5vw, 3.4rem);
          font-weight: 700;
          margin: 12px 0 0;
          color: ${C.ivory};
        }
        .club-hero-text {
          color: #CFC6B6;
          font-size: 1.02rem;
          line-height: 1.85;
          margin-bottom: 30px;
          white-space: pre-line;
        }
        .club-hero-actions { display: flex; flex-wrap: wrap; gap: 12px; }

        .club-hero-img {
          border-radius: 16px;
          overflow: hidden;
          border: 1px solid ${C.goldLine};
          box-shadow: 0 24px 60px rgba(0,0,0,0.5);
        }
        .club-hero-img img {
          display: block;
          width: 100%;
          height: 440px;
          object-fit: cover;
        }

        /* ---------- Sections ---------- */
        .club-section { padding: 90px 0; }
        .club-section-alt {
          background: ${C.panel};
          border-top: 1px solid ${C.goldSoft};
          border-bottom: 1px solid ${C.goldSoft};
        }
        .club-section-title { text-align: center; margin-bottom: 48px; }
        .club-section-title h2 {
          font-size: clamp(1.9rem, 4vw, 2.4rem);
          font-weight: 700;
          color: ${C.ivory};
          margin: 10px 0 0;
        }
        .club-section-title p {
          max-width: 620px;
          margin: 0 auto;
          color: ${C.muted};
          font-size: 0.95rem;
          line-height: 1.7;
        }

        /* ---------- Service card ---------- */
        .club-service {
          height: 100%;
          padding: 28px;
          border-radius: 14px;
          background: ${C.panelAlt};
          border: 1px solid ${C.goldSoft};
          transition: transform 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease;
        }
        .club-service:hover {
          transform: translateY(-5px);
          border-color: ${C.gold};
          box-shadow: 0 16px 30px -14px rgba(201,161,92,0.35);
        }
        .club-service-icon {
          width: 50px;
          height: 50px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: ${C.goldSoft};
          color: ${C.gold};
          margin-bottom: 18px;
        }
        .club-service h5 {
          font-size: 1.02rem;
          font-weight: 600;
          letter-spacing: 0.04em;
          color: ${C.ivory};
          margin-bottom: 8px;
        }
        .club-service p {
          margin: 0;
          color: ${C.mutedDim};
          font-size: 0.9rem;
          line-height: 1.6;
        }

        /* ---------- Facilities slider ---------- */
        .club-swiper { padding-bottom: 46px !important; }
        .club-facility {
          position: relative;
          height: 380px;
          border-radius: 14px;
          overflow: hidden;
          border: 1px solid ${C.goldSoft};
        }
        .club-facility img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transition: transform 0.6s ease;
        }
        .club-facility:hover img { transform: scale(1.05); }
        .club-facility-caption {
          position: absolute;
          left: 0; right: 0; bottom: 0;
          padding: 40px 20px 16px;
          background: linear-gradient(to top, rgba(11,10,8,0.9), transparent);
          color: ${C.ivory};
          font-family: 'Playfair Display', Georgia, serif;
          font-size: 1rem;
          letter-spacing: 0.04em;
        }
        .club-swiper .swiper-button-next,
        .club-swiper .swiper-button-prev {
          color: ${C.gold};
          transform: scale(0.7);
        }
        .club-swiper .swiper-pagination-bullet { background: ${C.gold}; opacity: 0.35; }
        .club-swiper .swiper-pagination-bullet-active { opacity: 1; }

        /* ---------- Floating button ---------- */
        .club-fab {
          position: fixed;
          right: 24px;
          bottom: 24px;
          z-index: 1000;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 12px 20px;
          border-radius: 999px;
          background: ${C.gold};
          color: ${C.bg};
          border: none;
          font-family: 'Jost', sans-serif;
          font-size: 0.85rem;
          font-weight: 600;
          letter-spacing: 0.06em;
          box-shadow: 0 10px 28px rgba(0,0,0,0.45);
          cursor: pointer;
          transition: transform 0.25s ease, box-shadow 0.25s ease;
        }
        .club-fab:hover {
          transform: translateY(-3px);
          box-shadow: 0 14px 34px rgba(201,161,92,0.35);
        }

        /* ---------- Modal ---------- */
        .club-modal {
          position: relative;
          background: ${C.panel} !important;
          color: ${C.ivory};
          border: 1px solid ${C.goldLine} !important;
          border-radius: 18px !important;
          font-family: 'Jost', sans-serif;
          overflow: hidden;
        }
        .club-modal-close {
          position: absolute;
          top: 14px;
          right: 14px;
          width: 34px;
          height: 34px;
          border-radius: 50%;
          border: 1px solid ${C.goldSoft};
          background: transparent;
          color: ${C.muted};
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.2s ease;
          z-index: 1;
        }
        .club-modal-close:hover { color: ${C.gold}; border-color: ${C.gold}; }
        .club-modal-body { padding: 48px 32px 36px; text-align: center; }
        .club-modal-icon {
          width: 56px;
          height: 56px;
          margin: 0 auto 16px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: ${C.goldSoft};
          color: ${C.gold};
        }
        .club-modal h3 {
          font-size: 2rem;
          font-weight: 700;
          color: ${C.gold};
          margin: 10px 0 4px;
        }
        .club-modal-sub { color: ${C.ivory}; font-style: italic; margin-bottom: 18px; }
        .club-modal-year {
          display: inline-block;
          padding: 6px 26px;
          border-radius: 999px;
          border: 1px solid ${C.gold};
          color: ${C.gold};
          font-size: 1.3rem;
          font-weight: 700;
          letter-spacing: 0.12em;
        }
        .club-modal-text { color: ${C.muted}; margin: 18px 0 26px; }
        .club-modal-actions { display: flex; justify-content: center; flex-wrap: wrap; gap: 10px; }

        /* ---------- Responsive ---------- */
        @media (max-width: 991px) {
          .club-hero { padding: 60px 0; }
          .club-hero-img img { height: 340px; }
          .club-section { padding: 64px 0; }
        }
        @media (max-width: 576px) {
          .club-hero-img img { height: 260px; }
          .club-facility { height: 300px; }
          .club-service { padding: 22px; }
          .club-fab { right: 16px; bottom: 16px; padding: 11px 16px; }
          .club-fab span { display: none; }
          .club-modal-body { padding: 44px 20px 28px; }
          .club-modal h3 { font-size: 1.6rem; }
        }
      `}</style>
    </>
  );
};

export default Club;