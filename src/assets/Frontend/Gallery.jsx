import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import "../css/Gallery.css";
import { FaChevronLeft, FaChevronRight, FaTimes } from "react-icons/fa";
import Header from "./Common/Header";
import Footer from "./Common/Footer";

const Gallery = () => {
    const brandColor = "#5e2e10";
    const [currentIndex, setCurrentIndex] = useState(null);
    const [images, setImages] = useState([]);
    const [loading, setLoading] = useState(true);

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

    const nextImage = useCallback((e) => {
        e?.stopPropagation();
        setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
    }, [images.length]);

    const prevImage = useCallback((e) => {
        e?.stopPropagation();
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

    return (
        <>
            <Header />

            <div className="gallery-wrapper py-5">
                <div className="container">
                    <h2 className="text-center mb-3 section-title" style={{ color: brandColor }}>
                        Our Resort Gallery
                    </h2>
                    <p className="text-center mb-5" style={{ color: "#555" }}>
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
                                    className="bento-item"
                                    key={item.id || index}
                                    onClick={() => setCurrentIndex(index)}
                                >
                                    <img src={item.image_url} alt={item.title} loading="lazy" />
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
                <div className="lightbox" onClick={() => setCurrentIndex(null)}>
                    <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
                        <img
                            src={images[currentIndex].image_url}
                            alt={images[currentIndex].title}
                        />
                        <p className="lightbox-title">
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
        </>
    );
};

export default Gallery;