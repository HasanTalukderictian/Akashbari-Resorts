import React, { useState, useEffect, useRef } from 'react';
import Header from './Common/Header';
import Footer from './Common/Footer';
import '../css/about.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
    faEye,
    faBullseye,
    faStar,
    faHeart,
    faEnvelope,
    faPhone,
    faQuoteLeft
} from '@fortawesome/free-solid-svg-icons';
import { faWhatsapp } from '@fortawesome/free-brands-svg-icons';

// API URL + storage image URL — config/api.js থেকে
// ⚠️ path: InvestmentForm.jsx যেখান থেকে '../../Config/api' import করে, এই ফাইলও একই folder এ থাকলে এটাই ঠিক
import { API_BASE_URL, storageUrl } from '../../Config/api';

import king3 from '../image/section/Blog/hotle.jpeg';
import ceoImage from '../Background/sir.jpeg';
import chairman from '../Background/mam  size.png';

// Company logo থাকলে import করে এখানে বসান, যেমন:
// import companyLogo from '../image/logo.png';
const COMPANY_LOGO = null;

// ---------- Brand colors ----------
const brandColor = '#5e2e10';      // main brand
const brandDark = '#3d1f0a';       // hover / darker
const brandTint = '#f6eee9';       // হালকা background
const DEFAULT_COMPANY = 'Akashbari Global Services';
const DEFAULT_TEAM = 'Our Team';

// Placeholder (via.placeholder.com বন্ধ হয়ে গেছে)
const makePlaceholder = (text) =>
    'data:image/svg+xml;charset=UTF-8,' +
    encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400">
            <rect width="100%" height="100%" fill="${brandTint}"/>
            <text x="50%" y="50%" fill="${brandColor}" font-family="sans-serif" font-size="18"
              text-anchor="middle" dominant-baseline="middle">${text}</text>
        </svg>`
    );
const MEMBER_PLACEHOLDER = makePlaceholder('No Image');
const LEADER_PLACEHOLDER = makePlaceholder('Photo');

// Member এর ছবি: পুরো URL হলে সেটাই, শুধু path হলে storage URL বানাবে
const getMemberImage = (image) => storageUrl(image) || MEMBER_PLACEHOLDER;

// 01XXXXXXXXX → 8801XXXXXXXXX (WhatsApp এর জন্য country code লাগে)
const toWhatsAppLink = (phone) => {
    let digits = (phone || '').replace(/\D/g, '');
    if (digits.startsWith('0')) digits = '88' + digits;
    return `https://wa.me/${digits}`;
};

// ---------- Team অনুযায়ী group (API যে order এ দেয় সেই order থাকবে) ----------
const groupByTeam = (members) =>
    members.reduce((groups, member) => {
        const key = member.team_name?.trim() || DEFAULT_TEAM;
        const existing = groups.find((g) => g.name === key);
        if (existing) existing.members.push(member);
        else groups.push({ name: key, members: [member] });
        return groups;
    }, []);

// ---------- পদ অনুযায়ী ক্রম (উপরের পদ আগে) ----------
// নতুন পদ লাগলে সঠিক জায়গায় একটা লাইন যোগ করুন
// প্রতিটা লাইনে: [মূল নাম, ...একই পদের অন্য বানান]
const DESIGNATION_ORDER = [
    ['chairman'],
    ['managing director', 'md'],
    ['ceo', 'chief executive officer'],
    ['director'],
    ['general manager', 'gm'],
    ['deputy general manager', 'dgm'],
    ['assistant general manager', 'agm'],
    ['senior manager', 'sr. manager', 'sr manager'],
    ['manager', 'branch manager'],
    ['deputy manager'],
    ['assistant manager', 'asst. manager', 'asst manager'],
    ['senior executive', 'sr. executive', 'sr executive'],
    ['executive'],
    ['junior executive', 'jr. executive', 'jr executive'],
    ['officer'],
    ['trainee', 'intern'],
];

const normalize = (text) => (text || '').toLowerCase().replace(/\s+/g, ' ').trim();

// সব বানান → rank (0 = সবচেয়ে উপরে)
const RANK_MAP = new Map(
    DESIGNATION_ORDER.flatMap((aliases, rank) => aliases.map((a) => [a, rank]))
);
// লম্বা নাম আগে, যাতে "assistant manager" কে "manager" না ধরে
const ALIASES_BY_LENGTH = [...RANK_MAP.keys()].sort((a, b) => b.length - a.length);

const getRank = (designation) => {
    const d = normalize(designation);
    if (RANK_MAP.has(d)) return RANK_MAP.get(d);

    // "Sales Executive" → "executive", "Branch Manager" → "manager"
    const alias = ALIASES_BY_LENGTH.find((a) => d.endsWith(' ' + a));
    return alias ? RANK_MAP.get(alias) : Infinity; // অচেনা পদ → সবার শেষে
};

// ---------- Serial অনুযায়ী ক্রম ----------
// 1. Admin থেকে Serial No দেওয়া থাকলে → 1, 2, 3… ক্রমে (সবার আগে)
// 2. Serial না থাকলে বা একই serial হলে → পদ অনুযায়ী (Manager → Assistant Manager → …)
const serialOf = (member) => {
    const n = parseInt(member.serial_number, 10);
    return Number.isFinite(n) && n > 0 ? n : Infinity;
};

