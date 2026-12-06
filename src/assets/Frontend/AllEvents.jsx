import Header from "./Common/Header";
import Footer from "./Common/Footer";
import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { useLocation } from 'react-router-dom';
import backgroundImage from '../Background/21188763-450a-4fa6-bd55-00e25dd6c660.jfif'

const brandColor = '#5e2e10';
const brandHover = '#3d1f0a';
const brandSoft = '#f6eee9';
const eventsPerPage = 6;
const DESCRIPTION_LIMIT = 110;   // এর চেয়ে লম্বা হলে "See more"
const KEY_POINT_LIMIT = 4;       // card এ কয়টা key point দেখাবে
const GALLERY_PREVIEW = 4;       // card এ কয়টা gallery thumbnail দেখাবে

const API_BASE = import.meta.env.VITE_BASE_URL;
const API_URL = (import.meta.env.VITE_API_URL || API_BASE || '').replace(/\/api\/?$/, '');

const EVENT_PLACEHOLDER =
  'data:image/svg+xml;charset=UTF-8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300">
      <rect width="100%" height="100%" fill="${brandSoft}"/>
      <text x="50%" y="50%" fill="${brandColor}" font-family="sans-serif" font-size="20"
        text-anchor="middle" dominant-baseline="middle">Event</text>
    </svg>`
  );

// ---------- Filter list ----------
const FILTERS = [
  { key: 'all', label: 'All Events', icon: 'bi-grid-3x3-gap-fill' },
  { key: 'running', label: 'Running', icon: 'bi-broadcast' },
  { key: 'upcoming', label: 'Upcoming', icon: 'bi-calendar-event-fill' },
  { key: 'past', label: 'Past Events', icon: 'bi-calendar-check-fill' },
];

const STATUS_LABEL = {
  running: { text: 'Running now', icon: 'bi-broadcast' },
  upcoming: { text: 'Upcoming', icon: 'bi-calendar-event' },
  past: { text: 'Completed', icon: 'bi-check2-circle' },
};

const isSameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

/** 'running' | 'upcoming' | 'past' | null */
const getEventStatus = (event, now = new Date()) => {
  const start = new Date(event.event_datetime);
  if (Number.isNaN(start.getTime())) return null;

  const end = event.end_datetime ? new Date(event.end_datetime) : null;
  const hasValidEnd = end && !Number.isNaN(end.getTime());

  if (hasValidEnd) {
    if (now < start) return 'upcoming';
    if (now <= end) return 'running';
    return 'past';
  }

  if (isSameDay(start, now)) return 'running';
  return start > now ? 'upcoming' : 'past';
};

const fmtDate = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const fmtTime = (d) => d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

/** API তে time (range) না থাকলে নিজে বানাই */
const getTimeText = (event) => {
  const start = new Date(event.event_datetime);
  if (Number.isNaN(start.getTime())) return event.time || '';
  const end = event.end_datetime ? new Date(event.end_datetime) : null;

  if (!end || Number.isNaN(end.getTime()) || end.getTime() === start.getTime()) {
    return { date: fmtDate(start), time: fmtTime(start) };
  }
  if (isSameDay(start, end)) {
    return { date: fmtDate(start), time: `${fmtTime(start)} – ${fmtTime(end)}` };
  }
  return { date: `${fmtDate(start)} – ${fmtDate(end)}`, time: `${fmtTime(start)} – ${fmtTime(end)}` };
};

/* ================= Gallery Lightbox ================= */
const GalleryLightbox = ({ data, onClose }) => {
  const { images, title } = data;
  const [index, setIndex] = useState(data.index || 0);
  const touchX = useRef(null);

  const prev = useCallback(() => setIndex((i) => (i - 1 + images.length) % images.length), [images.length]);
  const next = useCallback(() => setIndex((i) => (i + 1) % images.length), [images.length]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = oldOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose, prev, next]);

  return (
    <div
      className="ev-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={`${title} gallery`}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 50) (dx > 0 ? prev() : next());
        touchX.current = null;
      }}
    >
      <div className="ev-lb-top">
        <div className="ev-lb-title">
          <i className="bi bi-images me-2"></i>{title}
          <span className="ev-lb-counter">{index + 1} / {images.length}</span>
        </div>
        <button type="button" className="ev-lb-close" onClick={onClose} aria-label="Close">
          <i className="bi bi-x-lg"></i>
        </button>
      </div>

      <div className="ev-lb-stage" onClick={(e) => e.target === e.currentTarget && onClose()}>
        {images.length > 1 && (
          <button type="button" className="ev-lb-nav prev" onClick={prev} aria-label="Previous image">
            <i className="bi bi-chevron-left"></i>
          </button>
        )}
        <img key={images[index]} src={images[index]} alt={`${title} ${index + 1}`} className="ev-lb-img" />
        {images.length > 1 && (
          <button type="button" className="ev-lb-nav next" onClick={next} aria-label="Next image">
            <i className="bi bi-chevron-right"></i>
          </button>
        )}
      </div>

      {images.length > 1 && (
        <div className="ev-lb-thumbs">
          {images.map((src, i) => (
            <button
              type="button"
              key={src + i}
              className={`ev-lb-thumb ${i === index ? 'active' : ''}`}
              onClick={() => setIndex(i)}
              aria-label={`Show image ${i + 1}`}
            >
              <img src={src} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

/* ================= Page ================= */
const AllEvents = () => {
  const location = useLocation();
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [expanded, setExpanded] = useState({});       // description খোলা
  const [showAllPoints, setShowAllPoints] = useState({}); // সব key point খোলা
  const [lightbox, setLightbox] = useState(null);     // { images, index, title }

  const theme = {
    isDarkMode,
    bg: isDarkMode ? '#1a1a2e' : '#f8f9fa',
    card: isDarkMode ? '#16213e' : '#ffffff',
    text: isDarkMode ? '#e9ecef' : '#2c3e50',
    muted: isDarkMode ? '#a8b0bb' : '#6c757d',
    border: isDarkMode ? '#2d3436' : '#ece6e1',
    soft: isDarkMode ? '#1f2a4a' : brandSoft,
    heroBg: isDarkMode
      ? `linear-gradient(rgba(26, 26, 46, 0.85), rgba(22, 33, 62, 0.85)), url("${backgroundImage}")`
      : `linear-gradient(rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.5)), url("${backgroundImage}")`,
    primaryColor: brandColor,
    primaryHover: brandHover,
  };

  const getImageUrl = (imagePath) => {
    if (!imagePath) return null;
    if (imagePath.startsWith('http')) return imagePath;
    const cleanPath = imagePath.replace(/^\/storage\/storage\//, '/storage/');
    if (cleanPath.startsWith('/storage/')) return `${API_URL}${cleanPath}`;
    return `${API_URL}/storage/${cleanPath.replace(/^\/+/, '')}`;
  };

  const getGallery = (event) =>
    (Array.isArray(event.gallery) ? event.gallery : [])
      .map((g) => getImageUrl(typeof g === 'string' ? g : g?.url))
      .filter(Boolean);

  const fetchEvents = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`${API_BASE}/events/all`);
      if (response.data.success && response.data.data) {
        setEvents(response.data.data);
      } else {
        setEvents([]);
        setError('No events found');
      }
    } catch (err) {
      console.error('Error fetching events:', err);
      setError('Failed to load events. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchEvents(); }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location.pathname]);

  useEffect(() => { setCurrentPage(1); }, [searchTerm, selectedCategory]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  }, [currentPage]);

  const toggleExpanded = (id) => setExpanded((p) => ({ ...p, [id]: !p[id] }));
  const togglePoints = (id) => setShowAllPoints((p) => ({ ...p, [id]: !p[id] }));
  const closeLightbox = useCallback(() => setLightbox(null), []);

  const now = new Date();
  const eventsWithStatus = events.map((event) => ({ ...event, _status: getEventStatus(event, now) }));

  const q = searchTerm.trim().toLowerCase();
  const searchedEvents = eventsWithStatus.filter((event) =>
    !q ||
    event.title?.toLowerCase().includes(q) ||
    event.eventType?.toLowerCase().includes(q) ||
    event.venue?.toLowerCase().includes(q) ||
    event.mainTitle?.toLowerCase().includes(q) ||
    event.subtitle?.toLowerCase().includes(q)
  );

  const counts = {
    all: searchedEvents.length,
    running: searchedEvents.filter((e) => e._status === 'running').length,
    upcoming: searchedEvents.filter((e) => e._status === 'upcoming').length,
    past: searchedEvents.filter((e) => e._status === 'past').length,
  };

  const filteredEvents = searchedEvents.filter(
    (event) => selectedCategory === 'all' || event._status === selectedCategory
  );

  const indexOfLastEvent = currentPage * eventsPerPage;
  const indexOfFirstEvent = indexOfLastEvent - eventsPerPage;
  const currentEvents = filteredEvents.slice(indexOfFirstEvent, indexOfLastEvent);
  const totalPages = Math.ceil(filteredEvents.length / eventsPerPage);

  const emptyMessage = {
    running: 'No events are running right now',
    upcoming: 'No upcoming events',
    past: 'No past events',
    all: 'No events found',
  }[selectedCategory];

  const cssVars = {
    '--ev-bg': theme.bg,
    '--ev-card': theme.card,
    '--ev-text': theme.text,
    '--ev-muted': theme.muted,
    '--ev-border': theme.border,
    '--ev-soft': theme.soft,
  };

  const styles = {
    pageContainer: { backgroundColor: theme.bg, minHeight: '100vh', transition: 'all 0.3s ease', ...cssVars },
    heroSection: {
      background: theme.heroBg,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      padding: '80px 0',
      color: 'white',
      position: 'relative',
      overflow: 'hidden',
      transition: 'all 0.3s ease',
    },
    heroContent: { position: 'relative', zIndex: 2 },
    heroTitle: { textShadow: '2px 4px 10px rgba(0,0,0,0.5)' },
    heroSubtitle: { opacity: 0.95, textShadow: '1px 2px 5px rgba(0,0,0,0.5)' },
    spinner: { width: '3rem', height: '3rem' },
    loadingText: { color: theme.text, fontSize: '1.1rem' },
    errorAlert: { borderRadius: '12px', padding: '20px' },
    searchBox: { position: 'relative' },
    searchIcon: {
      position: 'absolute', left: '15px', top: '50%', transform: 'translateY(-50%)',
      zIndex: 10, color: brandColor,
    },
    searchInput: {
      paddingLeft: '40px', borderRadius: '12px', border: `2px solid ${theme.border}`,
      height: '50px', fontSize: '15px', backgroundColor: theme.card, color: theme.text,
    },
    paginationWrapper: { display: 'flex', justifyContent: 'center' },
    noEvents: { padding: '60px 20px' },
    noEventsIcon: { fontSize: '64px', color: '#dee2e6' },
    resultsCount: { fontSize: '14px', color: theme.text },
  };

  if (loading) {
    return (
      <div style={{ backgroundColor: theme.bg, minHeight: '100vh' }}>
        <Header theme={theme} isDarkMode={isDarkMode} toggleDarkMode={() => setIsDarkMode(!isDarkMode)} />
        <div className="container py-5">
          <div className="text-center py-5">
            <div className="spinner-border" style={{ ...styles.spinner, color: brandColor }} role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="mt-3" style={styles.loadingText}>Loading amazing events...</p>
          </div>
        </div>
        <Footer theme={theme} />
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ backgroundColor: theme.bg, minHeight: '100vh' }}>
        <Header theme={theme} isDarkMode={isDarkMode} toggleDarkMode={() => setIsDarkMode(!isDarkMode)} />
        <div className="container py-5">
          <div className="alert alert-danger text-center" style={styles.errorAlert}>
            <i className="bi bi-exclamation-triangle-fill me-2"></i>
            {error}
            <div className="mt-3">
              <button
                className="btn text-white"
                onClick={fetchEvents}
                style={{ backgroundColor: brandColor, borderColor: brandColor, borderRadius: '25px' }}
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
        <Footer theme={theme} />
      </div>
    );
  }

  return (
    <div style={styles.pageContainer}>
      <Header theme={theme} isDarkMode={isDarkMode} toggleDarkMode={() => setIsDarkMode(!isDarkMode)} />

      {/* Hero Section */}
      <div className="hero-section" style={styles.heroSection}>
        <div className="container">
          <div className="text-center" style={styles.heroContent}>
            <h1 className="display-3 fw-bold mb-3" style={styles.heroTitle}>Explore Our Events</h1>
            <p className="lead mb-4" style={styles.heroSubtitle}>
              Discover unforgettable experiences and create lasting memories
            </p>
          </div>
        </div>
      </div>

      <div className="container py-5">
        {/* Search and Filter */}
        <div className="row mb-5 align-items-center">
          <div className="col-lg-5 mb-3">
            <div className="search-box" style={styles.searchBox}>
              <i className="bi bi-search" style={styles.searchIcon}></i>
              <input
                type="text"
                className="form-control"
                placeholder="Search by title, venue or event type..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={styles.searchInput}
              />
            </div>
          </div>
          <div className="col-lg-7 mb-3">
            <div className="filter-buttons" role="tablist" aria-label="Filter events">
              {FILTERS.map((f) => {
                const active = selectedCategory === f.key;
                return (
                  <button
                    key={f.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`ev-filter-btn ${active ? 'active' : ''}`}
                    onClick={() => setSelectedCategory(f.key)}
                  >
                    {f.key === 'running' ? (
                      <span className="live-dot" aria-hidden="true"></span>
                    ) : (
                      <i className={`bi ${f.icon} filter-icon`}></i>
                    )}
                    <span className="filter-text">{f.label}</span>
                    <span className="filter-count">{counts[f.key]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Events Grid */}
        {filteredEvents.length === 0 ? (
          <div className="text-center py-5" style={styles.noEvents}>
            <i className={`bi ${selectedCategory === 'running' ? 'bi-broadcast' : 'bi-calendar-x'}`} style={styles.noEventsIcon}></i>
            <h3 className="mt-3" style={{ color: theme.text }}>{emptyMessage}</h3>
            <p className="text-muted">Try adjusting your search or filter criteria</p>
            {(searchTerm || selectedCategory !== 'all') && (
              <button
                className="btn mt-2 text-white"
                onClick={() => { setSearchTerm(''); setSelectedCategory('all'); }}
                style={{ backgroundColor: brandColor, borderColor: brandColor, borderRadius: '25px', padding: '8px 22px' }}
              >
                Show all events
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="row g-4 justify-content-center">
              {currentEvents.map((event) => {
                const eventDate = new Date(event.event_datetime);
                const validDate = !Number.isNaN(eventDate.getTime());
                const isRunning = event._status === 'running';
                const status = STATUS_LABEL[event._status];

                const description = event.description || '';
                const isLong = description.length > DESCRIPTION_LIMIT;
                const isOpen = !!expanded[event.id];

                const keyPoints = (event.keyPoints || event.features || []).map(String).filter(Boolean);
                const pointsOpen = !!showAllPoints[event.id];
                const visiblePoints = pointsOpen ? keyPoints : keyPoints.slice(0, KEY_POINT_LIMIT);

                const gallery = getGallery(event);
                const extraPhotos = gallery.length - GALLERY_PREVIEW;
                const openGallery = (index = 0) =>
                  gallery.length && setLightbox({ images: gallery, index, title: event.title });

                const timeInfo = getTimeText(event);

                return (
                  <div key={event.id} className="col-xl-4 col-md-6 col-12 d-flex">
                    <article className="ev-card">
                      {/* ---------- Image ---------- */}
                      <div className="ev-media">
                        <img
                          src={getImageUrl(event.mainImg) || getImageUrl(event.thumbImg) || EVENT_PLACEHOLDER}
                          alt={event.title}
                          className="ev-media-img"
                          loading="lazy"
                          onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = EVENT_PLACEHOLDER; }}
                        />
                        <div className="ev-media-shade"></div>

                        <div className="ev-date-badge">
                          <span className="ev-date-day">
                            {event.dateBox?.day || (validDate ? eventDate.getDate() : '--')}
                          </span>
                          <span className="ev-date-month">
                            {event.dateBox?.month || (validDate ? eventDate.toLocaleString('default', { month: 'short' }) : '')}
                          </span>
                        </div>

                        {isRunning && (
                          <span className="live-badge"><span className="live-dot"></span> LIVE</span>
                        )}

                        {event.eventType && (
                          <span className="ev-type-badge">
                            <i className="bi bi-tag-fill me-1"></i>{event.eventType}
                          </span>
                        )}

                        {gallery.length > 0 && (
                          <button type="button" className="ev-photo-count" onClick={() => openGallery(0)}>
                            <i className="bi bi-images me-1"></i>{gallery.length}
                          </button>
                        )}
                      </div>

                      {/* ---------- Body ---------- */}
                      <div className="ev-body">
                        <h5 className="ev-title">{event.title}</h5>
                        {event.mainTitle && <p className="ev-subtitle">{event.mainTitle}</p>}

                        {/* Info list */}
                        <ul className="ev-info">
                          {event.venue && (
                            <li>
                              <span className="ev-info-icon"><i className="bi bi-geo-alt-fill"></i></span>
                              <div>
                                <span className="ev-info-label">Venue</span>
                                <span className="ev-info-value">{event.venue}</span>
                              </div>
                            </li>
                          )}
                          {(timeInfo || event.time) && (
                            <li>
                              <span className="ev-info-icon"><i className="bi bi-clock-fill"></i></span>
                              <div>
                                <span className="ev-info-label">Time</span>
                                {typeof timeInfo === 'object' ? (
                                  <>
                                    <span className="ev-info-value">{timeInfo.date}</span>
                                    <span className="ev-info-sub">{timeInfo.time}</span>
                                  </>
                                ) : (
                                  <span className="ev-info-value">{timeInfo || event.time}</span>
                                )}
                              </div>
                            </li>
                          )}
                          {event.visitors && (
                            <li>
                              <span className="ev-info-icon"><i className="bi bi-people-fill"></i></span>
                              <div>
                                <span className="ev-info-label">Visitors</span>
                                <span className="ev-info-value">{event.visitors}</span>
                              </div>
                            </li>
                          )}
                        </ul>

                        {/* Description */}
                        {description && (
                          <>
                            <p className={`ev-desc ${isLong && !isOpen ? 'is-clamped' : ''}`}>{description}</p>
                            {isLong && (
                              <button type="button" className="ev-link-btn" onClick={() => toggleExpanded(event.id)} aria-expanded={isOpen}>
                                {isOpen ? 'See less' : 'See more'}
                              </button>
                            )}
                          </>
                        )}

                        {/* Key points */}
                        {keyPoints.length > 0 && (
                          <div className="ev-section">
                            <div className="ev-section-title"><i className="bi bi-stars me-1"></i>Key Points</div>
                            <ul className="ev-points">
                              {visiblePoints.map((point, idx) => (
                                <li key={idx}><i className="bi bi-check-circle-fill"></i><span>{point}</span></li>
                              ))}
                            </ul>
                            {keyPoints.length > KEY_POINT_LIMIT && (
                              <button type="button" className="ev-link-btn" onClick={() => togglePoints(event.id)}>
                                {pointsOpen ? 'Show less' : `+${keyPoints.length - KEY_POINT_LIMIT} more`}
                              </button>
                            )}
                          </div>
                        )}

                        {/* Gallery */}
                        {gallery.length > 0 && (
                          <div className="ev-section">
                            <div className="ev-section-title"><i className="bi bi-images me-1"></i>Gallery</div>
                            <div className="ev-gallery">
                              {gallery.slice(0, GALLERY_PREVIEW).map((src, i) => {
                                const isLast = i === GALLERY_PREVIEW - 1 && extraPhotos > 0;
                                return (
                                  <button
                                    type="button"
                                    key={src + i}
                                    className="ev-gallery-thumb"
                                    onClick={() => openGallery(i)}
                                    aria-label={`Open photo ${i + 1}`}
                                  >
                                    <img src={src} alt="" loading="lazy" />
                                    {isLast && <span className="ev-gallery-more">+{extraPhotos}</span>}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Footer */}
                        <div className="ev-footer">
                          {status ? (
                            <span className={`status-pill status-${event._status}`}>
                              <i className={`bi ${status.icon} me-1`}></i>{status.text}
                            </span>
                          ) : <span />}
                          {gallery.length > 0 && (
                            <button type="button" className="ev-gallery-btn" onClick={() => openGallery(0)}>
                              View Gallery <i className="bi bi-arrow-right ms-1"></i>
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="pagination-wrapper mt-5" style={styles.paginationWrapper}>
                <nav>
                  <ul className="pagination justify-content-center flex-wrap">
                    <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                      <button
                        className="page-link"
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        style={{ color: brandColor }}
                      >
                        <i className="bi bi-chevron-left"></i> Previous
                      </button>
                    </li>
                    {[...Array(totalPages)].map((_, index) => (
                      <li key={index} className={`page-item ${currentPage === index + 1 ? 'active' : ''}`}>
                        <button
                          className="page-link"
                          onClick={() => setCurrentPage(index + 1)}
                          style={currentPage === index + 1
                            ? { backgroundColor: brandColor, borderColor: brandColor, color: 'white' }
                            : { color: brandColor }}
                        >
                          {index + 1}
                        </button>
                      </li>
                    ))}
                    <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                      <button
                        className="page-link"
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                        style={{ color: brandColor }}
                      >
                        Next <i className="bi bi-chevron-right"></i>
                      </button>
                    </li>
                  </ul>
                </nav>
              </div>
            )}

            <div className="text-center mt-4" style={styles.resultsCount}>
              <p>
                Showing {indexOfFirstEvent + 1} to {Math.min(indexOfLastEvent, filteredEvents.length)} of {filteredEvents.length} events
              </p>
            </div>
          </>
        )}
      </div>

      <Footer theme={theme} />

      {lightbox && <GalleryLightbox data={lightbox} onClose={closeLightbox} />}

      <style>{`
        /* ================= Event card ================= */
        .ev-card {
          width: 100%;
          display: flex;
          flex-direction: column;
          background: var(--ev-card);
          border: 1px solid var(--ev-border);
          border-radius: 18px;
          overflow: hidden;
          box-shadow: 0 6px 22px rgba(61, 31, 10, 0.07);
          transition: transform .3s ease, box-shadow .3s ease;
        }
        .ev-card:hover {
          transform: translateY(-6px);
          box-shadow: 0 18px 40px rgba(61, 31, 10, 0.16);
        }

        /* ---- media ---- */
        .ev-media { position: relative; height: 210px; overflow: hidden; }
        .ev-media-img { width: 100%; height: 100%; object-fit: cover; transition: transform .6s ease; display: block; }
        .ev-card:hover .ev-media-img { transform: scale(1.06); }
        .ev-media-shade {
          position: absolute; inset: 0;
          background: linear-gradient(180deg, rgba(0,0,0,0.05) 40%, rgba(0,0,0,0.65) 100%);
          pointer-events: none;
        }
        .ev-date-badge {
          position: absolute; top: 12px; left: 12px; z-index: 2;
          background: #fff; color: ${brandColor};
          border-radius: 12px; padding: 6px 10px; min-width: 50px;
          text-align: center; box-shadow: 0 4px 12px rgba(0,0,0,0.18);
        }
        .ev-date-day { display: block; font-size: 20px; font-weight: 800; line-height: 1; }
        .ev-date-month { display: block; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .8px; margin-top: 2px; }
        .ev-type-badge {
          position: absolute; left: 12px; bottom: 12px; z-index: 2;
          background: ${brandColor}; color: #fff;
          font-size: 11px; font-weight: 600; letter-spacing: .3px;
          padding: 5px 12px; border-radius: 999px;
          max-width: calc(100% - 90px); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
          box-shadow: 0 4px 12px rgba(0,0,0,0.25);
        }
        .ev-photo-count {
          position: absolute; right: 12px; bottom: 12px; z-index: 2;
          border: none; background: rgba(255,255,255,0.92); color: ${brandHover};
          font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 999px; cursor: pointer;
        }

        /* ---- body ---- */
        .ev-body { padding: 18px 18px 16px; display: flex; flex-direction: column; flex: 1; }
        .ev-title { font-size: 18px; font-weight: 700; color: var(--ev-text); margin: 0 0 4px; line-height: 1.35; }
        .ev-subtitle { font-size: 13px; color: ${brandColor}; margin: 0 0 4px; font-weight: 500; }

        .ev-info {
          list-style: none; padding: 12px; margin: 12px 0;
          background: var(--ev-soft); border-radius: 14px;
          display: grid; gap: 10px;
        }
        .ev-info li { display: flex; align-items: flex-start; gap: 10px; min-width: 0; }
        .ev-info-icon {
          flex-shrink: 0; width: 32px; height: 32px; border-radius: 10px;
          background: ${brandColor}; color: #fff;
          display: inline-flex; align-items: center; justify-content: center; font-size: 14px;
        }
        .ev-info li > div { display: flex; flex-direction: column; min-width: 0; }
        .ev-info-label { font-size: 10px; text-transform: uppercase; letter-spacing: .8px; font-weight: 700; color: var(--ev-muted); }
        .ev-info-value { font-size: 13.5px; font-weight: 600; color: var(--ev-text); line-height: 1.35; overflow-wrap: anywhere; }
        .ev-info-sub { font-size: 12px; color: var(--ev-muted); }

        .ev-desc { font-size: 13px; color: var(--ev-muted); line-height: 1.6; margin: 0 0 2px; white-space: pre-line; }
        .ev-desc.is-clamped { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
        .ev-link-btn {
          align-self: flex-start; background: none; border: none; padding: 0; margin: 2px 0 4px;
          font-size: 12px; font-weight: 700; color: ${brandColor}; cursor: pointer;
        }
        .ev-link-btn:hover { color: ${brandHover}; text-decoration: underline; }

        .ev-section { margin-top: 12px; display: flex; flex-direction: column; }
        .ev-section-title {
          font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .8px;
          color: ${brandColor}; margin-bottom: 8px;
        }
        .ev-points { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 6px 10px; }
        .ev-points li { display: flex; align-items: flex-start; gap: 6px; font-size: 12.5px; color: var(--ev-text); line-height: 1.4; min-width: 0; }
        .ev-points li i { color: ${brandColor}; font-size: 12px; margin-top: 2px; flex-shrink: 0; }
        .ev-points li span { overflow-wrap: anywhere; }

        .ev-gallery { display: grid; grid-template-columns: repeat(${GALLERY_PREVIEW}, 1fr); gap: 6px; }
        .ev-gallery-thumb {
          position: relative; padding: 0; border: none; border-radius: 10px; overflow: hidden;
          aspect-ratio: 1 / 1; cursor: pointer; background: var(--ev-soft);
        }
        .ev-gallery-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .35s ease; }
        .ev-gallery-thumb:hover img { transform: scale(1.1); }
        .ev-gallery-more {
          position: absolute; inset: 0; background: rgba(61, 31, 10, 0.72); color: #fff;
          display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 15px;
        }

        .ev-footer {
          display: flex; justify-content: space-between; align-items: center; gap: 8px;
          margin-top: auto; padding-top: 14px; border-top: 1px solid var(--ev-border);
        }
        .ev-body > .ev-footer { margin-top: auto; }
        .ev-body > *:nth-last-child(2) { margin-bottom: 14px; }
        .ev-gallery-btn {
          background: none; border: 1.5px solid ${brandColor}; color: ${brandColor};
          font-size: 12px; font-weight: 700; padding: 5px 12px; border-radius: 999px; cursor: pointer;
          transition: all .25s ease; white-space: nowrap;
        }
        .ev-gallery-btn:hover { background: ${brandColor}; color: #fff; }

        /* ---- status pill ---- */
        .status-pill {
          display: inline-flex; align-items: center; font-size: 11px; font-weight: 600;
          padding: 4px 10px; border-radius: 999px; white-space: nowrap;
        }
        .status-running  { background: #fdecec; color: #c0262b; }
        .status-upcoming { background: ${brandColor}15; color: ${brandColor}; }
        .status-past     { background: #eef0f2; color: #6c757d; }

        /* ================= Lightbox ================= */
        .ev-lightbox {
          position: fixed; inset: 0; z-index: 3000;
          background: rgba(20, 10, 4, 0.94);
          display: flex; flex-direction: column;
          animation: evFade .2s ease;
        }
        @keyframes evFade { from { opacity: 0; } to { opacity: 1; } }
        .ev-lb-top { display: flex; justify-content: space-between; align-items: center; padding: 14px 18px; color: #fff; gap: 12px; }
        .ev-lb-title { font-weight: 600; font-size: 15px; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .ev-lb-counter { margin-left: 10px; font-size: 12px; opacity: .7; font-weight: 500; }
        .ev-lb-close {
          flex-shrink: 0; width: 40px; height: 40px; border-radius: 50%; border: none;
          background: rgba(255,255,255,0.12); color: #fff; font-size: 18px; cursor: pointer;
        }
        .ev-lb-close:hover { background: rgba(255,255,255,0.25); }
        .ev-lb-stage { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; position: relative; padding: 0 64px; }
        .ev-lb-img { max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 8px; animation: evFade .25s ease; }
        .ev-lb-nav {
          position: absolute; top: 50%; transform: translateY(-50%);
          width: 46px; height: 46px; border-radius: 50%; border: none;
          background: rgba(255,255,255,0.14); color: #fff; font-size: 20px; cursor: pointer;
        }
        .ev-lb-nav:hover { background: ${brandColor}; }
        .ev-lb-nav.prev { left: 12px; }
        .ev-lb-nav.next { right: 12px; }
        .ev-lb-thumbs { display: flex; gap: 8px; padding: 14px 18px; overflow-x: auto; justify-content: safe center; }
        .ev-lb-thumb {
          flex-shrink: 0; width: 64px; height: 64px; padding: 0; border-radius: 8px; overflow: hidden;
          border: 2px solid transparent; opacity: .55; cursor: pointer; background: none;
        }
        .ev-lb-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .ev-lb-thumb.active { border-color: #fff; opacity: 1; }

        /* ================= Filter buttons ================= */
        .filter-buttons { display: flex; flex-wrap: wrap; gap: 10px; justify-content: flex-end; }
        .ev-filter-btn {
          display: inline-flex; align-items: center; gap: 8px; padding: 8px 16px; border-radius: 25px;
          border: 1.5px solid ${brandColor}; background: transparent; color: ${brandColor};
          font-size: 14px; font-weight: 600; cursor: pointer; transition: all 0.25s ease;
        }
        .ev-filter-btn:hover { background: ${brandColor}; color: #fff; transform: translateY(-2px); }
        .ev-filter-btn.active { background: ${brandColor}; color: #fff; box-shadow: 0 6px 16px ${brandColor}40; }
        .filter-count {
          min-width: 22px; height: 22px; padding: 0 7px; border-radius: 999px;
          background: ${brandColor}15; color: inherit; font-size: 11px; font-weight: 700;
          display: inline-flex; align-items: center; justify-content: center;
        }
        .ev-filter-btn:hover .filter-count,
        .ev-filter-btn.active .filter-count { background: rgba(255,255,255,0.22); }

        /* ================= Live indicator ================= */
        .live-dot { position: relative; width: 8px; height: 8px; border-radius: 50%; background: #e5383b; flex-shrink: 0; }
        .live-dot::after {
          content: ''; position: absolute; inset: 0; border-radius: 50%; background: #e5383b;
          animation: livePulse 1.4s ease-out infinite;
        }
        @keyframes livePulse { 0% { transform: scale(1); opacity: 0.7; } 100% { transform: scale(2.6); opacity: 0; } }
        .live-badge {
          position: absolute; top: 12px; right: 12px; z-index: 2;
          display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px;
          background: rgba(0,0,0,0.75); color: #fff; font-size: 11px; font-weight: 700; letter-spacing: 0.6px;
          backdrop-filter: blur(4px);
        }
        @media (prefers-reduced-motion: reduce) {
          .live-dot::after { animation: none; }
          .ev-card, .ev-media-img, .ev-gallery-thumb img { transition: none; }
        }

        /* ================= Pagination ================= */
        .page-link { transition: all 0.3s ease; cursor: pointer; }
        .page-item:not(.disabled) .page-link:hover { transform: translateY(-2px); background-color: ${brandColor}; color: white !important; }
        .page-item.active .page-link { background-color: ${brandColor} !important; border-color: ${brandColor} !important; }

        /* ================= Responsive ================= */
        @media (max-width: 991px) {
          .hero-section { padding: 50px 0; }
          .hero-section h1 { font-size: 32px; }
          .filter-buttons { justify-content: center; }
        }
        @media (max-width: 767px) {
          .filter-icon { display: none !important; }
          .ev-filter-btn { font-size: 13px; padding: 6px 12px; gap: 6px; }
          .hero-section { padding: 40px 0; }
          .hero-section h1 { font-size: 28px; }
          .hero-section p { font-size: 16px; }
          .ev-lb-stage { padding: 0 8px; }
          .ev-lb-nav { width: 38px; height: 38px; font-size: 16px; background: rgba(0,0,0,0.45); }
          .ev-lb-thumb { width: 52px; height: 52px; }
        }
        @media (max-width: 480px) {
          .filter-buttons { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
          .ev-filter-btn { justify-content: center; font-size: 12px; padding: 7px 10px; }
          .ev-media { height: 190px; }
          .ev-points { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
};

export default AllEvents;