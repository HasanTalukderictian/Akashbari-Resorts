import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';

import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Pagination, Autoplay } from 'swiper/modules';

import { FaQuoteLeft, FaStar, FaPlay } from 'react-icons/fa';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';

// Swiper styles
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';

const IMG_SIZE = 120; // ✅ ছবির size
const BRAND = '#5e2e10';
const ACCENT = '#6b9e3e';

// Prev/Next button (testimonial আর video দুই slider এই একই button ব্যবহার করে)
const NavButton = ({ className, side, children }) => (
  <button
    className={`${className} nav-round-btn position-absolute top-50 ${side === 'left' ? 'start-0' : 'end-0'} translate-middle-y rounded-circle border-0 d-flex align-items-center justify-content-center shadow-sm`}
    style={{
      width: '40px',
      height: '40px',
      backgroundColor: BRAND,
      color: '#fff',
      zIndex: 10,
      transition: 'all 0.3s ease'
    }}
  >
    {children}
  </button>
);

const Testominal = () => {

  const [testimonials, setTestimonials] = useState([]);
  const [videoReviews, setVideoReviews] = useState([]);
  const [playingId, setPlayingId] = useState(null);

  const videoRefs = useRef({});
  const videoSwiperRef = useRef(null);

  const BASE_URL = import.meta.env.VITE_BASE_URL;

  // Text থেকে শুরু/শেষের " ' “ ” ‘ ’ সরিয়ে দেয়
  const cleanText = (text) => {
    if (!text) return '';
    return String(text)
      .trim()
      .replace(/^["'“”‘’]+/, '')
      .replace(/["'“”‘’]+$/, '')
      .trim();
  };

  // Truncate text function
  const truncateText = (text, maxLength = 215) => {
    const clean = cleanText(text);
    if (clean.length <= maxLength) return clean;
    return clean.substring(0, maxLength).trim() + '...';
  };

  // Fetch Testimonials
  const fetchTestimonials = async () => {
    try {
      const res = await axios.get(`${BASE_URL}/get-testimonials`);
      setTestimonials(res.data.data || []);
    } catch (error) {
      console.error('Fetch Error:', error);
      setTestimonials([]);
    }
  };

  // Fetch Video Reviews (শুধু active গুলো আসে)
  const fetchVideoReviews = async () => {
    try {
      const res = await axios.get(`${BASE_URL}/public/video-reviews`);
      setVideoReviews(res.data.data || []);
    } catch (error) {
      console.error('Video Review Fetch Error:', error);
      setVideoReviews([]);
    }
  };

  useEffect(() => {
    fetchTestimonials();
    fetchVideoReviews();
  }, []);

  // ================= VIDEO CONTROL =================
  // একটা চালালে বাকিগুলো থামবে
  const playVideo = (id) => {
    Object.entries(videoRefs.current).forEach(([key, el]) => {
      if (el && Number(key) !== id && !el.paused) el.pause();
    });
    videoRefs.current[id]?.play();
  };

  const handlePlay = (id) => setPlayingId(id);
  const handleStop = (id) => setPlayingId((cur) => (cur === id ? null : cur));

  // Video চললে slider এর autoplay বন্ধ, থামলে আবার চালু
  useEffect(() => {
    const swiper = videoSwiperRef.current;
    if (!swiper?.autoplay) return;
    if (playingId) swiper.autoplay.stop();
    else swiper.autoplay.start();
  }, [playingId]);

  return (
    <section className="py-5" style={{ backgroundColor: '#FAF9F6' }}>
      <div className="container">

        {/* --- Section Header --- */}
        <div className="text-center mb-5 mt-4">
          <p
            className="fst-italic mb-1"
            style={{ color: BRAND, fontSize: '1.1rem', fontFamily: 'serif' }}
          >
            What said about us
          </p>
          <h2
            className="fw-bold display-5"
            style={{ color: BRAND, fontFamily: 'serif' }}
          >
            Testimonials and Clients
          </h2>
        </div>

        {/* --- Swiper Section --- */}
        <div className="position-relative px-lg-5">

          <NavButton className="swiper-prev-btn" side="left"><FiChevronLeft size={24} /></NavButton>
          <NavButton className="swiper-next-btn" side="right"><FiChevronRight size={24} /></NavButton>

          <Swiper
            modules={[Navigation, Pagination, Autoplay]}
            spaceBetween={30}
            slidesPerView={1}
            loop={testimonials.length > 1}
            autoplay={{
              delay: 4000,
              disableOnInteraction: false,
              pauseOnMouseEnter: true // ✅ card এর উপর mouse রাখলে থামবে
            }}
            navigation={{
              prevEl: '.swiper-prev-btn',
              nextEl: '.swiper-next-btn',
            }}
            pagination={{
              clickable: true,
              bulletClass: 'swiper-custom-bullet',
              bulletActiveClass: 'swiper-custom-bullet-active',
            }}
            breakpoints={{
              768: { slidesPerView: 2 },
              1024: { slidesPerView: 3 },
            }}
            className="testimonial-swiper pb-5"
          >

            {Array.isArray(testimonials) &&
              testimonials.map((testimonial, index) => (

                <SwiperSlide
                  key={testimonial.id}
                  className="py-5"
                  style={{ paddingTop: `${IMG_SIZE / 2 + 16}px` }}
                >

                  {/* --- Slide Content Card --- */}
                  <div
                    className="card border-0 shadow-sm mx-auto position-relative px-4 pb-4 lift-card"
                    style={{
                      maxWidth: '360px',
                      minHeight: '420px',
                      paddingTop: `${IMG_SIZE / 2 + 20}px`,
                      borderRadius: '15px',
                      display: 'flex',
                      flexDirection: 'column'
                    }}
                  >

                    {/* User Image */}
                    <div
                      className="position-absolute top-0 start-50 translate-middle border border-5 border-white rounded-circle shadow-sm overflow-hidden"
                      style={{ width: `${IMG_SIZE}px`, height: `${IMG_SIZE}px` }}
                    >
                      <img
                        src={testimonial.image_url || 'https://via.placeholder.com/120'}
                        alt={testimonial.name}
                        className="w-100 h-100 object-fit-cover"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = 'https://via.placeholder.com/120';
                        }}
                      />
                    </div>

                    <div className="card-body text-center d-flex flex-column align-items-center flex-grow-1 pt-0">

                      {/* Name */}
                      <h5
                        className="fw-bold mb-0"
                        style={{ color: BRAND, fontFamily: 'serif', fontSize: '1rem', lineHeight: 1.3 }}
                      >
                        {testimonial.name}
                      </h5>

                      {/* Designation — থাকলে নামের নিচে */}
                      {testimonial.designation && (
                        <span className="tm-designation" title={testimonial.designation}>
                          {testimonial.designation}
                        </span>
                      )}

                      {/* Stars */}
                      <div className="mb-2 ">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <FaStar
                            key={idx}
                            className="me-1"
                            style={{
                              color: idx < testimonial.stars ? BRAND : '#DCDCDC',
                              fontSize: '0.7rem'
                            }}
                          />
                        ))}
                      </div>

                      {/* Review Text — " ছাড়া */}
                      <p
                        className="fst-italic text-muted mb-2"
                        style={{
                          fontSize: '0.90rem',
                          lineHeight: '1',
                          fontFamily: 'serif',
                          flex: '1 0 auto',
                          overflow: 'hidden',
                          display: '-webkit-box',
                          WebkitLineClamp: '4',
                          WebkitBoxOrient: 'vertical'
                        }}
                      >
                        {truncateText(testimonial.text, 300)}
                      </p>

                      {/* Footer Line */}
                      <div className="w-100 position-relative border-top pt-3 mt-auto" style={{ borderColor: '#eee' }}>
                        <span
                          className="position-absolute start-0 top-0 translate-middle-y text-muted small"
                          style={{ fontFamily: 'serif' }}
                        >
                          {String(index + 1).padStart(2, '0')}.
                        </span>

                        <span
                          className="position-absolute start-50 top-0 translate-middle bg-white px-2 fw-bold text-uppercase"
                          style={{ color: BRAND, fontSize: '0.65rem', letterSpacing: '1px' }}
                        >
                          {testimonial.source || 'GOOGLE'}
                        </span>

                        <span
                          className="position-absolute end-0 top-0 translate-middle-y"
                          style={{ opacity: 0.3, color: BRAND }}
                        >
                          <FaQuoteLeft size={12} style={{ transform: 'scaleX(-1) rotate(180deg)' }} />
                        </span>
                      </div>

                    </div>
                  </div>
                </SwiperSlide>
              ))}
          </Swiper>
        </div>

        {/* ================= VIDEO REVIEWS ================= */}
        {videoReviews.length > 0 && (
          <>
            <div className="text-center mb-4 mt-2">
              <p
                className="fst-italic mb-1"
                style={{ color: BRAND, fontSize: '1.1rem', fontFamily: 'serif' }}
              >
                Watch their stories
              </p>
              <h2
                className="fw-bold display-6"
                style={{ color: BRAND, fontFamily: 'serif' }}
              >
                Video Reviews
              </h2>
            </div>

            <div className="position-relative px-lg-5">

              {videoReviews.length > 1 && (
                <>
                  <NavButton className="video-prev-btn" side="left"><FiChevronLeft size={24} /></NavButton>
                  <NavButton className="video-next-btn" side="right"><FiChevronRight size={24} /></NavButton>
                </>
              )}

              <Swiper
                modules={[Navigation, Pagination, Autoplay]}
                onSwiper={(swiper) => { videoSwiperRef.current = swiper; }}
                spaceBetween={30}
                slidesPerView={1}
                rewind={videoReviews.length > 1} // loop না — loop দিলে video duplicate হয়
                autoplay={{
                  delay: 5000,
                  disableOnInteraction: false,
                  pauseOnMouseEnter: true
                }}
                navigation={{
                  prevEl: '.video-prev-btn',
                  nextEl: '.video-next-btn',
                }}
                pagination={{
                  clickable: true,
                  bulletClass: 'swiper-custom-bullet',
                  bulletActiveClass: 'swiper-custom-bullet-active',
                }}
                breakpoints={{
                  768: { slidesPerView: 2 },
                  1024: { slidesPerView: 3 },
                }}
                className="testimonial-swiper video-swiper pb-5"
              >
                {videoReviews.map((v) => (
                  <SwiperSlide key={v.id} className="py-3">
                    <div
                      className="card border-0 shadow-sm mx-auto overflow-hidden lift-card"
                      style={{ maxWidth: '360px', borderRadius: '15px' }}
                    >
                      {/* Video */}
                      <div className="position-relative video-box">
                        <video
                          ref={(el) => { videoRefs.current[v.id] = el; }}
                          src={`${v.video_url}#t=0.1`} // প্রথম frame thumbnail হিসেবে দেখাবে
                          preload="metadata"
                          playsInline
                          controls={playingId === v.id}
                          onPlay={() => handlePlay(v.id)}
                          onPause={() => handleStop(v.id)}
                          onEnded={() => handleStop(v.id)}
                          className="w-100 h-100"
                          style={{ objectFit: 'contain', backgroundColor: '#000' }}
                        />

                        {/* Play overlay */}
                        {playingId !== v.id && (
                          <button
                            type="button"
                            className="video-overlay border-0"
                            onClick={() => playVideo(v.id)}
                            aria-label={`Play ${v.title || 'video review'}`}
                          >
                            <span className="play-circle">
                              <FaPlay size={22} style={{ marginLeft: 4 }} />
                            </span>
                          </button>
                        )}
                      </div>

                      {/* Info */}
                      <div className="card-body text-center py-3">
                        <h5
                          className="fw-bold mb-1"
                          style={{ color: BRAND, fontFamily: 'serif', fontSize: '1rem' }}
                        >
                          {v.customer_name || v.title || 'Happy Client'}
                        </h5>
                        {v.customer_name && v.title && (
                          <p className="fst-italic text-muted mb-1 text-truncate" style={{ fontSize: '0.85rem', fontFamily: 'serif' }}>
                            {v.title}
                          </p>
                        )}
                        {v.country && (
                          <span className="tm-designation">{v.country}</span>
                        )}
                      </div>
                    </div>
                  </SwiperSlide>
                ))}
              </Swiper>
            </div>
          </>
        )}

      </div>

      <style>{`

        .testimonial-swiper .swiper-custom-bullet {
          width: 10px;
          height: 10px;
          display: inline-block;
          border-radius: 50%;
          border: 1px solid #DCDCDC;
          background: transparent;
          margin: 0 5px;
          cursor: pointer;
          transition: 0.3s;
        }

        .testimonial-swiper .swiper-custom-bullet-active {
          background-color: ${ACCENT};
          border-color: ${ACCENT};
          transform: scale(1.2);
          box-shadow: 0 0 15px rgba(156, 6, 6, 0.3);
        }

        .nav-round-btn:hover {
          background-color: ${ACCENT} !important;
          transform: translateY(-50%) scale(1.1) !important;
          box-shadow: 0 4px 15px rgba(156, 6, 6, 0.3) !important;
        }

        .object-fit-cover {
          object-fit: cover;
        }

        /* Designation — নামের নিচে */
        .tm-designation {
          display: block;
          max-width: 100%;
          margin-top: 3px;
          color: #8a6a55;
          font-size: 0.78rem;
          font-weight: 500;
          letter-spacing: 0.3px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        /* Card hover effect */
        .card {
          transition: transform 0.3s ease, box-shadow 0.3s ease;
          height: 100%;
        }

        .lift-card:hover {
          transform: translateY(-8px);
          box-shadow: 0 12px 40px rgba(94, 46, 16, 0.35) !important;
        }

        /* ===== Video card ===== */
        .video-box {
          height: 420px;
          background: #000;
        }

        .video-overlay {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(180deg, rgba(0,0,0,0.05) 40%, rgba(94,46,16,0.55) 100%);
          cursor: pointer;
          padding: 0;
        }

        .play-circle {
          width: 68px;
          height: 68px;
          border-radius: 50%;
          background: ${BRAND};
          color: #fff;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 0 0 8px rgba(255,255,255,0.35);
          transition: transform 0.3s ease, background-color 0.3s ease;
        }

        .video-overlay:hover .play-circle {
          transform: scale(1.1);
          background: ${ACCENT};
        }

        /* Responsive adjustments */
        @media (max-width: 768px) {
          .nav-round-btn {
            display: none !important;
          }
          .video-box {
            height: 380px;
          }
        }

      `}</style>

    </section>
  );
};

export default Testominal;