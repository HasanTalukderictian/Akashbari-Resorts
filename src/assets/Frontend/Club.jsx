import React, { useEffect, useRef, useState } from 'react';
import Header from './Common/Header';
import Footer from './Common/Footer';
import {
  FaBuilding, FaMask, FaCamera, FaCocktail,
  FaGem, FaTimes, FaCheckCircle,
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

// ✅ Hero ছবির মাপ
// HERO_IMG_HEIGHT_BOOST = 1.5 → আসল উচ্চতার চেয়ে 50% বেশি (ছবি চ্যাপ্টা/টানা হবে না, দুই পাশ সামান্য কাটবে)
// HERO_IMG_TOP_GAP      = section এর উপর থেকে ছবি কত নিচে শুরু হবে
const HERO_IMG_HEIGHT_BOOST = 1.5;
const HERO_IMG_TOP_GAP = '60px';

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

// ✅ Membership plans — Membership বাটনের নিচে দেখাবে
//    নতুন plan যোগ / লেখা বদলাতে শুধু এখানে বদলান
const MEMBERSHIPS = [
  {
    tier: 'Platinum',
    club: 'Akashbari Holidays Club & Lounge',
    years: 12,
    eligible: 'Villa Stack Holders',
    color: '#E4E1DA',
    soft: 'rgba(228,225,218,0.12)',
  },
  {
    tier: 'Gold',
    club: 'Akashbari Club & Lounge',
    years: 10,
    eligible: 'Presidential Suites & Earth Shelter',
    color: '#C9A15C',
    soft: 'rgba(201,161,92,0.14)',
  },
  {
    tier: 'Bronze',
    club: 'Akashbari Club & Lounge',
    years: 6,
    eligible: 'Superior Deluxe & Executive Suite',
    color: '#C98A55',
    soft: 'rgba(201,138,85,0.14)',
  },
];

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

// API এর image path → full URL
// - "uploads/..."  → public/uploads এ রাখা (club info)
// - "storage/..."  → আগে থেকেই storage path
// - অন্য সব        → storage/app/public এ রাখা (gallery ইত্যাদি)
const getImageUrl = (path, fallback = PLACEHOLDER, version) => {
  if (!path) return fallback;
  if (/^https?:\/\//i.test(path)) return path;

  const clean = path.replace(/\\/g, '/').replace(/^\/+/, '');
  const url = /^(uploads|storage)\//.test(clean)
    ? `${STORAGE_BASE}/${clean}`
    : `${STORAGE_BASE}/storage/${clean}`;

  // admin থেকে ছবি বদলালে browser যেন পুরনো cache দেখায় না
  return version ? `${url}?v=${encodeURIComponent(version)}` : url;
};

const SERVICES = [
  { id: 1, title: 'Corporate Events', icon: FaBuilding, text: 'Meetings, conferences and corporate gatherings in a refined private setting.' },
  { id: 2, title: 'Branded Events', icon: FaMask, text: 'Product launches and brand experiences tailored to your identity.' },
  { id: 3, title: 'Commercial Shoots', icon: FaCamera, text: 'Elegant interiors and scenic spaces for photo and video production.' },
  { id: 4, title: 'Private Parties', icon: FaCocktail, text: 'Exclusive evenings with curated drinks, music and hospitality.' },
  { id: 5, title: 'VIP Service', icon: MembershipIcon, text: 'Dedicated attention and premium amenities for our members.' },
];

const Spinner = ({ text }) => (
  <div className="club-loading">
    <div className="club-spinner" />
    {text && <p>{text}</p>}
  </div>
);

const SectionTitle = ({ eyebrow, title, subtitle }) => (
  <div className="club-section-title cl-reveal cl-up">
    {eyebrow && <span className="club-eyebrow">{eyebrow}</span>}
    <h2>{title}</h2>
    <span className="club-line" />
    {subtitle && <p>{subtitle}</p>}
  </div>
);

// ✅ Membership plan — পাশাপাশি card (✓ icon সহ)
const MembershipTiers = () => (
  <div className="club-tiers">
    <div className="club-tiers-label">
      <span className="club-tiers-label-line" />
      <span>Membership Plans</span>
      <span className="club-tiers-label-line" />
    </div>

    <ul className="club-tier-list">
      {MEMBERSHIPS.map((m, i) => (
        <li
          key={m.tier}
          className="club-tier"
          style={{ '--tier': m.color, '--tier-soft': m.soft, '--i': i }}
        >
          <div className="club-tier-top">
            <span className="club-tier-check" aria-hidden="true">
              <FaCheckCircle />
            </span>
            <span className="club-tier-years">{m.years} Years</span>
          </div>

          <h3 className="club-tier-name">{m.tier} Membership</h3>
          <div className="club-tier-club">{m.club}</div>

          <div className="club-tier-for">
            <span>For</span>
            {m.eligible}
          </div>
        </li>
      ))}
    </ul>
  </div>
);

const Club = () => {
  const [showModal, setShowModal] = useState(false);
  const [clubInfo, setClubInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [galleryImages, setGalleryImages] = useState([]);
  const [galleryLoading, setGalleryLoading] = useState(true);
  const [heroRatio, setHeroRatio] = useState(null); // ছবির আসল width / height

  // ✅ Scroll animation এর জন্য
  const pageRef = useRef(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const fetchClubInfo = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`${API_BASE_URL}/club-infos`, {
        headers: { Accept: 'application/json' },
      });
      const result = await res.json();

      // { data: [...] } অথবা { data: {...} } দুটোই সামলায়
      const info = Array.isArray(result?.data) ? result.data[0] : result?.data;

      if (result.success && info) {
        setClubInfo(info);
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
      const res = await fetch(`${API_BASE_URL}/club-gallery`, {
        headers: { Accept: 'application/json' },
      });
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

  // ✅ Scroll reveal — element screen এ এলে animate হবে
  useEffect(() => {
    if (loading || error || !pageRef.current) return;

    const items = pageRef.current.querySelectorAll('.cl-reveal:not(.is-visible)');

    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
    );

    items.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [loading, error, galleryLoading, galleryImages.length]);

  const clubName = clubInfo?.club_name || 'Akashbari Club';

  return (
    <>
      <Header />

      <main className="club-page" ref={pageRef}>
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
                {/* ছবি text এর সাথে উপরে মিলে শুরু হবে, ছবির আসল মাপ ঠিক থাকবে */}
                <div className="row align-items-start g-5">
                  <div className="col-lg-6">
                    <span className="club-eyebrow cl-reveal cl-left" style={{ '--d': '0ms' }}>
                      Private Members' Lounge
                    </span>
                    <h1 className="club-hero-title cl-reveal cl-left" style={{ '--d': '120ms' }}>
                      {clubName}
                    </h1>
                    <span className="club-line club-line-left cl-reveal" style={{ '--d': '240ms' }} />

                    <p className="club-hero-text cl-reveal cl-left" style={{ '--d': '300ms' }}>
                      {clubInfo?.club_history || 'No history available'}
                    </p>

                    <div className="club-hero-actions cl-reveal cl-left" style={{ '--d': '420ms' }}>
                      <button className="club-btn club-btn-solid" onClick={() => setShowModal(true)}>
                        <MembershipIcon /> Membership
                      </button>
                    </div>
                  </div>

                  <div className="col-lg-6 club-hero-img-col">
                    <div
                      className="club-hero-img cl-reveal cl-right"
                      style={{ '--d': '200ms', marginTop: HERO_IMG_TOP_GAP }}
                    >
                      <img
                        className="cl-kenburns"
                        src={getImageUrl(clubInfo?.image, FALLBACK_CLUB_IMAGE, clubInfo?.updated_at)}
                        alt={clubName}
                        // ছবি load হলে আসল অনুপাত নিয়ে 30% বেশি উঁচু করা হয়
                        style={heroRatio ? { aspectRatio: `${heroRatio / HERO_IMG_HEIGHT_BOOST}` } : undefined}
                        onLoad={(e) => {
                          const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
                          if (w && h) setHeroRatio(w / h);
                        }}
                        onError={(e) => {
                          console.error('Club image failed to load:', e.currentTarget.src);
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = FALLBACK_CLUB_IMAGE;
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* ✅ Membership plan — পুরো চওড়া জুড়ে পাশাপাশি */}
                <MembershipTiers />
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
                  {SERVICES.map(({ id, title, text, icon: Icon }, index) => (
                    <div
                      key={id}
                      className="col-md-6 col-lg-4 cl-reveal cl-up"
                      style={{ '--d': `${(index % 3) * 120}ms` }}
                    >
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
                  <div className="cl-reveal cl-up" style={{ '--d': '100ms' }}>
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
                              src={getImageUrl(image.image, PLACEHOLDER, image.updated_at)}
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
                  </div>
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
          <span className="club-eyebrow cl-modal-item" style={{ '--d': '150ms' }}>Coming Soon</span>
          <h3 className="cl-modal-item" style={{ '--d': '220ms' }}>{clubName}</h3>
          <p className="club-modal-sub cl-modal-item" style={{ '--d': '290ms' }}>Membership</p>
          <div className="club-modal-year cl-modal-item" style={{ '--d': '360ms' }}>2027</div>
          <p className="club-modal-text cl-modal-item" style={{ '--d': '430ms' }}>
            Get ready to be part of an exclusive experience!
          </p>

          <div className="club-modal-actions cl-modal-item" style={{ '--d': '500ms' }}>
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
          overflow-x: hidden;
        }
        .club-page h1, .club-page h2, .club-page h3,
        .club-modal h3 {
          font-family: 'Playfair Display', Georgia, serif;
        }

        /* ============ ANIMATION ============ */
        @keyframes club-fade-up {
          from { opacity: 0; transform: translateY(14px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes club-kenburns {
          from { transform: scale(1); }
          to   { transform: scale(1.07); }
        }
        @keyframes club-fab-in {
          from { opacity: 0; transform: translateY(30px) scale(0.9); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes club-ring {
          0%   { transform: scale(1);   opacity: 0.55; }
          100% { transform: scale(1.35); opacity: 0; }
        }
        @keyframes club-pop {
          0%   { opacity: 0; transform: scale(0.4) rotate(-120deg); }
          70%  { opacity: 1; transform: scale(1.12) rotate(10deg); }
          100% { opacity: 1; transform: scale(1) rotate(0); }
        }
        @keyframes club-glow {
          0%, 100% { box-shadow: 0 0 0 rgba(201,161,92,0); }
          50%      { box-shadow: 0 0 22px rgba(201,161,92,0.45); }
        }
        @keyframes club-tier-in {
          from { opacity: 0; transform: translateY(24px); }
          to   { opacity: 1; transform: none; }
        }
        @keyframes club-check-pop {
          0%   { transform: scale(0.3); opacity: 0; }
          70%  { transform: scale(1.2); opacity: 1; }
          100% { transform: scale(1);   opacity: 1; }
        }

        /* Scroll reveal */
        .cl-reveal {
          opacity: 0;
          transition:
            opacity 0.9s ease,
            transform 0.9s cubic-bezier(0.2, 0.7, 0.2, 1);
          transition-delay: var(--d, 0ms);
        }
        .cl-up    { transform: translateY(40px); }
        .cl-left  { transform: translateX(-40px); }
        .cl-right { transform: translateX(40px) scale(0.97); }
        .cl-reveal.is-visible { opacity: 1; transform: none; }

        /* Gold line — মাঝখান/বাম থেকে বড় হবে */
        .club-page .club-line {
          width: 0;
          transition: width 1s cubic-bezier(0.2, 0.7, 0.2, 1) 0.35s;
        }
        .club-page .is-visible .club-line,
        .club-page .club-line.is-visible { width: 60px; }
        .club-page .club-line.cl-reveal { opacity: 1; transform: none; }

        /* Hero image — ধীরে zoom in/out */
        .cl-kenburns {
          animation: club-kenburns 16s ease-in-out infinite alternate;
        }

        /* Modal items */
        .cl-modal-item {
          animation: club-fade-up 0.5s ease both;
          animation-delay: var(--d, 0ms);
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
        .club-btn:hover { transform: translateY(-2px); }
        .club-btn-solid {
          background: ${C.gold};
          color: ${C.bg};
          border: 1px solid ${C.gold};
        }
        .club-btn-solid:hover {
          background: transparent;
          color: ${C.gold};
          box-shadow: 0 8px 20px -8px rgba(201,161,92,0.5);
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
        /* ছবি চ্যাপ্টা/টানা হবে না — বাড়তি উচ্চতায় দুই পাশ থেকে সামান্য কাটবে */
        .club-hero-img img {
          display: block;
          width: 100%;
          height: auto;
          object-fit: cover;
          object-position: center;
        }

        /* Desktop: text লম্বা হলে scroll করার সময় ছবি পাশে থেকে যাবে */
        @media (min-width: 992px) {
          .club-hero-img-col {
            position: sticky;
            top: 100px;
          }
        }

        /* ---------- Membership plans (পাশাপাশি card) ---------- */
        .club-tiers { margin-top: 70px; }

        .club-tiers-label {
          display: flex;
          align-items: center;
          gap: 16px;
          margin-bottom: 26px;
          font-size: 0.72rem;
          letter-spacing: 0.3em;
          text-transform: uppercase;
          color: ${C.gold};
          font-weight: 500;
          white-space: nowrap;
        }
        .club-tiers-label-line {
          flex: 1;
          height: 1px;
          background: linear-gradient(to left, ${C.goldLine}, transparent);
        }
        .club-tiers-label-line:last-child {
          background: linear-gradient(to right, ${C.goldLine}, transparent);
        }

        .club-tier-list {
          list-style: none;
          margin: 0;
          padding: 0;
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
        }

        .club-tier {
          position: relative;
          display: flex;
          flex-direction: column;
          padding: 24px 24px 22px;
          border-radius: 14px;
          background: linear-gradient(160deg, var(--tier-soft) 0%, ${C.panelAlt} 60%);
          border: 1px solid ${C.goldSoft};
          border-top: 3px solid var(--tier);
          overflow: hidden;
          transition: transform 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease;

          /* page খুললেই একটার পর একটা নিচ থেকে উঠে আসবে */
          animation: club-tier-in 0.6s cubic-bezier(0.2, 0.7, 0.2, 1) both;
          animation-delay: calc(500ms + var(--i) * 140ms);
        }
        .club-tier:hover {
          transform: translateY(-6px);
          border-color: var(--tier);
          box-shadow: 0 18px 34px -18px var(--tier);
        }

        .club-tier-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 16px;
        }
        .club-tier-check {
          display: flex;
          font-size: 1.5rem;
          color: var(--tier);
          filter: drop-shadow(0 0 8px var(--tier-soft));
          animation: club-check-pop 0.5s cubic-bezier(0.2, 0.7, 0.2, 1) both;
          animation-delay: calc(750ms + var(--i) * 140ms);
        }
        .club-tier-years {
          padding: 3px 12px;
          border-radius: 999px;
          border: 1px solid var(--tier);
          background: var(--tier-soft);
          color: var(--tier);
          font-size: 0.68rem;
          font-weight: 600;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          white-space: nowrap;
        }

        .club-page .club-tier-name {
          font-family: 'Playfair Display', Georgia, serif;
          font-size: 1.3rem;
          font-weight: 700;
          color: var(--tier);
          margin: 0 0 6px;
          line-height: 1.3;
        }
        .club-tier-club {
          color: ${C.ivory};
          font-size: 0.92rem;
          line-height: 1.5;
          margin-bottom: 16px;
        }
        .club-tier-for {
          margin-top: auto;
          padding-top: 14px;
          border-top: 1px dashed ${C.goldSoft};
          color: #CFC6B6;
          font-size: 0.76rem;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          line-height: 1.6;
        }
        .club-tier-for span {
          display: block;
          color: ${C.mutedDim};
          font-size: 0.66rem;
          letter-spacing: 0.2em;
          margin-bottom: 2px;
        }

        @media (max-width: 991px) {
          .club-tiers { margin-top: 50px; }
          .club-tier-list { grid-template-columns: repeat(2, 1fr); }
        }
        @media (max-width: 576px) {
          .club-tier-list { grid-template-columns: 1fr; gap: 14px; }
          .club-tier { padding: 20px 18px 18px; }
          .club-page .club-tier-name { font-size: 1.15rem; }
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
          transition: background 0.35s ease, color 0.35s ease, transform 0.5s cubic-bezier(0.2, 0.7, 0.2, 1);
        }
        .club-service:hover .club-service-icon {
          background: ${C.gold};
          color: ${C.bg};
          transform: rotate(-12deg) scale(1.08);
        }
        .club-service h5 {
          font-size: 1.02rem;
          font-weight: 600;
          letter-spacing: 0.04em;
          color: ${C.ivory};
          margin-bottom: 8px;
          transition: color 0.3s ease;
        }
        .club-service:hover h5 { color: ${C.gold}; }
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
          transition: border-color 0.3s ease;
        }
        .club-facility:hover { border-color: ${C.goldLine}; }
        .club-facility img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transition: transform 0.8s cubic-bezier(0.2, 0.7, 0.2, 1);
        }
        .club-facility:hover img { transform: scale(1.06); }
        .club-facility-caption {
          position: absolute;
          left: 0; right: 0; bottom: 0;
          padding: 40px 20px 16px;
          background: linear-gradient(to top, rgba(11,10,8,0.9), transparent);
          color: ${C.ivory};
          font-family: 'Playfair Display', Georgia, serif;
          font-size: 1rem;
          letter-spacing: 0.04em;
          transition: padding-bottom 0.4s ease, color 0.3s ease;
        }
        .club-facility:hover .club-facility-caption {
          padding-bottom: 22px;
          color: ${C.gold};
        }
        .club-swiper .swiper-button-next,
        .club-swiper .swiper-button-prev {
          color: ${C.gold};
          transform: scale(0.7);
          transition: transform 0.25s ease;
        }
        .club-swiper .swiper-button-next:hover,
        .club-swiper .swiper-button-prev:hover { transform: scale(0.85); }
        .club-swiper .swiper-pagination-bullet {
          background: ${C.gold};
          opacity: 0.35;
          transition: width 0.3s ease, opacity 0.3s ease;
        }
        .club-swiper .swiper-pagination-bullet-active {
          opacity: 1;
          width: 22px;
          border-radius: 999px;
        }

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
          animation: club-fab-in 0.6s cubic-bezier(0.2, 0.7, 0.2, 1) 0.8s both;
        }
        /* হালকা সোনালি ঢেউ */
        .club-fab::before {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: inherit;
          border: 2px solid ${C.gold};
          animation: club-ring 2.4s ease-out 1.6s infinite;
          pointer-events: none;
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
          transition: all 0.3s ease;
          z-index: 1;
        }
        .club-modal-close:hover {
          color: ${C.gold};
          border-color: ${C.gold};
          transform: rotate(90deg);
        }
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
          animation: club-pop 0.7s cubic-bezier(0.2, 0.7, 0.2, 1) both;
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
        .club-modal-year.cl-modal-item {
          animation:
            club-fade-up 0.5s ease var(--d, 0ms) both,
            club-glow 2.5s ease-in-out 1s infinite;
        }
        .club-modal-text { color: ${C.muted}; margin: 18px 0 26px; }
        .club-modal-actions { display: flex; justify-content: center; flex-wrap: wrap; gap: 10px; }

        /* ---------- Responsive ---------- */
        @media (max-width: 991px) {
          .club-hero { padding: 60px 0; }
          .club-section { padding: 64px 0; }

          /* Mobile এ পাশ থেকে না এসে নিচ থেকে আসবে */
          .cl-left, .cl-right { transform: translateY(30px); }
        }
        @media (max-width: 576px) {
          .club-facility { height: 300px; }
          .club-service { padding: 22px; }
          .club-fab { right: 16px; bottom: 16px; padding: 11px 16px; }
          .club-fab span { display: none; }
          .club-modal-body { padding: 44px 20px 28px; }
          .club-modal h3 { font-size: 1.6rem; }

        }

        /* Mouse নেই এমন device এ hover এ সরবে না */
        @media (hover: none) {
          .club-tier:hover { transform: none; }
        }

        /* Reduce motion setting চালু থাকলে animation বন্ধ */
        @media (prefers-reduced-motion: reduce) {
          .cl-reveal { opacity: 1 !important; transform: none !important; transition: none !important; }
          .club-page .club-line { width: 60px !important; transition: none !important; }
          .cl-kenburns, .cl-modal-item, .club-modal-icon, .club-modal-year,
          .club-fab, .club-fab::before, .club-tier, .club-tier-check { animation: none !important; }
        }
      `}</style>
    </>
  );
};

export default Club;