import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';

const ProjectView = () => {
  const [achievements, setAchievements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  // ✅ Animation-এর জন্য section ref
  const sectionRef = useRef(null);

  // Environment variables
  const BASE_URL = import.meta.env.VITE_BASE_URL;
  const API_URL = import.meta.env.VITE_API_URL || import.meta.env.VITE_BASE_URL;

  // Brand Color
  const brandColor = '#5e2e10';

  // Function to get image URL - FIXED for achievements path
  const getImageUrl = (imagePath) => {
    if (!imagePath) return 'https://via.placeholder.com/600x400?text=No+Image';
    if (imagePath.startsWith('http')) return imagePath;

    // Remove backslashes and clean the path
    let cleanPath = imagePath.replace(/\\/g, '/');
    cleanPath = cleanPath.replace(/^\/+/, '');

    // Get base URL without /api
    const baseUrl = API_URL.replace('/api', '');

    // Return the full URL - images are in storage/achievements folder
    return `${baseUrl}/storage/${cleanPath}`;
  };

  // Fetch achievements from API
  const fetchAchievements = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${BASE_URL}/get-achievement`, {
        headers: {
          'Accept': 'application/json',
        }
      });

      if (response.data.status === true && response.data.data) {
        setAchievements(response.data.data);
        setError(null);
      } else {
        setAchievements([]);
        setError('No achievements found');
      }
    } catch (error) {
      console.error('Error fetching achievements:', error);
      setError('Failed to load achievements. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAchievements();
  }, [BASE_URL]);

  // ✅ Scroll reveal animation — প্রতিটা element screen-এ এলে animate হবে
  useEffect(() => {
    if (loading || !sectionRef.current) return;

    const items = sectionRef.current.querySelectorAll('.pv-reveal');

    // পুরনো browser হলে সরাসরি দেখিয়ে দাও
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
  }, [loading, achievements.length]);

  // Handle image click
  const handleImageClick = (index) => {
    if (achievements[index]) {
      const imageUrl = getImageUrl(achievements[index].image);
      setSelectedImage({
        url: imageUrl,
        title: achievements[index].name || 'Achievement Image',
        index: index
      });
      setCurrentIndex(index);
      setIsModalOpen(true);
      // Prevent body scrolling when modal is open
      document.body.style.overflow = 'hidden';
    }
  };

  // Navigate to previous image
  const goToPrevious = () => {
    if (achievements.length === 0) return;
    const newIndex = currentIndex === 0 ? achievements.length - 1 : currentIndex - 1;
    setCurrentIndex(newIndex);
    const imageUrl = getImageUrl(achievements[newIndex].image);
    setSelectedImage({
      url: imageUrl,
      title: achievements[newIndex].name || 'Achievement Image',
      index: newIndex
    });
  };

  // Navigate to next image
  const goToNext = () => {
    if (achievements.length === 0) return;
    const newIndex = currentIndex === achievements.length - 1 ? 0 : currentIndex + 1;
    setCurrentIndex(newIndex);
    const imageUrl = getImageUrl(achievements[newIndex].image);
    setSelectedImage({
      url: imageUrl,
      title: achievements[newIndex].name || 'Achievement Image',
      index: newIndex
    });
  };

  // Close modal
  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedImage(null);
    document.body.style.overflow = 'unset';
  };

  // Handle keyboard events
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (!isModalOpen) return;

      switch (event.key) {
        case 'Escape':
          closeModal();
          break;
        case 'ArrowLeft':
          goToPrevious();
          break;
        case 'ArrowRight':
          goToNext();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isModalOpen, currentIndex, achievements]);

  // Loading state
  if (loading) {
    return (
      <div className="container my-5 text-center">
        <div className="spinner-border text-primary" role="status" style={{ color: brandColor }}>
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="mt-3" style={{ color: brandColor }}>Loading achievements...</p>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="container my-5 text-center">
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
        <button
          onClick={() => window.location.reload()}
          className="btn btn-primary mt-3"
          style={{ backgroundColor: brandColor, borderColor: brandColor }}
        >
          Try Again
        </button>
      </div>
    );
  }

  // No data state
  if (achievements.length === 0) {
    return (
      <div className="container my-5 text-center">
        <div className="alert alert-info" role="alert" style={{ borderColor: brandColor, color: brandColor }}>
          No achievements found.
        </div>
      </div>
    );
  }

  // Ensure we have at least 6 images
  const getImageAtIndex = (index) => {
    if (achievements[index]) {
      return getImageUrl(achievements[index].image);
    }
    // If not enough images, use the first image or placeholder
    const fallbackIndex = index % achievements.length;
    return achievements[fallbackIndex] ? getImageUrl(achievements[fallbackIndex].image) : 'https://via.placeholder.com/600x400?text=No+Image';
  };

  const getTitleAtIndex = (index) => {
    if (achievements[index]) {
      return achievements[index].name;
    }
    const fallbackIndex = index % achievements.length;
    return achievements[fallbackIndex] ? achievements[fallbackIndex].name : 'Achievement';
  };

  // Reusable image (একই design, কম duplicate code)
  const renderImage = (index) => (
    <img
      src={getImageAtIndex(index)}
      alt={getTitleAtIndex(index)}
      className="w-100 h-100 rounded custom-fit-img"
      onClick={() => handleImageClick(index)}
      style={{ cursor: 'pointer' }}
      onError={(e) => {
        console.error('Image failed to load:', e.target.src);
        e.target.src = 'https://via.placeholder.com/600x400?text=Image+Not+Found';
      }}
    />
  );

  return (
    <div className="container my-5 project-view-container" ref={sectionRef}>
      <h2
        className='display-4 mb-2 text-center pv-reveal pv-fade-down'
        style={{ color: brandColor, fontFamily: 'serif' }}
      >
        Our Achievement
      </h2>
      <p
        className='text-center pv-reveal pv-fade-down'
        style={{ color: brandColor, opacity: 0.8, '--d': '120ms' }}
      >
        Some of our Customers
      </p>

      {/* Decorative Line (animated) */}
      <div
        className="pv-reveal pv-divider"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '15px',
          marginBottom: '30px',
          '--d': '200ms',
        }}
      >
        <span className="pv-line" style={{
          height: '2px',
          background: `linear-gradient(90deg, transparent, ${brandColor})`,
        }}></span>
        <span className="pv-star" style={{
          color: brandColor,
          fontSize: '18px',
        }}>✦</span>
        <span className="pv-line" style={{
          height: '2px',
          background: `linear-gradient(90deg, ${brandColor}, transparent)`,
        }}></span>
      </div>

      {/* 1st Div/Row: Left 50% Big, Right 50% Two Small */}
      <div className="row g-2 custom-project-row">

        {/* Left Side: Big Image */}
        <div className="col-md-6 big-img-col pv-reveal pv-from-left" style={{ '--d': '0ms' }}>
          {renderImage(0)}
        </div>

        {/* Right Side: 2 Images Stacked */}
        <div className="col-md-6 stacked-img-col d-flex flex-column justify-content-between gap-2">
          <div className="small-img-wrapper flex-grow-1 pv-reveal pv-from-right" style={{ '--d': '150ms' }}>
            {renderImage(1)}
          </div>
          <div className="small-img-wrapper flex-grow-1 pv-reveal pv-from-right" style={{ '--d': '300ms' }}>
            {renderImage(2)}
          </div>
        </div>

      </div>

      {/* 2nd Div/Row */}
      <div className="row g-2 mt-2 custom-project-row">

        {/* Left Side: 2 Images Stacked */}
        <div className="col-md-6 stacked-img-col d-flex flex-column justify-content-between gap-2">
          <div className="small-img-wrapper flex-grow-1 pv-reveal pv-from-left" style={{ '--d': '0ms' }}>
            {renderImage(3)}
          </div>
          <div className="small-img-wrapper flex-grow-1 pv-reveal pv-from-left" style={{ '--d': '150ms' }}>
            {renderImage(4)}
          </div>
        </div>

        {/* Right Side: Big Image */}
        <div className="col-md-6 big-img-col pv-reveal pv-from-right" style={{ '--d': '300ms' }}>
          {renderImage(5)}
        </div>

      </div>

      {/* Modal for Full View */}
      {isModalOpen && selectedImage && (
        <div
          className="image-modal-overlay"
          onClick={closeModal}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.92)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px',
            animation: 'fadeIn 0.3s ease'
          }}
        >
          {/* Close Button */}
          <button
            onClick={closeModal}
            style={{
              position: 'fixed',
              top: '20px',
              right: '30px',
              backgroundColor: brandColor,
              border: `2px solid ${brandColor}`,
              borderRadius: '50%',
              color: '#fff',
              width: '50px',
              height: '50px',
              fontSize: '28px',
              cursor: 'pointer',
              zIndex: 10000,
              transition: 'all 0.3s ease',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0',
              lineHeight: '1',
              boxShadow: '0 4px 15px rgba(94, 46, 16, 0.4)'
            }}
            onMouseEnter={(e) => {
              e.target.style.backgroundColor = '#7a3d16';
              e.target.style.transform = 'scale(1.1) rotate(90deg)';
              e.target.style.boxShadow = '0 6px 25px rgba(94, 46, 16, 0.6)';
            }}
            onMouseLeave={(e) => {
              e.target.style.backgroundColor = brandColor;
              e.target.style.transform = 'scale(1) rotate(0deg)';
              e.target.style.boxShadow = '0 4px 15px rgba(94, 46, 16, 0.4)';
            }}
          >
            ✕
          </button>

          {/* Navigation Arrow - Left */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              goToPrevious();
            }}
            style={{
              position: 'fixed',
              left: '20px',
              top: '50%',
              transform: 'translateY(-50%)',
              backgroundColor: brandColor,
              border: `2px solid ${brandColor}`,
              borderRadius: '50%',
              color: '#fff',
              width: '60px',
              height: '60px',
              fontSize: '30px',
              cursor: 'pointer',
              zIndex: 10000,
              transition: 'all 0.3s ease',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0',
              lineHeight: '1',
              boxShadow: '0 4px 15px rgba(94, 46, 16, 0.4)'
            }}
            onMouseEnter={(e) => {
              e.target.style.backgroundColor = '#7a3d16';
              e.target.style.transform = 'translateY(-50%) scale(1.1)';
              e.target.style.boxShadow = '0 6px 25px rgba(94, 46, 16, 0.6)';
            }}
            onMouseLeave={(e) => {
              e.target.style.backgroundColor = brandColor;
              e.target.style.transform = 'translateY(-50%) scale(1)';
              e.target.style.boxShadow = '0 4px 15px rgba(94, 46, 16, 0.4)';
            }}
          >
            ‹
          </button>

          {/* Navigation Arrow - Right */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              goToNext();
            }}
            style={{
              position: 'fixed',
              right: '20px',
              top: '50%',
              transform: 'translateY(-50%)',
              backgroundColor: brandColor,
              border: `2px solid ${brandColor}`,
              borderRadius: '50%',
              color: '#fff',
              width: '60px',
              height: '60px',
              fontSize: '30px',
              cursor: 'pointer',
              zIndex: 10000,
              transition: 'all 0.3s ease',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0',
              lineHeight: '1',
              boxShadow: '0 4px 15px rgba(94, 46, 16, 0.4)'
            }}
            onMouseEnter={(e) => {
              e.target.style.backgroundColor = '#7a3d16';
              e.target.style.transform = 'translateY(-50%) scale(1.1)';
              e.target.style.boxShadow = '0 6px 25px rgba(94, 46, 16, 0.6)';
            }}
            onMouseLeave={(e) => {
              e.target.style.backgroundColor = brandColor;
              e.target.style.transform = 'translateY(-50%) scale(1)';
              e.target.style.boxShadow = '0 4px 15px rgba(94, 46, 16, 0.4)';
            }}
          >
            ›
          </button>

          {/* Image Counter */}
          <div
            style={{
              position: 'fixed',
              bottom: '30px',
              left: '50%',
              transform: 'translateX(-50%)',
              color: '#fff',
              backgroundColor: 'rgba(0, 0, 0, 0.6)',
              padding: '8px 20px',
              borderRadius: '20px',
              fontSize: '14px',
              zIndex: 10000,
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}
          >
            {currentIndex + 1} / {achievements.length}
          </div>

          {/* Modal Content */}
          <div
            className="image-modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '90vw',
              maxHeight: '90vh',
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center'
            }}
          >
            {/* key দেওয়ায় প্রতিবার next/prev-এ animation আবার চলবে */}
            <img
              key={`img-${currentIndex}`}
              src={selectedImage.url}
              alt={selectedImage.title}
              style={{
                maxWidth: '100%',
                maxHeight: '80vh',
                objectFit: 'contain',
                borderRadius: '8px',
                boxShadow: '0 10px 40px rgba(0,0,0,0.5)'
              }}
              onError={(e) => {
                e.target.src = 'https://via.placeholder.com/800x600?text=Image+Not+Found';
              }}
            />

            {/* Image Title */}
            {selectedImage.title && (
              <div
                key={`title-${currentIndex}`}
                className="pv-modal-title"
                style={{
                  color: '#fff',
                  padding: '15px 0 0 0',
                  fontSize: '18px',
                  textAlign: 'center',
                  maxWidth: '80%',
                  marginTop: '10px',
                  textShadow: '0 2px 10px rgba(0,0,0,0.5)'
                }}
              >
                {selectedImage.title}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CSS Styles */}
      <style>
        {`
          @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }

          @keyframes scaleIn {
            from { transform: scale(0.85); opacity: 0; }
            to { transform: scale(1); opacity: 1; }
          }

          @keyframes pvFadeUp {
            from { transform: translateY(15px); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
          }

          @keyframes pvSpin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }

          @keyframes pvPulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.55; }
          }

          .image-modal-content img {
            animation: scaleIn 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
          }

          .pv-modal-title {
            animation: pvFadeUp 0.5s ease 0.1s both;
          }

          /* ============ SCROLL REVEAL ============ */
          .pv-reveal {
            opacity: 0;
            transition:
              opacity 0.9s ease,
              transform 0.9s cubic-bezier(0.2, 0.7, 0.2, 1);
            transition-delay: var(--d, 0ms);
            will-change: opacity, transform;
          }
          .pv-fade-down  { transform: translateY(-25px); }
          .pv-from-left  { transform: translateX(-50px) scale(0.96); }
          .pv-from-right { transform: translateX(50px) scale(0.96); }

          .pv-reveal.is-visible {
            opacity: 1;
            transform: none;
          }

          /* Decorative line — মাঝখান থেকে বড় হবে */
          .pv-line {
            display: block;
            width: 0;
            transition: width 1s cubic-bezier(0.2, 0.7, 0.2, 1) 0.4s;
          }
          .pv-divider.is-visible .pv-line { width: 60px; }

          .pv-star {
            display: inline-block;
            animation: pvSpin 8s linear infinite, pvPulse 2.5s ease-in-out infinite;
          }

          /* ============ IMAGES ============ */
          .custom-fit-img {
            object-fit: cover !important;
            width: 100%;
            height: 100%;
            transition: transform 0.8s cubic-bezier(0.2, 0.7, 0.2, 1), filter 0.5s ease;
            border: none;
            box-shadow: none !important;
            background-color: #f5f5f5;
          }

          .big-img-col, .small-img-wrapper {
            overflow: hidden;
            position: relative;
            border-radius: 8px;
            box-shadow: none !important;
            background-color: #f5f5f5;
          }

          .big-img-col:hover .custom-fit-img,
          .small-img-wrapper:hover .custom-fit-img {
            transform: scale(1.08);
            filter: brightness(0.85);
          }

          /* FIXED ROW HEIGHT */
          .custom-project-row {
            height: auto !important;
            aspect-ratio: 2 / 1;
          }

          .big-img-col { height: 100%; }
          .stacked-img-col { height: 100%; }
          .small-img-wrapper {
            height: 50%;
            width: 100%;
          }

          /* Hover label — নিচ থেকে উঠে আসবে */
          .big-img-col::after,
          .small-img-wrapper::after {
            content: '🔍 Click to view full size';
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -20%);
            background: rgba(94, 46, 16, 0.85);
            color: white;
            padding: 8px 16px;
            border-radius: 20px;
            font-size: 12px;
            opacity: 0;
            transition: opacity 0.4s ease, transform 0.4s cubic-bezier(0.2, 0.7, 0.2, 1);
            pointer-events: none;
            white-space: nowrap;
            z-index: 3;
          }

          .big-img-col:hover::after,
          .small-img-wrapper:hover::after {
            opacity: 1;
            transform: translate(-50%, -50%);
          }

          /* Modal responsive styles */
          @media (max-width: 768px) {
            .image-modal-overlay {
              padding: 10px !important;
            }

            .image-modal-overlay button {
              width: 40px !important;
              height: 40px !important;
              font-size: 20px !important;
            }

            .image-modal-overlay button[style*="left: 20px"] {
              left: 10px !important;
              width: 45px !important;
              height: 45px !important;
              font-size: 24px !important;
            }

            .image-modal-overlay button[style*="right: 20px"] {
              right: 10px !important;
              width: 45px !important;
              height: 45px !important;
              font-size: 24px !important;
            }

            .image-modal-overlay button[style*="top: 20px"] {
              top: 10px !important;
              right: 15px !important;
              width: 40px !important;
              height: 40px !important;
              font-size: 20px !important;
            }

            .custom-project-row {
              aspect-ratio: auto !important;
              height: auto !important;
            }

            .big-img-col,
            .small-img-wrapper {
              height: 280px !important;
              margin-bottom: 8px;
            }

            .stacked-img-col {
              height: auto !important;
              gap: 8px !important;
            }

            /* Mobile-এ পাশ থেকে না এসে নিচ থেকে আসবে */
            .pv-from-left,
            .pv-from-right {
              transform: translateY(40px) scale(0.97);
            }

            .pb-md-2, .pt-md-2 {
              padding: 0 !important;
            }

            img {
              border-radius: 8px !important;
            }

            .big-img-col::after,
            .small-img-wrapper::after {
              font-size: 10px;
              padding: 6px 12px;
            }

            div[style*="bottom: 30px"] {
              bottom: 15px !important;
              font-size: 12px !important;
              padding: 6px 15px !important;
            }
          }

          @media (max-width: 480px) {
            .big-img-col,
            .small-img-wrapper {
              height: 220px !important;
            }

            h3 {
              font-size: 22px;
            }

            .image-modal-overlay button[style*="left: 20px"],
            .image-modal-overlay button[style*="right: 20px"] {
              width: 35px !important;
              height: 35px !important;
              font-size: 18px !important;
            }

            .image-modal-overlay button[style*="top: 20px"] {
              width: 35px !important;
              height: 35px !important;
              font-size: 18px !important;
            }

            div[style*="bottom: 30px"] {
              font-size: 11px !important;
              padding: 4px 12px !important;
            }
          }

          @media (min-width: 769px) and (max-width: 1024px) {
            .custom-project-row {
              aspect-ratio: auto !important;
              height: 450px;
            }
          }

          /* Reduce motion setting চালু থাকলে animation বন্ধ */
          @media (prefers-reduced-motion: reduce) {
            .pv-reveal { opacity: 1 !important; transform: none !important; transition: none !important; }
            .pv-line { width: 60px !important; transition: none !important; }
            .pv-star { animation: none !important; }
          }
        `}
      </style>
    </div>
  );
};

export default ProjectView;