const sortMembers = (members) =>
    [...members].sort((a, b) => {
        const sa = serialOf(a);
        const sb = serialOf(b);
        if (sa !== sb) return sa - sb;

        const ra = getRank(a.designation);
        const rb = getRank(b.designation);
        if (ra !== rb) return ra - rb;

        // দুজনই অচেনা পদ হলে পদের নাম অনুযায়ী A-Z
        if (ra === Infinity) return normalize(a.designation).localeCompare(normalize(b.designation));
        return 0;
    });

// ---------- Leadership (Chairman + Managing Director) ----------
// ⚠️ Chairman এর নাম আর বক্তব্য আসলটা দিয়ে বদলে দিন
// focus = ছবির কোন অংশ দেখাবে ('center 0%' = একদম উপর, 'center 50%' = মাঝখান)
const LEADERS = [
    {
        key: 'chairman',
        image: chairman,
        focus: 'center 20%',
        name: 'Chairman Name',
        role: 'Chairman',
        org: 'Akashbari Group',
        quote:
            'Our vision has always been to build something that lasts — a place where nature, comfort and trust come together. ' +
            'Every step we take is guided by our commitment to our guests, our investors and the communities we serve.',
    },
    {
        key: 'md',
        image: ceoImage,
        focus: 'center 20%',
        name: 'Touhidul Alam Milky',
        role: 'Managing Director & Founder',
        org: 'Akashbari Group',
        quote:
            'Akashbari was born from a dream to create a sanctuary where luxury meets nature, where every guest feels like family, ' +
            'and where hospitality goes beyond service to become an unforgettable experience. Our journey is driven by passion, ' +
            'integrity, and an unwavering commitment to excellence.',
    },
];

const VALUES = [
    { icon: faEye, title: 'Our Vision', text: "To be Bangladesh's most preferred eco-luxury resort, setting global benchmarks in sustainable hospitality." },
    { icon: faBullseye, title: 'Our Mission', text: 'To provide exceptional hospitality experiences while preserving nature and empowering local communities.' },
    { icon: faStar, title: 'Our Goal', text: 'To expand sustainably across Bangladesh, creating 1000+ jobs and becoming a model for responsible tourism.' }
];

const FACILITIES = [
    'Premium Eco Cottages & Suites',
    'Infinity Swimming Pool',
    'Multi-Cuisine Fine Dining Restaurant',
    'Guided Nature Trails & Kids Zone',
    'Corporate Conference Hall & Event Spaces'
];

const INVEST_POINTS = [
    'Become a Property Owner',
    'Yearly Profit',
    'Free Membership',
    'Investment Guideline',
    'Social Networking'
];

// ---------- Leader Card (বাঁয়ে ছবি — পুরো উচ্চতা, ডানে বক্তব্য) ----------
const LeaderCard = ({ leader }) => (
    <article className="ld-card">
        <div className="ld-photo">
            <img
                src={leader.image}
                alt={`${leader.name}, ${leader.role}`}
                loading="lazy"
                style={{ objectPosition: leader.focus || 'center top' }}
                onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = LEADER_PLACEHOLDER; }}
            />
            <span className="ld-role-badge">{leader.role}</span>
        </div>

        <div className="ld-body">
            <FontAwesomeIcon icon={faQuoteLeft} className="ld-quote-icon" />
            <p className="ld-quote">{leader.quote}</p>

            <div className="ld-sign">
                <span className="ld-sign-line" />
                <div>
                    <h4 className="ld-name">{leader.name}</h4>
                    <span className="ld-title">{leader.role}, {leader.org}</span>
                </div>
            </div>
        </div>
    </article>
);

