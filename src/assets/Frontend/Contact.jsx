import React, { useState, useEffect, useRef } from 'react'
import Header from './Common/Header'
import Footer from './Common/Footer'
import '../css/blog.css';
import '../css/Contact.css'
import 'bootstrap-icons/font/bootstrap-icons.css';

import contactImg from '../image/section/Blog/Head Office.png'

import axios from 'axios';
import Offices from './Offices';

const Contact = () => {
    const brandColor = '#5e2e10';
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        message: ''
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitStatus, setSubmitStatus] = useState(null);
    const [errorMessage, setErrorMessage] = useState('');

    // ✅ Scroll animation এর জন্য
    const pageRef = useRef(null);

    const API_BASE_URL = import.meta.env.VITE_BASE_URL;

    // পেজ লোড হলে টপে স্ক্রল করার জন্য
    useEffect(() => {
        window.scrollTo({
            top: 0,
            behavior: 'instant'
        });
    }, []);

    // ✅ Scroll reveal — element screen এ এলে animate হবে
    useEffect(() => {
        if (!pageRef.current) return;

        const items = pageRef.current.querySelectorAll('.ct-reveal:not(.is-visible)');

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
            { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
        );

        items.forEach((el) => observer.observe(el));
        return () => observer.disconnect();
    }, []);

    const contactInfo = [
        {
            id: 1,
            title: "Call Us",
            detail: "+880 1701 294455",
            icon: "bi bi-telephone",
            action: "tel:+8801701294455"
        },
        {
            id: 2,
            title: "Mail Us",
            detail: "info@akashbari.com",
            icon: "bi bi-envelope",
            action: "mailto:info@akashbari.com"
        },
        {
            id: 3,
            title: "Location",
            detail: "Akashbari Hoteld & Resorts",
            detail2: "Sreepur, Gazipur, Bangladesh",
            icon: "bi bi-geo-alt",
            action: "https://www.google.com/maps/place/24%C2%B007'12.2%22N+90%C2%B030'27.8%22E/@24.1200554,90.5051585,17z"
        }
    ];

    const quickInfo = [
        { icon: 'bi-clock-history', title: 'Check-in', text: '2:00 PM' },
        { icon: 'bi-clock', title: 'Check-out', text: '12:00 PM' },
        { icon: 'bi-car-front', title: 'Parking', text: 'Free Parking' },
        { icon: 'bi-wifi', title: 'Wi-Fi', text: 'Free High-Speed' },
    ];

    const attractions = [
        { icon: 'bi-tree-fill', title: 'Bhawal National Park', text: 'Lush green forest, rich biodiversity & peaceful trails' },
        { icon: 'bi-building', title: 'Rajendrapur Cantonment', text: 'Historical military area with scenic surroundings' },
        { icon: 'bi-water', title: 'Bangabandhu Safari Park', text: 'Exciting wildlife safari, exotic animals & family fun' },
        { icon: 'bi-flower1', title: 'Nuhash Polli', text: 'Artistic village with sculptures & cultural vibes' },
    ];

    // Coordinates for Gazipur location
    const latitude = 24.1200554;
    const longitude = 90.5077334;
    const googleMapEmbedUrl = `https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3650.5!2d${longitude}!3d${latitude}!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMjTCsDA3JzEyLjIiTiA5MMKwMzAnMjcuOCJF!5e0!3m2!1sen!2sbd!4v1234567890!5m2!1sen!2sbd`;

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
        // Clear error message when user starts typing
        if (errorMessage) setErrorMessage('');
    };

    // Validation function
    const validateForm = () => {
        if (!formData.name.trim()) {
            setErrorMessage('Name is required');
            return false;
        }
        if (!formData.email.trim()) {
            setErrorMessage('Email is required');
            return false;
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.email)) {
            setErrorMessage('Please enter a valid email address');
            return false;
        }
        if (!formData.phone.trim()) {
            setErrorMessage('Phone number is required');
            return false;
        }
        if (formData.phone.length < 10) {
            setErrorMessage('Phone number must be at least 10 digits');
            return false;
        }
        if (!formData.message.trim()) {
            setErrorMessage('Message is required');
            return false;
        }
        return true;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        setIsSubmitting(true);
        setSubmitStatus(null);
        setErrorMessage('');

        try {
            const response = await axios.post(`${API_BASE_URL}/addqueries`, {
                name: formData.name,
                email: formData.email,
                phone: formData.phone,
                message: formData.message
            }, {
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                }
            });

            if (response.data.status === true || response.data.status === 'success') {
                setSubmitStatus('success');
                setFormData({
                    name: '',
                    email: '',
                    phone: '',
                    message: ''
                });

                setTimeout(() => {
                    setSubmitStatus(null);
                }, 5000);
            } else {
                setSubmitStatus('error');
                setErrorMessage(response.data.message || 'Failed to submit. Please try again.');
                setTimeout(() => {
                    setSubmitStatus(null);
                }, 5000);
            }

        } catch (error) {
            console.error('Error details:', error);

            let errorMsg = 'Something went wrong. Please try again.';

            if (error.response) {
                if (error.response.data.message) {
                    errorMsg = error.response.data.message;
                } else if (error.response.data.errors) {
                    const errors = error.response.data.errors;
                    const firstError = Object.values(errors)[0];
                    errorMsg = Array.isArray(firstError) ? firstError[0] : firstError;
                } else if (error.response.status === 422) {
                    errorMsg = 'Validation failed. Please check your inputs.';
                } else if (error.response.status === 500) {
                    errorMsg = 'Server error. Please try again later.';
                }
            } else if (error.request) {
                errorMsg = 'Network error. Please check your connection.';
            }

            setSubmitStatus('error');
            setErrorMessage(errorMsg);

            setTimeout(() => {
                setSubmitStatus(null);
            }, 5000);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <>
            <Header />

            <div ref={pageRef} className="contact-page">
                <section className="blog-banner text-center d-flex flex-column justify-content-center">
                    <div className="container">
                        <h1 className="blog-title serif mb-2 text-white ct-banner-line" style={{ '--d': '0.1s' }}>Contact</h1>
                        <h1 className="blog-title serif mb-2 text-white ct-banner-line" style={{ '--d': '0.3s' }}>Akashbari Hotels & Resorts</h1>
                    </div>
                </section>

                {/* 2nd Section: Send an Enquiry */}
                <section className="enquiry-section py-5">
                    <div className="container">
                        <div className="row g-5">
                            <div className="col-lg-6 ct-reveal ct-left">
                                <div className="contact-image-wrapper h-100 ct-img-frame">
                                    <img
                                        src={contactImg}
                                        alt="Staff Member"
                                        className="img-fluid rounded-4 shadow-sm custom-enquiry-img ct-kenburns"
                                    />
                                </div>
                            </div>

                            <div className="col-lg-6 text-start ct-reveal ct-right" style={{ '--d': '150ms' }}>
                                <div className="form-content">
                                    <span className="text-uppercase ls-2 small fw-bold d-block mb-2" style={{ color: brandColor }}>
                                        Quick Enquiry
                                    </span>
                                    <h2 className="serif display-6 mb-3 text-start">
                                        Send an <span style={{ color: brandColor }}>Enquiry</span>
                                    </h2>
                                    <p className="text-muted mb-4 text-start">
                                        Have a question or special request? Leave us a message and we'll
                                        follow up soon with the details you need.
                                    </p>

                                    <form className="enquiry-form text-start" onSubmit={handleSubmit}>
                                        <div className="mb-3 ct-field" style={{ '--d': '0.35s' }}>
                                            <label className="form-label fw-bold small d-block text-start">Name *</label>
                                            <input
                                                type="text"
                                                name="name"
                                                value={formData.name}
                                                onChange={handleInputChange}
                                                className="form-control custom-input"
                                                required
                                            />
                                        </div>
                                        <div className="mb-3 ct-field" style={{ '--d': '0.45s' }}>
                                            <label className="form-label fw-bold small d-block text-start">Email Address *</label>
                                            <input
                                                type="email"
                                                name="email"
                                                value={formData.email}
                                                onChange={handleInputChange}
                                                className="form-control custom-input"
                                                required
                                            />
                                        </div>
                                        <div className="mb-3 ct-field" style={{ '--d': '0.55s' }}>
                                            <label className="form-label fw-bold small d-block text-start">Phone Number *</label>
                                            <input
                                                type="tel"
                                                name="phone"
                                                value={formData.phone}
                                                onChange={handleInputChange}
                                                className="form-control custom-input"
                                                required
                                            />
                                        </div>
                                        <div className="mb-4 ct-field" style={{ '--d': '0.65s' }}>
                                            <label className="form-label fw-bold small d-block text-start">Message *</label>
                                            <textarea
                                                className="form-control custom-input"
                                                name="message"
                                                value={formData.message}
                                                onChange={handleInputChange}
                                                rows="4"
                                                required
                                            ></textarea>
                                        </div>
                                        <div className="ct-field" style={{ '--d': '0.75s' }}>
                                            <button
                                                type="submit"
                                                className="btn-submit-query ct-submit"
                                                disabled={isSubmitting}
                                                style={{ backgroundColor: brandColor }}
                                                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#3d1f0a'; }}
                                                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = brandColor; }}
                                            >
                                                {isSubmitting ? (
                                                    <>
                                                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                                        Sending...
                                                    </>
                                                ) : (
                                                    <>
                                                        Submit Query <i className="bi bi-send ms-2 ct-send-icon"></i>
                                                    </>
                                                )}
                                            </button>
                                        </div>

                                        {errorMessage && (
                                            <div className="alert alert-danger mt-3 ct-alert">
                                                {errorMessage}
                                            </div>
                                        )}

                                        {submitStatus === 'success' && (
                                            <div className="alert alert-success mt-3 ct-alert">
                                                <i className="bi bi-check-circle-fill me-2"></i>
                                                Your enquiry has been submitted successfully. We'll contact you soon.
                                            </div>
                                        )}

                                        {submitStatus === 'error' && !errorMessage && (
                                            <div className="alert alert-danger mt-3 ct-alert">
                                                Something went wrong. Please try again.
                                            </div>
                                        )}
                                    </form>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 3rd Section: Get in Touch */}
                <section className="contact-info-section py-5">
                    <div className="container">
                        <div className="text-center mb-5 ct-reveal ct-up">
                            <span className="text-uppercase ls-2 small fw-bold d-block mb-2" style={{ color: brandColor }}>
                                Contact Us
                            </span>
                            <h2 className="serif display-6">
                                Get in <span style={{ color: brandColor }}>Touch</span>
                            </h2>
                            <p className="text-muted mt-3">
                                Prefer a quick call or a message? Use the option that suits you.
                            </p>
                        </div>

                        <div className="row g-4">
                            {contactInfo.map((item, index) => (
                                <div
                                    className="col-lg-4 col-md-6 ct-reveal ct-up"
                                    key={item.id}
                                    style={{ '--d': `${index * 120}ms` }}
                                >
                                    <a
                                        href={item.action}
                                        target={item.id === 3 ? "_blank" : "_self"}
                                        rel={item.id === 3 ? "noopener noreferrer" : ""}
                                        className="text-decoration-none"
                                    >
                                        <div className="contact-card text-center h-100" style={{ borderColor: `${brandColor}30` }}>
                                            <div className="contact-icon-wrapper">
                                                <i className={`bi ${item.icon}`} style={{ color: brandColor }}></i>
                                            </div>
                                            <h4 className="serif" style={{ color: brandColor }}>{item.title}</h4>
                                            <p className="text-muted mb-1">{item.detail}</p>
                                            {item.detail2 && <p className="text-muted">{item.detail2}</p>}
                                        </div>
                                    </a>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* 4th Section: Google Map Location */}
                <section className="map-section py-5" style={{ backgroundColor: '#f8f9fa' }}>
                    <div className="container">
                        <div className="text-center mb-5 ct-reveal ct-up">
                            <span className="text-uppercase ls-2 small fw-bold d-block mb-2" style={{ color: brandColor }}>
                                Our Location
                            </span>
                            <h2 className="serif display-6">
                                Find Our Project <span style={{ color: brandColor }}>Google Maps</span>
                            </h2>
                            <p className="text-muted mt-3">
                                Visit us at Akashbari Resort, Sreepur, Gazipur - where nature meets luxury
                            </p>
                        </div>

                        <div className="row g-4">
                            {/* Map Column */}
                            <div className="col-lg-7 d-flex ct-reveal ct-left">
                                <div className="map-wrapper rounded-4 overflow-hidden shadow-lg w-100">
                                    <iframe
                                        src={googleMapEmbedUrl}
                                        width="100%"
                                        height="100%"
                                        style={{ border: 0, minHeight: '450px' }}
                                        allowFullScreen=""
                                        loading="lazy"
                                        referrerPolicy="no-referrer-when-downgrade"
                                        title="Akashbari Resort Location"
                                    ></iframe>
                                </div>
                            </div>

                            {/* Location Details Column */}
                            <div className="col-lg-5 d-flex ct-reveal ct-right" style={{ '--d': '150ms' }}>
                                <div className="location-details w-100 p-4 rounded-4 shadow-sm d-flex flex-column" style={{ backgroundColor: '#fff' }}>
                                    <h4 className="serif mb-3" style={{ color: brandColor }}> Address Details</h4>
                                    <div className="location-info mb-4">
                                        <p className="mb-2">
                                            <strong>Resort Name: </strong>
                                            Akashbari Hotels & Resorts
                                        </p>
                                        <p className="mb-2">
                                            <strong>Exact Location:</strong><br />
                                            Joy Narayan Pur Dighir Par, Raja Bari,<br />
                                            Sreepur, Gazipur - 1740<br />
                                            Bangladesh
                                        </p>
                                        <p className="mb-2">
                                            <strong>Nearby Landmark:</strong><br />
                                            • 8 KM from Rajendrapur Cantonment<br />
                                            • 15 minutes journey to Rajendrapur Cantonment
                                        </p>

                                        <p className="mb-2">
                                            <strong>Getting There:</strong><br />
                                            • 1 hour from Dhaka City<br />
                                            • 30 minutes from Gazipur City<br />
                                            • 15 minutes from Rajendrapur Cantonment
                                        </p>
                                    </div>

                                    <div className="direction-buttons mt-auto">
                                        <a
                                            href={`https://www.google.com/maps?q=${latitude},${longitude}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="btn w-100 ct-direction-btn"
                                            style={{ color: brandColor, borderColor: brandColor }}
                                        >
                                            <i className="bi bi-geo-alt-fill me-2"></i>
                                            Open in Google Maps App
                                        </a>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Quick Info Cards */}
                        <div className="row g-4 mt-4">
                            {quickInfo.map((info, index) => (
                                <div
                                    className="col-md-3 col-6 ct-reveal ct-up"
                                    key={info.title}
                                    style={{ '--d': `${index * 100}ms` }}
                                >
                                    <div className="info-mini-card text-center p-3 rounded-3" style={{ backgroundColor: '#fff' }}>
                                        <i className={`bi ${info.icon} fs-1`} style={{ color: brandColor }}></i>
                                        <h6 className="mt-2 mb-0">{info.title}</h6>
                                        <small className="text-muted">{info.text}</small>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Nearby Attractions */}
                        <div className="nearby-attractions-wrapper mt-5 pt-4">
                            <div className="text-center mb-4 ct-reveal ct-up">
                                <h3 className="serif display-6 fs-2">
                                    <span style={{ color: brandColor }}>Nearby Attractions</span>
                                </h3>
                                <p className="text-muted">Explore the beauty around Akashbari Hotels & Resorts</p>
                            </div>
                            <div className="row g-4">
                                {attractions.map((place, index) => (
                                    <div
                                        className="col-md-3 col-sm-6 ct-reveal ct-up"
                                        key={place.title}
                                        style={{ '--d': `${index * 120}ms` }}
                                    >
                                        <div className="attraction-card text-center p-4 rounded-4 h-100 shadow-sm" style={{ backgroundColor: '#fff', cursor: 'pointer' }}>
                                            <div className="attraction-icon mb-3">
                                                <i className={`bi ${place.icon} fs-1`} style={{ color: brandColor }}></i>
                                            </div>
                                            <h5 className="serif mb-2">{place.title}</h5>
                                            <p className="text-muted small mb-0">{place.text}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                <section className="ct-reveal ct-up">
                    <Offices />
                </section>
            </div>

            <style>{`
                /* ============ KEYFRAMES ============ */
                @keyframes ctFadeDown {
                    from { opacity: 0; transform: translateY(-25px); }
                    to   { opacity: 1; transform: translateY(0); }
                }
                @keyframes ctFadeUp {
                    from { opacity: 0; transform: translateY(18px); }
                    to   { opacity: 1; transform: translateY(0); }
                }
                @keyframes ctKenburns {
                    from { transform: scale(1); }
                    to   { transform: scale(1.06); }
                }
                @keyframes ctWiggle {
                    0%, 100% { transform: rotate(0deg); }
                    25%      { transform: rotate(-10deg); }
                    75%      { transform: rotate(10deg); }
                }
                @keyframes ctAlertIn {
                    from { opacity: 0; transform: translateY(12px); }
                    to   { opacity: 1; transform: translateY(0); }
                }

                /* ============ BANNER ============ */
                .ct-banner-line {
                    animation: ctFadeDown 0.9s cubic-bezier(0.2, 0.7, 0.2, 1) both;
                    animation-delay: var(--d, 0s);
                }

                /* ============ SCROLL REVEAL ============ */
                .ct-reveal {
                    opacity: 0;
                    transition:
                        opacity 0.9s ease,
                        transform 0.9s cubic-bezier(0.2, 0.7, 0.2, 1);
                    transition-delay: var(--d, 0ms);
                }
                .ct-up    { transform: translateY(40px); }
                .ct-left  { transform: translateX(-45px); }
                .ct-right { transform: translateX(45px); }
                .ct-reveal.is-visible { opacity: 1; transform: none; }

                /* Form field — form দেখা গেলে একটার পর একটা আসবে */
                .ct-field {
                    opacity: 0;
                    transform: translateY(18px);
                    transition: opacity 0.6s ease, transform 0.6s ease;
                    transition-delay: var(--d, 0s);
                }
                .is-visible .ct-field { opacity: 1; transform: none; }

                /* ============ ENQUIRY ============ */
                .ct-img-frame {
                    overflow: hidden;
                    border-radius: 20px;
                }
                .ct-kenburns {
                    animation: ctKenburns 14s ease-in-out infinite alternate;
                }
                .ct-img-frame:hover .ct-kenburns {
                    animation-play-state: paused;
                    transform: scale(1.08);
                    transition: transform 0.8s ease;
                }

                .custom-input {
                    transition: border-color 0.3s ease, box-shadow 0.3s ease !important;
                }
                .custom-input:focus {
                    box-shadow: 0 0 0 4px rgba(94, 46, 16, 0.12) !important;
                }

                .ct-submit {
                    display: inline-flex;
                    align-items: center;
                    transition: background-color 0.3s ease, transform 0.25s ease, box-shadow 0.25s ease !important;
                }
                .ct-submit:hover:not(:disabled) {
                    transform: translateY(-3px);
                    box-shadow: 0 10px 22px -8px rgba(94, 46, 16, 0.55);
                }
                .ct-submit:disabled { opacity: 0.85; cursor: not-allowed; }
                .ct-send-icon { transition: transform 0.3s ease; }
                .ct-submit:hover .ct-send-icon { transform: translateX(4px) rotate(-12deg); }

                .ct-alert { animation: ctAlertIn 0.45s ease both; }

                /* ============ CONTACT CARDS ============ */
                .contact-card {
                    transition: transform 0.35s ease, box-shadow 0.35s ease, border-color 0.35s ease;
                    cursor: pointer;
                }
                .contact-card:hover {
                    transform: translateY(-8px);
                    box-shadow: 0 12px 28px rgba(94, 46, 16, 0.12);
                    border-color: rgba(94, 46, 16, 0.45) !important;
                }
                .contact-icon-wrapper i {
                    display: inline-block;
                    transition: transform 0.5s cubic-bezier(0.2, 0.7, 0.2, 1);
                }
                .contact-card:hover .contact-icon-wrapper i {
                    transform: scale(1.18) rotate(-10deg);
                }

                /* ============ MAP ============ */
                .map-wrapper iframe {
                    transition: transform 0.5s ease;
                }
                .map-wrapper:hover iframe {
                    transform: scale(1.01);
                }
                .location-details {
                    transition: transform 0.35s ease, box-shadow 0.35s ease;
                }
                .location-details:hover {
                    transform: translateY(-5px);
                    box-shadow: 0 10px 28px rgba(0,0,0,0.1) !important;
                }
                .ct-direction-btn {
                    transition: all 0.3s ease;
                }
                .ct-direction-btn:hover {
                    background-color: #5e2e10 !important;
                    color: #fff !important;
                    transform: translateY(-2px);
                }

                /* ============ MINI CARDS ============ */
                .info-mini-card {
                    transition: transform 0.3s ease, box-shadow 0.3s ease;
                }
                .info-mini-card:hover {
                    transform: translateY(-5px);
                    box-shadow: 0 6px 18px rgba(0,0,0,0.1);
                }
                .info-mini-card i { display: inline-block; }
                .info-mini-card:hover i {
                    animation: ctWiggle 0.6s ease;
                }

                /* ============ ATTRACTIONS ============ */
                .attraction-card {
                    transition: transform 0.35s ease, box-shadow 0.35s ease;
                }
                .attraction-card:hover {
                    transform: translateY(-8px);
                    box-shadow: 0 14px 30px rgba(0,0,0,0.15) !important;
                }
                .attraction-icon i {
                    display: inline-block;
                    transition: transform 0.5s cubic-bezier(0.2, 0.7, 0.2, 1);
                }
                .attraction-card:hover .attraction-icon i {
                    transform: scale(1.2) translateY(-3px);
                }
                .attraction-card h5 { transition: color 0.3s ease; }
                .attraction-card:hover h5 { color: #5e2e10; }

                /* ============ RESPONSIVE ============ */
                @media (max-width: 991px) {
                    /* Mobile এ পাশ থেকে না এসে নিচ থেকে আসবে */
                    .ct-left, .ct-right { transform: translateY(35px); }
                }
                @media (max-width: 768px) {
                    .map-wrapper iframe {
                        min-height: 350px;
                    }
                }

                /* Reduce motion setting চালু থাকলে animation বন্ধ */
                @media (prefers-reduced-motion: reduce) {
                    .ct-reveal, .ct-field {
                        opacity: 1 !important;
                        transform: none !important;
                        transition: none !important;
                    }
                    .ct-banner-line, .ct-kenburns, .ct-alert,
                    .info-mini-card:hover i {
                        animation: none !important;
                    }
                }
            `}</style>

            <Footer />
        </>
    )
}

export default Contact;