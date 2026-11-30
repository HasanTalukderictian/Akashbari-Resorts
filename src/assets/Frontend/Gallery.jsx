import React, { useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";
import "../css/Gallery.css";
import { FaChevronLeft, FaChevronRight, FaTimes } from "react-icons/fa";
import Header from "./Common/Header";
import Footer from "./Common/Footer";

const Gallery = () => {
    const brandColor = "#5e2e10";
    const [currentIndex, setCurrentIndex] = useState(null);
    const [direction, setDirection] = useState(0); // 1 = next, -1 = prev, 0 = প্রথমবার খোলা
    const [images, setImages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loaded, setLoaded] = useState({}); // কোন ছবি load হয়েছে

    const pageRef = useRef(null);
    const touchStartX = useRef(null);

    const BASE_URL = import.meta.env.VITE_BASE_URL;

    // পেজ লোড হলে টপে স্ক্রল
    useEffect(() => {
        window.scrollTo({ top: 0, behavior: "instant" });
    }, []);

    // Fetch Gallery Data
    useEffect(() => {
        const fetchGallery = async () => {
            try {
                const response = await axios.get(`${BASE_URL}/gallery`);
                setImages(response.data);
            } catch (error) {
                console.error("Error fetching gallery:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchGallery();
    }, []);

    // ✅ Scroll reveal — element screen এ এলে animate হবে
    useEffect(() => {
        if (!pageRef.current) return;

        const items = pageRef.current.querySelectorAll(".gl-reveal:not(.is-visible)");

        if (!("IntersectionObserver" in window)) {
            items.forEach((el) => el.classList.add("is-visible"));
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("is-visible");
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
        );

        items.forEach((el) => observer.observe(el));
        return () => observer.disconnect();
    }, [loading, images.length]);

    const openImage = (index) => {
        setDirection(0);
        setCurrentIndex(index);
    };

    const nextImage = useCallback((e) => {
        e?.stopPropagation();
        setDirection(1);
        setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
    }, [images.length]);

    const prevImage = useCallback((e) => {
        e?.stopPropagation();
        setDirection(-1);
        setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
    }, [images.length]);

    // Keyboard navigation + body scroll lock
    useEffect(() => {
        if (currentIndex === null) return;
        const onKey = (e) => {
            if (e.key === "ArrowRight") nextImage();
            if (e.key === "ArrowLeft") prevImage();
            if (e.key === "Escape") setCurrentIndex(null);
        };
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", onKey);
        return () => {
            document.body.style.overflow = "";
            window.removeEventListener("keydown", onKey);
        };
    }, [currentIndex, nextImage, prevImage]);

    // ✅ Mobile swipe
    const onTouchStart = (e) => {
        touchStartX.current = e.touches[0].clientX;
    };
    const onTouchEnd = (e) => {
        if (touchStartX.current === null) return;
        const diff = e.changedTouches[0].clientX - touchStartX.current;
        if (Math.abs(diff) > 50) {
            diff < 0 ? nextImage() : prevImage();
        }
        touchStartX.current = null;
    };

    const slideClass =
        direction === 1 ? "lb-from-right" : direction === -1 ? "lb-from-left" : "lb-zoom-in";

    return (
        <>
            <Header />

            <div className="gallery-wrapper py-5" ref={pageRef}>
                <div className="container">
                    <h2
                        className="text-center mb-3 section-title gl-reveal gl-up gl-title"
                        style={{ color: brandColor }}
                    >
                        Our Resort Gallery
                    </h2>
                    <p
                        className="text-center mb-5 gl-reveal gl-up"
                        style={{ color: "#555", "--d": "150ms" }}
                    >
                        Discover peaceful surroundings, breathtaking views, and relaxing spaces
                        <br />
                        designed to give you the perfect escape from everyday life.
                    </p>

                    {loading ? (
                        <div className="text-center py-5">
                            <div className="spinner-border" role="status" style={{ color: brandColor }}>
                                <span className="visually-hidden">Loading...</span>
                            </div>
                            <p className="mt-3">Loading Gallery...</p>
                        </div>
                    ) : (
                        <div className="bento-grid">
                            {images.map((item, index) => (
                                <div
                                    className={`bento-item gl-reveal gl-pop ${loaded[index] ? "is-loaded" : ""}`}
                                    key={item.id || index}
                                    onClick={() => openImage(index)}
                                    style={{ "--d": `${(index % 5) * 90}ms` }}
                                >
                                    <img
                                        src={item.image_url}
                                        alt={item.title}
                                        loading="lazy"
                                        onLoad={() => setLoaded((prev) => ({ ...prev, [index]: true }))}
                                    />
                                    <div className="bento-caption">
                                        <span>{item.title}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Lightbox */}
            {currentIndex !== null && images[currentIndex] && (
                <div
                    className="lightbox"
                    onClick={() => setCurrentIndex(null)}
                    onTouchStart={onTouchStart}
                    onTouchEnd={onTouchEnd}
                >
                    <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
                        {/* key দেওয়ায় প্রতিবার ছবি বদলালে animation আবার চলবে */}
                        <img
                            key={`img-${currentIndex}`}
                            className={slideClass}
                            src={images[currentIndex].image_url}
                            alt={images[currentIndex].title}
                        />
                        <p className="lightbox-title lb-text" key={`title-${currentIndex}`}>
                            {images[currentIndex].title}
                            <span className="lightbox-count">
                                {currentIndex + 1} / {images.length}
                            </span>
                        </p>
                    </div>

                    <button className="lightbox-arrow left" onClick={prevImage} aria-label="Previous">
                        <FaChevronLeft />
                    </button>
                    <button className="lightbox-arrow right" onClick={nextImage} aria-label="Next">
                        <FaChevronRight />
                    </button>
                    <button
                        className="lightbox-close"
                        onClick={() => setCurrentIndex(null)}
                        aria-label="Close"
                    >
                        <FaTimes />
                    </button>
                </div>
            )}

            <Footer />

            <style>{`
                /* ============ KEYFRAMES ============ */
                @keyframes lbZoomIn {
                    from { opacity: 0; transform: scale(0.85); }
                    to   { opacity: 1; transform: scale(1); }
                }
                @keyframes lbFromRight {
                    from { opacity: 0; transform: translateX(60px); }
                    to   { opacity: 1; transform: translateX(0); }
                }
                @keyframes lbFromLeft {
                    from { opacity: 0; transform: translateX(-60px); }
                    to   { opacity: 1; transform: translateX(0); }
                }
                @keyframes lbTextUp {
                    from { opacity: 0; transform: translateY(12px); }
                    to   { opacity: 1; transform: translateY(0); }
                }

                /* ============ SCROLL REVEAL ============ */
                .gl-reveal {
                    opacity: 0;
                    transition:
                        opacity 0.8s ease,
                        transform 0.8s cubic-bezier(0.2, 0.7, 0.2, 1);
                    transition-delay: var(--d, 0ms);
                }
                .gl-up  { transform: translateY(35px); }
                .gl-pop { transform: translateY(30px) scale(0.94); }
                .gl-reveal.is-visible { opacity: 1; transform: none; }

                /* Title এর নিচের line — মাঝখান থেকে বড় হবে */
                .gl-title::after {
                    width: 0 !important;
                    transition: width 1s cubic-bezier(0.2, 0.7, 0.2, 1) 0.4s;
                }
                .gl-title.is-visible::after { width: 80px !important; }

                /* ============ BENTO ITEMS ============ */
                .bento-item {
                    background: #e9e6e1;
                }
                /* ছবি load হলে fade হয়ে আসবে */
                .bento-item img {
                    opacity: 0;
                    transition: opacity 0.6s ease, transform 0.6s ease !important;
                }
                .bento-item.is-loaded img { opacity: 1; }

                /* Caption — hover এ একটু উপরে উঠবে + নিচে ছোট line */
                .bento-caption span {
                    display: inline-block;
                    position: relative;
                    padding-bottom: 4px;
                    transition: transform 0.4s cubic-bezier(0.2, 0.7, 0.2, 1);
                }
                .bento-caption span::after {
                    content: '';
                    position: absolute;
                    left: 0;
                    bottom: 0;
                    width: 0;
                    height: 2px;
                    background: #c9a15c;
                    transition: width 0.4s ease 0.05s;
                }
                .bento-item:hover .bento-caption span { transform: translateY(-4px); }
                .bento-item:hover .bento-caption span::after { width: 28px; }

                /* ============ LIGHTBOX ============ */
                .lightbox-content img.lb-zoom-in {
                    animation: lbZoomIn 0.4s cubic-bezier(0.2, 0.8, 0.2, 1) both;
                }
                .lightbox-content img.lb-from-right {
                    animation: lbFromRight 0.4s cubic-bezier(0.2, 0.8, 0.2, 1) both;
                }
                .lightbox-content img.lb-from-left {
                    animation: lbFromLeft 0.4s cubic-bezier(0.2, 0.8, 0.2, 1) both;
                }
                .lb-text {
                    animation: lbTextUp 0.45s ease 0.1s both;
                }
                .lightbox-close {
                    transition: transform 0.3s ease, color 0.3s ease !important;
                }

                /* Reduce motion setting চালু থাকলে animation বন্ধ */
                @media (prefers-reduced-motion: reduce) {
                    .gl-reveal {
                        opacity: 1 !important;
                        transform: none !important;
                        transition: none !important;
                    }
                    .gl-title::after { width: 80px !important; transition: none !important; }
                    .bento-item img { opacity: 1 !important; }
                    .lightbox-content img,
                    .lb-text { animation: none !important; }
                }
            `}</style>
        </>
    );
};

export default Gallery;