// ---------- Team Card ----------
const TeamCard = ({ member }) => {
    const [first, ...rest] = (member.company || DEFAULT_COMPANY).trim().split(/\s+/);
    const hasContact = member.phone || member.email;

    return (
        <div className="ag-card">
            {/* Left: Photo */}
            <div className="ag-photo">
                <img
                    src={getMemberImage(member.image)}
                    alt={member.name}
                    loading="lazy"
                    onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = MEMBER_PLACEHOLDER; }}
                />

                {hasContact && (
                    <div className="ag-overlay">
                        {member.phone && (
                            <a href={`tel:${member.phone}`} className="ag-action" aria-label={`Call ${member.name}`}>
                                <FontAwesomeIcon icon={faPhone} />
                            </a>
                        )}
                        {member.phone && (
                            <a href={toWhatsAppLink(member.phone)} className="ag-action" target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${member.name}`}>
                                <FontAwesomeIcon icon={faWhatsapp} />
                            </a>
                        )}
                        {member.email && (
                            <a href={`mailto:${member.email}`} className="ag-action" aria-label={`Email ${member.name}`}>
                                <FontAwesomeIcon icon={faEnvelope} />
                            </a>
                        )}
                    </div>
                )}
            </div>

            {/* Right: Info */}
            <div className="ag-info">
                <div className="ag-info-top">
                    <div className="ag-badge">
                        {COMPANY_LOGO ? (
                            <img src={COMPANY_LOGO} alt="" className="ag-badge-logo" />
                        ) : (
                            <span className="ag-badge-mark">{first.charAt(0).toUpperCase()}</span>
                        )}
                        <span className="ag-badge-text">
                            <strong>{first.toUpperCase()}</strong>
                            {rest.length > 0 && <small>{rest.join(' ').toUpperCase()}</small>}
                        </span>
                    </div>
                </div>

                <div className="ag-info-body">
                    <h3 className="ag-name">{member.name}</h3>

                    <div className="ag-role">
                        <span className="ag-designation">{member.designation}</span>
                        {member.department && <span className="ag-dept">{member.department}</span>}
                    </div>

                    {hasContact && (
                        <>
                            <div className="ag-divider" />
                            <ul className="ag-contacts">
                                {member.phone && (
                                    <li>
                                        <FontAwesomeIcon icon={faPhone} className="ag-ico" />
                                        <a href={`tel:${member.phone}`}>{member.phone}</a>
                                    </li>
                                )}
                                {member.phone && (
                                    <li>
                                        <FontAwesomeIcon icon={faWhatsapp} className="ag-ico" />
                                        <a href={toWhatsAppLink(member.phone)} target="_blank" rel="noopener noreferrer">{member.phone}</a>
                                    </li>
                                )}
                                {member.email && (
                                    <li>
                                        <FontAwesomeIcon icon={faEnvelope} className="ag-ico" />
                                        <a href={`mailto:${member.email}`} className="ag-email">{member.email}</a>
                                    </li>
                                )}
                            </ul>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

const AboutUs = () => {
    const [teamMembers, setTeamMembers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // ✅ Scroll animation এর জন্য
    const pageRef = useRef(null);

    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'instant' });
    }, []);

    const fetchTeamMembers = async (signal) => {
        try {
            setLoading(true);
            setError(null);

            const response = await fetch(`${API_BASE_URL}/team-members`, {
                signal,
                headers: { Accept: 'application/json' },
            });

            // Server error হলে HTML আসতে পারে, তাই json() fail করলেও crash করবে না
            const result = await response.json().catch(() => ({}));

            if (response.ok && result.status === true) {
                setTeamMembers(result.data || []);
            } else {
                setError(result.message || 'Failed to fetch team members');
            }
        } catch (err) {
            if (err.name === 'AbortError') return; // page ছেড়ে গেলে
            console.error('Error fetching team members:', err);
            setError('Network error. Please check your connection.');
        } finally {
            if (!signal?.aborted) setLoading(false);
        }
    };

    useEffect(() => {
        const controller = new AbortController();
        fetchTeamMembers(controller.signal);
        return () => controller.abort();
    }, []);

    // ✅ Scroll reveal — element screen এ এলে animate হবে
    // team load হওয়ার পর নতুন card গুলোও ধরবে
    useEffect(() => {
        if (!pageRef.current) return;

        const items = pageRef.current.querySelectorAll('.ab-reveal:not(.is-visible)');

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
    }, [loading, error, teamMembers.length]);

    const teamGroups = groupByTeam(teamMembers);

    return (
        <>
            <Header />

            <div ref={pageRef} className="about-page">
                {/* Section 1: Banner */}
                <section className="about-banner text-center d-flex flex-column justify-content-center">
                    <div className="container">
                        <div className="row">
                            <div className="col-12 text-white text-center">
                                <h1 className="banner-title serif mb-3 ab-banner-title">About Us</h1>
                                <div className="message-wrapper ab-banner-msg">
                                    <p className="mb-0" style={{
                                        fontSize: '1.1rem',
                                        fontWeight: '300',
                                        fontStyle: 'italic',
                                        borderLeft: `3px solid ${brandColor}`,
                                        borderRight: `3px solid ${brandColor}`,
                                        display: 'inline-block',
                                        padding: '0 25px',
                                        letterSpacing: '0.3px'
                                    }}>
                                        <FontAwesomeIcon icon={faHeart} className="me-2 ab-heart" style={{ color: brandColor }} />
                                        Crafting dreams, building futures
                                        <FontAwesomeIcon icon={faHeart} className="ms-2 ab-heart" style={{ color: brandColor }} />
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Akashbari Hotel & Resort Section */}
                <section className="akashbari-intro-section py-5" style={{ backgroundColor: '#fcfcfc' }}>
                    <div className="container">
                        <div className="row align-items-center g-5">
                            <div className="col-lg-6">
                                <div className="modern-content">
                                    <div className="ab-reveal ab-left" style={{ '--d': '0ms' }}>
                                        <div className="section-badge mb-3" style={{ color: brandColor, background: `${brandColor}15` }}>
                                            WELCOME TO AKASHBARI
                                        </div>
                                    </div>
                                    <h2 className="modern-title mb-4 ab-reveal ab-left" style={{ '--d': '100ms' }}>
                                        Experience Luxury At
                                        <span style={{ color: brandColor, fontSize: '50px' }}> Akashbari Hotels & Resorts</span>
                                    </h2>
                                    <div
                                        className="p-3 mb-4 rounded-3 bg-white shadow-sm ab-reveal ab-left"
                                        style={{ borderLeft: `4px solid ${brandColor}`, '--d': '200ms' }}
                                    >
                                        <p className="mb-2"><strong> Business Type:</strong> Luxury Hospitality & Eco Resort</p>
                                        <p className="mb-0"><strong> Established Since:</strong> 2023</p>
                                    </div>
                                    <p
                                        className="modern-description text-muted mb-4 ab-reveal ab-left"
                                        style={{ fontFamily: 'inherit', fontSize: '1rem', lineHeight: '1.6', '--d': '300ms' }}
                                    >
                                        Akashbari Hotels & Resort is a premier getaway destination blending nature with world-class hospitality.
                                        Designed for families, couples, and corporate events, we offer a tranquil environment away from the hustle of daily life.
                                    </p>

                                    <div className="ab-reveal ab-up">
                                        <h4 className="serif mb-3" style={{ fontSize: '1.3rem', fontWeight: '600', color: brandColor }}>
                                            Our Premium Facilities:
                                        </h4>
                                        <ul className="list-unstyled mb-4">
                                            {FACILITIES.map((item, i) => (
                                                <li
                                                    key={item}
                                                    className="mb-2 text-secondary ab-li"
                                                    style={{ fontSize: '1.05rem', '--d': `${150 + i * 90}ms` }}
                                                >
                                                    ✓ {item}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>

                                    <div className="ab-reveal ab-up">
                                        <h4 className="serif mb-3" style={{ fontSize: '1.3rem', fontWeight: '600', color: brandColor }}>
                                            We Offer Investment Opportunity:
                                        </h4>
                                        <ul className="list-unstyled mb-4">
                                            {INVEST_POINTS.map((item, i) => (
                                                <li
                                                    key={item}
                                                    className="mb-2 text-secondary ab-li"
                                                    style={{ fontSize: '1.05rem', '--d': `${150 + i * 90}ms` }}
                                                >
                                                    ✓ {item}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            </div>
                            <div className="col-lg-6 ab-reveal ab-right" style={{ '--d': '200ms' }}>
                                <div className="modern-gallery-wrapper">
                                    <div className="main-image-container position-relative overflow-hidden rounded-4 shadow-lg" style={{ border: `2px solid ${brandColor}40` }}>
                                        <img
                                            src={king3}
                                            alt="Akashbari Resort View"
                                            className="img-fluid w-100 ab-kenburns"
                                            style={{ minHeight: '600px', objectFit: 'cover' }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ========== LEADERSHIP SECTION (Chairman + MD পাশাপাশি) ========== */}
                <section className="ceo-section py-5" style={{ backgroundColor: '#ffffff' }}>
                    <div className="container">
                        <div className="text-center mb-5 ab-reveal ab-up">
                            <div className="section-badge d-inline-flex align-items-center gap-2 mb-3" style={{
                                backgroundColor: `${brandColor}15`,
                                padding: '8px 20px',
                                borderRadius: '50px',
                                color: brandColor,
                                fontSize: '14px',
                                fontWeight: '600'
                            }}>
                                LEADERSHIP CORNER
                            </div>
                            <h2 className="modern-title mb-3">
                                Message from Our
                                <span style={{ color: brandColor }}> Leaders</span>
                            </h2>
                            <p className="text-muted mx-auto" style={{ maxWidth: '600px', fontSize: '1rem' }}>
                                Meet the visionaries behind Akashbari's success
                            </p>
                        </div>

                        {/* Chairman + Managing Director */}
                        <div className="ld-grid">
                            {LEADERS.map((leader, i) => (
                                <div
                                    key={leader.key}
                                    className={`ld-wrap ab-reveal ${i % 2 === 0 ? 'ab-left' : 'ab-right'}`}
                                    style={{ '--d': `${i * 150}ms` }}
                                >
                                    <LeaderCard leader={leader} />
                                </div>
                            ))}
                        </div>

                        {/* Vision / Mission / Goal */}
                        <div className="row g-3 mt-4 pt-2">
                            {VALUES.map((v, i) => (
                                <div
                                    className="col-md-4 ab-reveal ab-up"
                                    key={v.title}
                                    style={{ '--d': `${i * 120}ms` }}
                                >
                                    <div className="vm-card text-center p-4 rounded-3 h-100">
                                        <div className="vm-icon mb-2" style={{ fontSize: '34px', color: brandColor }}>
                                            <FontAwesomeIcon icon={v.icon} />
                                        </div>
                                        <h5
                                            className="mb-2"
                                            style={{
                                                fontWeight: '700',
                                                color: brandColor,
                                                fontSize: 'clamp(1.25rem, 2.2vw, 1.45rem)',
                                                letterSpacing: '0.3px'
                                            }}
                                        >
                                            {v.title}
                                        </h5>
                                        <p className="small text-muted mb-0" style={{ fontSize: '0.88rem', lineHeight: '1.6' }}>{v.text}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* ========== TEAM SECTION ========== */}
                <section className="ag-team-section py-5">
                    <div className="container">
                        <div className="team-header-modern text-center mb-4 ab-reveal ab-up">
                            <div className="section-tag centered" style={{ color: brandColor, background: `${brandColor}15` }}>
                                MEET OUR EXPERTS
                            </div>
                            <h2 className="team-title">
                                The Passionate <span style={{ color: brandColor }}>People Behind</span><br />
                                Your Perfect Stay
                            </h2>
                            <p className="team-subtitle" style={{ fontSize: '0.95rem' }}>
                                Akashbari is supported by a dedicated team focused on creating a calm, welcoming environment.
                                From daily operations to guest support, each role contributes to a smooth and thoughtful stay experience.
                            </p>
                        </div>

                        {loading ? (
                            <div className="text-center py-5">
                                <div className="spinner-border" role="status" style={{ color: brandColor }}>
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                <p className="mt-3 text-muted">Loading team members...</p>
                            </div>
                        ) : error ? (
                            <div className="text-center py-5">
                                <p className="text-danger">⚠️ {error}</p>
                                <button
                                    className="btn mt-3 text-white"
                                    onClick={() => fetchTeamMembers()}
                                    style={{ backgroundColor: brandColor, borderColor: brandColor }}
                                >
                                    Retry
                                </button>
                            </div>
                        ) : teamMembers.length > 0 ? (
                            teamGroups.map((group) => (
                                <div key={group.name} className="ag-group">
                                    <div className="ag-group-head ab-reveal ab-up">
                                        <h3>{group.name}</h3>
                                        <span className="ag-group-line" />
                                        <span className="ag-group-count">{group.members.length}</span>
                                    </div>

                                    {/* Serial No অনুযায়ী 1, 2, 3… — serial না থাকলে পদ অনুযায়ী */}
                                    <div className="ag-grid">
                                        {sortMembers(group.members).map((member, i) => (
                                            <div
                                                key={member.id}
                                                className="ag-wrap ab-reveal ab-up"
                                                style={{ '--d': `${(i % 3) * 110}ms` }}
                                            >
                                                <TeamCard member={member} />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="text-center py-5">
                                <p className="text-muted">No team members found.</p>
                            </div>
                        )}
                    </div>
                </section>
            </div>

            <Footer />

            <style>{`
                /* ============ KEYFRAMES ============ */
                @keyframes abFadeDown {
                    from { opacity: 0; transform: translateY(-25px); }
                    to   { opacity: 1; transform: translateY(0); }
                }
                @keyframes abFadeUp {
                    from { opacity: 0; transform: translateY(20px); }
                    to   { opacity: 1; transform: translateY(0); }
                }
                @keyframes abHeartbeat {
                    0%, 100% { transform: scale(1); }
                    15%      { transform: scale(1.25); }
                    30%      { transform: scale(1); }
                    45%      { transform: scale(1.18); }
                    60%      { transform: scale(1); }
                }
                @keyframes abKenburns {
                    from { transform: scale(1); }
                    to   { transform: scale(1.07); }
                }

                /* ============ BANNER ============ */
                .ab-banner-title {
                    animation: abFadeDown 0.9s cubic-bezier(0.2, 0.7, 0.2, 1) 0.1s both;
                }
                .ab-banner-msg {
                    animation: abFadeUp 0.9s cubic-bezier(0.2, 0.7, 0.2, 1) 0.35s both;
                }
                .ab-heart {
                    display: inline-block;
                    animation: abHeartbeat 2.2s ease-in-out 1.2s infinite;
                }

                /* ============ SCROLL REVEAL ============ */
                .ab-reveal {
                    opacity: 0;
                    transition:
                        opacity 0.9s ease,
                        transform 0.9s cubic-bezier(0.2, 0.7, 0.2, 1);
                    transition-delay: var(--d, 0ms);
                }
                .ab-up    { transform: translateY(40px); }
                .ab-left  { transform: translateX(-45px); }
                .ab-right { transform: translateX(45px); }
                .ab-reveal.is-visible { opacity: 1; transform: none; }

                /* তালিকার item — একটার পর একটা */
                .ab-li {
                    opacity: 0;
                    transform: translateX(-18px);
                    transition: opacity 0.5s ease, transform 0.5s ease, color 0.3s ease;
                    transition-delay: var(--d, 0ms);
                }
                .is-visible .ab-li { opacity: 1; transform: none; }
                .ab-li:hover { color: ${brandColor} !important; }

                /* Intro ছবি — ধীরে zoom in/out */
                .ab-kenburns {
                    animation: abKenburns 16s ease-in-out infinite alternate;
                }

                /* ---------- Vision / Mission / Goal cards ---------- */
                .vm-card {
                    background-color: #fcfcfc;
                    border: 1px solid ${brandColor}30;
                    transition: all 0.3s ease;
                }
                .vm-card:hover {
                    transform: translateY(-5px);
                    box-shadow: 0 10px 25px ${brandColor}30;
                    border-color: ${brandColor};
                }
                .vm-icon svg {
                    transition: transform 0.5s cubic-bezier(0.2, 0.7, 0.2, 1);
                }
                .vm-card:hover .vm-icon svg {
                    transform: scale(1.15) rotate(-10deg);
                }

                /* ---------- Leadership cards ---------- */
                .ld-grid {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 28px;
                }
                .ld-wrap { display: flex; }
                .ld-wrap > .ld-card { flex: 1; }

                /* Card: বাঁয়ে ছবি, ডানে লেখা */
                .ld-card {
                    display: grid;
                    grid-template-columns: 50% 50%;
                    min-height: 350px;
                    background: #fff;
                    border: 1px solid ${brandColor}26;
                    border-radius: 20px;
                    overflow: hidden;
                    box-shadow: 0 10px 30px rgba(94, 46, 16, 0.08);
                    transition: transform 0.35s ease, box-shadow 0.35s ease, border-color 0.35s ease;
                }
                .ld-card:hover {
                    transform: translateY(-6px);
                    border-color: ${brandColor};
                    box-shadow: 0 20px 44px rgba(94, 46, 16, 0.18);
                }

                /* ছবি: card এর বাঁ অংশের পুরো উচ্চতা জুড়ে */
                .ld-photo {
                    position: relative;
                    overflow: hidden;
                    background: ${brandTint};
                }
                .ld-photo img {
                    position: absolute;
                    inset: 0;
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    display: block;
                    transition: transform 0.6s ease;
                }
                .ld-card:hover .ld-photo img { transform: scale(1.05); }

                /* নিচে হালকা ছায়া — badge পরিষ্কার দেখাতে */
                .ld-photo::after {
                    content: '';
                    position: absolute;
                    left: 0; right: 0; bottom: 0;
                    height: 35%;
                    background: linear-gradient(transparent, rgba(0, 0, 0, 0.4));
                    pointer-events: none;
                }

                .ld-role-badge {
                    position: absolute;
                    bottom: 16px;
                    left: 16px;
                    z-index: 1;
                    max-width: calc(100% - 32px);
                    padding: 6px 12px;
                    border-radius: 999px;
                    background: ${brandColor};
                    color: #fff;
                    font-size: 0.66rem;
                    font-weight: 700;
                    letter-spacing: 0.1em;
                    line-height: 1.3;
                    text-transform: uppercase;
                    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
                    opacity: 0;
                    transform: translateY(10px);
                    transition: opacity 0.6s ease 0.5s, transform 0.6s ease 0.5s;
                }
                .is-visible .ld-role-badge { opacity: 1; transform: none; }

                /* লেখার অংশ */
                .ld-body {
                    display: flex;
                    flex-direction: column;
                    padding: 34px 30px 30px;
                    border-left: 4px solid ${brandColor};
                }
                .ld-quote-icon {
                    font-size: 20px;
                    color: ${brandColor};
                    opacity: 0;
                    margin-bottom: 12px;
                    transform: translateY(-8px) scale(0.6);
                    transition: opacity 0.6s ease 0.4s, transform 0.6s ease 0.4s;
                }
                .is-visible .ld-quote-icon { opacity: 0.25; transform: none; }
                .ld-quote {
                    font-size: 0.98rem;
                    line-height: 1.8;
                    color: #4a5568;
                    font-style: italic;
                    margin: 0 0 24px;
                }

                .ld-sign {
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    margin-top: auto;
                    padding-top: 18px;
                    border-top: 1px dashed ${brandColor}33;
                }
                .ld-sign-line {
                    width: 0;
                    height: 2px;
                    background: ${brandColor};
                    flex-shrink: 0;
                    transition: width 0.8s cubic-bezier(0.2, 0.7, 0.2, 1) 0.6s;
                }
                .is-visible .ld-sign-line { width: 32px; }
                .ld-name {
                    margin: 0;
                    font-family: 'Playfair Display', serif;
                    font-size: 1.2rem;
                    font-weight: 700;
                    color: ${brandColor};
                }
                .ld-title {
                    font-size: 0.82rem;
                    color: #6c757d;
                }

                /* ---------- Team section ---------- */
                .ag-team-section {
                    --ag-brand: ${brandColor};
                    --ag-brand-dark: ${brandDark};
                    --ag-tint: ${brandTint};
                    background: #f7f5f1;
                }

                .ag-group + .ag-group { margin-top: 48px; }

                .ag-group-head {
                    display: flex;
                    align-items: center;
                    gap: 16px;
                    margin-bottom: 22px;
                }
                .ag-group-head h3 {
                    margin: 0;
                    font-size: 1.35rem;
                    font-weight: 800;
                    color: var(--ag-brand);
                    white-space: nowrap;
                }
                .ag-group-line {
                    flex: 1;
                    height: 1px;
                    background: ${brandColor}30;
                    transform: scaleX(0);
                    transform-origin: left center;
                    transition: transform 1.1s cubic-bezier(0.2, 0.7, 0.2, 1) 0.3s;
                }
                .ag-group-head.is-visible .ag-group-line { transform: scaleX(1); }
                .ag-group-count {
                    min-width: 26px;
                    height: 26px;
                    padding: 0 8px;
                    border-radius: 999px;
                    background: var(--ag-tint);
                    color: var(--ag-brand);
                    font-size: 0.78rem;
                    font-weight: 700;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                }

                .ag-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
                    gap: 22px;
                }
                .ag-wrap { display: flex; }
                .ag-wrap > .ag-card { flex: 1; }

                /* Card */
                .ag-card {
                    display: grid;
                    grid-template-columns: 50% 50%;
                    min-height: 300px;
                    border-radius: 16px;
                    overflow: hidden;
                    background: var(--ag-tint);
                    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.06);
                    transition: transform 0.35s ease, box-shadow 0.35s ease;
                }
                .ag-card:hover {
                    transform: translateY(-8px);
                    box-shadow: 0 16px 34px ${brandColor}33;
                }

                /* Photo — info panel এর নিচে 18px ঢুকে থাকে, তাই মাঝে কোনো gap থাকে না */
                .ag-photo {
                    position: relative;
                    overflow: hidden;
                    margin-right: -18px;
                    z-index: 0;
                }
                .ag-photo img {
                    position: absolute;
                    inset: 0;
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    object-position: top center;
                    transition: transform 0.5s ease;
                }
                .ag-card:hover .ag-photo img { transform: scale(1.06); }

                /* Hover action buttons */
                .ag-overlay {
                    position: absolute;
                    left: 0;
                    right: 18px;
                    bottom: 0;
                    display: flex;
                    justify-content: center;
                    gap: 10px;
                    padding: 40px 10px 14px;
                    background: linear-gradient(transparent, rgba(0, 0, 0, 0.55));
                    opacity: 0;
                    transform: translateY(12px);
                    transition: opacity 0.3s ease, transform 0.3s ease;
                }
                .ag-card:hover .ag-overlay { opacity: 1; transform: translateY(0); }
                .ag-action {
                    width: 34px;
                    height: 34px;
                    border-radius: 50%;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    background: var(--ag-brand);
                    color: #fff !important;
                    text-decoration: none;
                    font-size: 14px;
                    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
                    transition: transform 0.2s ease, background 0.2s ease;
                }
                .ag-action:hover { transform: scale(1.12); background: var(--ag-brand-dark); }

                /* Info panel */
                .ag-info {
                    position: relative;
                    z-index: 1;
                    background: #fff;
                    border: 3px solid var(--ag-brand);
                    border-radius: 12px;
                    display: flex;
                    flex-direction: column;
                    min-width: 0;
                }
                .ag-info-top {
                    padding: 12px 16px;
                    border-bottom: 1px solid ${brandColor}1f;
                }
                .ag-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    padding: 4px 12px 4px 8px;
                    border: 1px solid var(--ag-brand);
                    border-radius: 6px;
                    line-height: 1.1;
                }
                .ag-badge-logo { width: 22px; height: 22px; object-fit: contain; }
                .ag-badge-mark {
                    width: 20px;
                    height: 20px;
                    border-radius: 4px;
                    background: var(--ag-brand);
                    color: #fff;
                    font-size: 11px;
                    font-weight: 800;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                }
                .ag-badge-text { display: flex; flex-direction: column; }
                .ag-badge-text strong { font-size: 11px; font-weight: 800; color: #1d1d1d; letter-spacing: 0.3px; }
                .ag-badge-text small { font-size: 8px; font-weight: 600; color: var(--ag-brand); letter-spacing: 0.4px; }

                .ag-info-body {
                    padding: 16px;
                    display: flex;
                    flex-direction: column;
                    flex: 1;
                }
                .ag-name {
                    font-size: 1.15rem;
                    font-weight: 800;
                    color: #1d1d1d;
                    line-height: 1.25;
                    margin: 0 0 6px;
                    transition: color 0.3s ease;
                }
                .ag-card:hover .ag-name { color: var(--ag-brand); }
                .ag-role {
                    display: flex;
                    flex-wrap: wrap;
                    align-items: center;
                    gap: 6px 8px;
                }
                .ag-designation { color: var(--ag-brand); font-weight: 700; font-size: 0.9rem; }
                .ag-dept {
                    background: var(--ag-tint);
                    color: var(--ag-brand);
                    font-size: 0.72rem;
                    font-weight: 500;
                    padding: 3px 10px;
                    border-radius: 999px;
                }
                .ag-divider { border-top: 1px dashed ${brandColor}33; margin: 14px 0 12px; }

                .ag-contacts { list-style: none; padding: 0; margin: 0; }
                .ag-contacts li {
                    display: flex;
                    align-items: flex-start;
                    gap: 10px;
                    font-size: 0.85rem;
                    color: #444;
                    margin-bottom: 9px;
                }
                .ag-contacts li:last-child { margin-bottom: 0; }
                .ag-ico { color: var(--ag-brand); opacity: 0.75; width: 14px; margin-top: 3px; flex-shrink: 0; }
                .ag-contacts a { color: #444; text-decoration: none; transition: color 0.2s ease; }
                .ag-contacts a:hover { color: var(--ag-brand); }
                .ag-email { overflow-wrap: anywhere; }

                /* ---------- Responsive ---------- */

                /* মাঝারি screen: card গুলো একটার নিচে একটা, কিন্তু ভেতরে আগের মতো পাশাপাশি */
                @media (max-width: 1199px) {
                    .ld-grid { grid-template-columns: 1fr; max-width: 820px; margin: 0 auto; }
                    .ld-card { grid-template-columns: 38% 62%; min-height: 380px; }
                }

                /* Mobile এ পাশ থেকে না এসে নিচ থেকে আসবে */
                @media (max-width: 991px) {
                    .ab-left, .ab-right { transform: translateY(35px); }
                }

                /* Mobile: ছবি উপরে, লেখা নিচে */
                @media (max-width: 576px) {
                    .ld-card { grid-template-columns: 1fr; min-height: 0; }
                    .ld-photo { height: 380px; }
                    .ld-body {
                        padding: 24px 20px 22px;
                        border-left: none;
                        border-top: 4px solid ${brandColor};
                    }

                    .ag-grid { grid-template-columns: 1fr; gap: 16px; }
                    .ag-card { grid-template-columns: 50% 50%; min-height: 260px; }
                    .ag-info-top { padding: 10px 12px; }
                    .ag-info-body { padding: 12px; }
                    .ag-name { font-size: 1rem; }
                    .ag-contacts li { font-size: 0.78rem; gap: 8px; }
                }

                /* Touch device এ hover নেই */
                @media (hover: none) {
                    .ag-card:hover,
                    .ld-card:hover { transform: none; }
                }

                /* Reduce motion setting চালু থাকলে animation বন্ধ */
                @media (prefers-reduced-motion: reduce) {
                    .ab-reveal, .ab-li, .ld-role-badge, .ld-quote-icon {
                        opacity: 1 !important;
                        transform: none !important;
                        transition: none !important;
                    }
                    .ld-quote-icon { opacity: 0.25 !important; }
                    .ld-sign-line { width: 32px !important; transition: none !important; }
                    .ag-group-line { transform: none !important; transition: none !important; }
                    .ab-banner-title, .ab-banner-msg, .ab-heart, .ab-kenburns {
                        animation: none !important;
                    }
                }



                                /* =========================================================
                   Leadership — সব screen এ fit
                   বড় monitor: দুটো card পাশাপাশি (পুরো width)
                   Laptop: এক লাইনে একটা card, ছবি + লেখা পাশাপাশি
                   Mobile: ছবি উপরে, লেখা নিচে
                   ========================================================= */

                /* Laptop / Desktop (default) — container এর পুরো width */
                .ld-grid {
                    grid-template-columns: 1fr;
                    max-width: none;
                    margin: 0;
                    gap: clamp(20px, 2.5vw, 36px);
                }
                .ld-card {
                    grid-template-columns: 40% 60%;
                    min-height: clamp(380px, 32vw, 460px);
                }
                .ld-body {
                    padding: clamp(28px, 3.5vw, 52px) clamp(24px, 4vw, 60px);
                    justify-content: center;
                }
                .ld-quote {
                    font-size: clamp(0.98rem, 0.9rem + 0.3vw, 1.12rem);
                    line-height: 1.9;
                    max-width: 68ch;   /* খুব লম্বা লাইন হলে পড়তে কষ্ট হয় */
                }
                .ld-name { font-size: clamp(1.2rem, 1rem + 0.5vw, 1.45rem); }

                /* দ্বিতীয় card (MD): লেখা বাঁয়ে, ছবি ডানে */
                .ld-wrap:nth-child(even) .ld-card { grid-template-columns: 60% 40%; }
                .ld-wrap:nth-child(even) .ld-photo { order: 2; }
                .ld-wrap:nth-child(even) .ld-body {
                    border-left: none;
                    border-right: 4px solid ${brandColor};
                }
                .ld-wrap:nth-child(even) .ld-role-badge {
                    left: auto;
                    right: 16px;
                }

                /* বড় monitor (1400px+) — section চওড়া, দুটো card পাশাপাশি */
                @media (min-width: 1400px) {
                    .ceo-section > .container {
                        max-width: min(1760px, 94vw);
                    }
                    .ld-grid {
                        grid-template-columns: repeat(2, 1fr);
                    }
                    .ld-card {
                        grid-template-columns: 42% 58%;
                        min-height: 460px;
                    }
                    .ld-wrap:nth-child(even) .ld-card {
                        grid-template-columns: 58% 42%;
                    }
                    .ld-body {
                        padding: 40px 40px 36px;
                    }
                }

                /* খুব বড় monitor (1920px+) */
                @media (min-width: 1920px) {
                    .ld-card { min-height: 520px; }
                    .ld-body { padding: 52px 56px 46px; }
                }

                /* Tablet */
                @media (max-width: 991px) {
                    .ld-card { grid-template-columns: 42% 58%; min-height: 360px; }
                    .ld-wrap:nth-child(even) .ld-card { grid-template-columns: 58% 42%; }
                    .ld-quote { line-height: 1.8; }
                }

                /* Mobile: ছবি উপরে, লেখা নিচে (দুই card এই একই রকম) */
                @media (max-width: 576px) {
                    .ld-card,
                    .ld-wrap:nth-child(even) .ld-card {
                        grid-template-columns: 1fr;
                        min-height: 0;
                    }
                    .ld-photo { height: 360px; }
                    .ld-wrap:nth-child(even) .ld-photo { order: 0; }
                    .ld-body,
                    .ld-wrap:nth-child(even) .ld-body {
                        padding: 24px 20px 22px;
                        border-left: none;
                        border-right: none;
                        border-top: 4px solid ${brandColor};
                    }
                    .ld-wrap:nth-child(even) .ld-role-badge {
                        left: 16px;
                        right: auto;
                    }
                }
            `}
            
              
            
            </style>
        </>
    );
};

export default AboutUs;