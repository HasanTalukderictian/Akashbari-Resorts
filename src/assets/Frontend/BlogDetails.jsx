import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import Header from './Common/Header';
import Footer from './Common/Footer';
import axios from 'axios';
import '../css/blog.css';
import '../css/blogdetails.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faHome,
  faChevronRight,
  faCalendar,
  faUser,
  faClock,
  faBook,
  faShare,
  faInfoCircle,
  faHotel,
  faArrowLeft,
  faArrowRight,
  faEnvelope
} from '@fortawesome/free-solid-svg-icons';
// ব্র্যান্ড আইকনগুলো আলাদাভাবে ইম্পোর্ট করতে হবে
import {
  faFacebook,
  faTwitter,
  faPinterest
} from '@fortawesome/free-brands-svg-icons';

// Import fallback images (only for error cases)
import king1 from '../image/section/Blog/Blog_image-1.webp';
import king2 from '../image/section/Blog/Blog_image-2.webp';
import king3 from '../image/section/Blog/Blog_image-3.webp';
import king4 from '../image/section/Blog/Blog_image-5.webp';
import king5 from '../image/section/Blog/Blog_image-6.webp';
import king6 from '../image/section/Blog/Blog_image-7.webp';

const fallbackImages = [king1, king2, king3, king4, king5, king6];

// Use environment variables for API URLs
const API_BASE_URL = import.meta.env.VITE_BASE_URL;
const API_URL = import.meta.env.VITE_API_URL || import.meta.env.VITE_BASE_URL;

const brandColor = '#5e2e10';
const brandDark = '#3d1f0a';
const brandTint = '#f6eee9';

// নিচে কয়টা অন্য blog দেখাবে
const RELATED_LIMIT = 3;

// Helper function to get full image URL
const getImageUrl = (imagePath) => {
  if (!imagePath) return null;

  // If already a full URL, return as is
  if (imagePath.startsWith('http')) return imagePath;

  // Clean the path - remove any leading slashes
  let cleanPath = imagePath;
  if (cleanPath.startsWith('/')) {
    cleanPath = cleanPath.substring(1);
  }

  // Get base URL without /api
  const baseUrl = API_URL.replace('/api', '');

  // For Laravel storage, the correct URL structure is: {BASE_URL}/storage/{path}
  return `${baseUrl}/storage/${cleanPath}`;
};

// তারিখ সুন্দর করে
const formatDate = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

// API response থেকে blog list বের করা (paginated / non-paginated দুই রকমই)
const extractBlogList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  if (Array.isArray(payload?.blogs)) return payload.blogs;
  return [];
};

// ছোট বিবরণ বানানো (excerpt না থাকলে introduction থেকে)
const makeExcerpt = (blog, max = 120) => {
  const raw = (blog.excerpt || blog.introduction || '').replace(/\s+/g, ' ').trim();
  if (raw.length <= max) return raw;
  return raw.substring(0, max).trim() + '...';
};

const BlogDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [blogPost, setBlogPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [imageError, setImageError] = useState(false);

  // অন্য blog গুলো
  const [relatedBlogs, setRelatedBlogs] = useState([]);
  const [relatedLoading, setRelatedLoading] = useState(true);

  // বর্তমান URL থেকে details route এর base বের করা — /blog/5 → /blog
  const detailsBase = (() => {
    const path = location.pathname.replace(/\/+$/, '');
    const idx = path.lastIndexOf('/');
    return idx > 0 ? path.substring(0, idx) : '/blog';
  })();

  const openBlog = (blogId) => {
    navigate(`${detailsBase}/${blogId}`);
  };

  // পেজ লোড হলে টপে স্ক্রল করার জন্য
  useEffect(() => {
    window.scrollTo({
      top: 0,
      behavior: 'instant'
    });
  }, [id]);

  useEffect(() => {
    const fetchBlogDetails = async () => {
      setLoading(true);
      setError(null);
      setImageError(false);
      try {
        const response = await axios.get(`${API_BASE_URL}/blogs/${id}`, {
          headers: { Accept: 'application/json' }
        });

        if (response.data.status === true) {
          const blog = response.data.data;

          // Parse sections if it's a string
          let sections = blog.sections;
          if (typeof sections === 'string') {
            try {
              sections = JSON.parse(sections);
            } catch (e) {
              sections = [];
            }
          }

          const imageUrl = getImageUrl(blog.image);

          // Format the blog data
          const formattedBlog = {
            id: blog.id,
            title: blog.title,
            slug: blog.slug,
            excerpt: blog.excerpt,
            author: blog.author,
            authorEmail: blog.author_email || null,
            category: blog.category,
            date: blog.created_at ? new Date(blog.created_at).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            }) : '2024-01-01',
            img: imageUrl || fallbackImages[blog.id % fallbackImages.length],
            readTime: blog.read_time || '5 min read',
            views: blog.views || 0,
            likes: blog.likes || 0,
            status: blog.status,
            content: {
              introduction: blog.introduction || '',
              sections: Array.isArray(sections) ? sections : [],
              conclusion: blog.conclusion || ''
            }
          };

          setBlogPost(formattedBlog);
        } else {
          setError('Blog post not found');
        }
      } catch (err) {
        console.error('Error fetching blog details:', err);
        setError(err.response?.status === 404 ? 'Blog post not found' : 'Failed to load blog post. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchBlogDetails();
    }
  }, [id]);

  // ---------- অন্য blog গুলো আনা ----------
  useEffect(() => {
    let mounted = true;

    const fetchRelated = async () => {
      setRelatedLoading(true);
      try {
        const res = await axios.get(`${API_BASE_URL}/blogs`, {
          headers: { Accept: 'application/json' }
        });

        const list = extractBlogList(res.data)
          // বর্তমান blog বাদ
          .filter((b) => String(b.id) !== String(id))
          // শুধু Published (status না থাকলে রেখে দাও)
          .filter((b) => !b.status || String(b.status).toLowerCase() === 'published');

        if (mounted) setRelatedBlogs(list);
      } catch (err) {
        console.error('Error fetching other blogs:', err);
        if (mounted) setRelatedBlogs([]);
      } finally {
        if (mounted) setRelatedLoading(false);
      }
    };

    if (id) fetchRelated();
    return () => { mounted = false; };
  }, [id]);

  // একই category আগে, তারপর নতুন blog আগে
  const visibleRelated = (() => {
    const currentCategory = (blogPost?.category || '').toLowerCase();
    return [...relatedBlogs]
      .sort((a, b) => {
        const aSame = (a.category || '').toLowerCase() === currentCategory ? 1 : 0;
        const bSame = (b.category || '').toLowerCase() === currentCategory ? 1 : 0;
        if (aSame !== bSame) return bSame - aSame;
        return new Date(b.created_at || 0) - new Date(a.created_at || 0);
      })
      .slice(0, RELATED_LIMIT);
  })();

  // Handle image error - use fallback
  const handleImageError = () => {
    if (!imageError) {
      setImageError(true);
    }
  };

  // Get final image URL with fallback
  const getFinalImageUrl = () => {
    if (imageError || !blogPost?.img) {
      return fallbackImages[0];
    }
    return blogPost.img;
  };

  if (loading) {
    return (
      <>
        <Header />
        <div className="text-center py-5" style={{ minHeight: '60vh' }}>
          <div className="spinner-border" role="status" style={{ width: '3rem', height: '3rem', color: brandColor }}>
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-3 text-muted">Loading blog post...</p>
        </div>
        <Footer />
      </>
    );
  }

  if (error || !blogPost) {
    return (
      <>
        <Header />
        <div className="text-center py-5" style={{ minHeight: '60vh' }}>
          <div className="error-icon mb-4">
            <span style={{ fontSize: '64px' }}>📄</span>
          </div>
          <h2 className="text-danger mb-4">{error || 'No Blog Data Found!'}</h2>
          <p className="text-muted mb-4">The blog post you're looking for doesn't exist or has been moved.</p>
          <button
            className="btn px-4 py-2 rounded-pill"
            onClick={() => navigate('/blog')}
            style={{ fontWeight: '600', backgroundColor: brandColor, color: 'white', border: 'none' }}
          >
            <FontAwesomeIcon icon={faArrowLeft} className="me-2" />
            Back to Blog
          </button>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />

      {/* Banner Section */}
      <section className="blog-banner text-center d-flex flex-column justify-content-center" style={{
        minHeight: '400px',
        background: `linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.6)), url(${getFinalImageUrl()})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed'
      }}>
        <div className="container">
          <div className="breadcrumb-wrapper mb-3">
            <span className="text-white-50">
              <FontAwesomeIcon icon={faHome} className="me-1" /> Home
            </span>
            <span className="mx-2" style={{ color: brandColor }}>
              <FontAwesomeIcon icon={faChevronRight} />
            </span>
            <span className="text-white-50">Blog</span>
            <span className="mx-2" style={{ color: brandColor }}>
              <FontAwesomeIcon icon={faChevronRight} />
            </span>
            <span className="text-white">Details</span>
          </div>
          <h1 className="blog-title serif mb-3 text-white" style={{ fontSize: '2.5rem', fontWeight: '700' }}>
            {blogPost.title}
          </h1>
          <div className="blog-meta text-white-50 d-flex justify-content-center gap-4 flex-wrap">
            <span>
              <FontAwesomeIcon icon={faCalendar} className="me-1" /> {blogPost.date}
            </span>
            <span>
              <FontAwesomeIcon icon={faUser} className="me-1" /> By {blogPost.author}
            </span>
            {blogPost.authorEmail && (
              <a
                href={`mailto:${blogPost.authorEmail}`}
                className="text-white-50 text-decoration-none bd-banner-email"
              >
                <FontAwesomeIcon icon={faEnvelope} className="me-1" /> {blogPost.authorEmail}
              </a>
            )}
            <span>
              <FontAwesomeIcon icon={faClock} className="me-1" /> {blogPost.readTime}
            </span>
            <span>
              <FontAwesomeIcon icon={faBook} className="me-1" /> {blogPost.category}
            </span>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="blog-details-content py-5">
        <div className="container">
          <div className="row g-5">
            {/* Left Column - Main Content */}
            <div className="col-lg-8">
              {/* Introduction */}
              {blogPost.content?.introduction && (
                <div className="introduction-block mb-4 p-4 rounded-4" style={{
                  backgroundColor: '#f8f9fa',
                  borderLeft: `4px solid ${brandColor}`
                }}>
                  <p className="lead text-muted fst-italic mb-0" style={{ fontSize: '1.1rem', whiteSpace: 'pre-line' }}>
                    "{blogPost.content.introduction}"
                  </p>
                </div>
              )}

              {/* Featured Image */}
              <div className="detail-img-wrapper mb-5 position-relative overflow-hidden rounded-4 shadow-lg">
                <img
                  src={getFinalImageUrl()}
                  alt={blogPost.title}
                  className="img-fluid w-100"
                  style={{
                    maxHeight: '500px',
                    objectFit: 'cover',
                    transition: 'transform 0.3s ease'
                  }}
                  onError={handleImageError}
                />
                <div className="position-absolute bottom-0 start-0 text-white px-3 py-1 m-3 rounded-pill" style={{ fontSize: '12px', backgroundColor: brandColor }}>
                  {blogPost.category}
                </div>
              </div>

              {/* Content Sections */}
              {blogPost.content?.sections && blogPost.content.sections.length > 0 && (
                <>
                  {blogPost.content.sections.map((section, idx) => (
                    <div key={idx} className="section-block mb-5">
                      {section.title && (
                        <h3 className="serif h4 mb-3 pb-2" style={{
                          color: '#2c3e50',
                          borderLeft: `3px solid ${brandColor}`,
                          paddingLeft: '15px'
                        }}>
                          {section.title}
                        </h3>
                      )}
                      {section.content && (
                        <p className="text-muted lh-lg" style={{ fontSize: '1.05rem', lineHeight: '1.8', whiteSpace: 'pre-line' }}>
                          {section.content}
                        </p>
                      )}
                    </div>
                  ))}
                </>
              )}

              {/* Conclusion */}
              {blogPost.content?.conclusion && (
                <div className="conclusion-block mt-5 p-4 rounded-4" style={{
                  background: `linear-gradient(135deg, ${brandColor} 0%, ${brandDark} 100%)`,
                  color: 'white'
                }}>
                  <h4 className="serif mb-3">Conclusion</h4>
                  <p className="mb-0 fs-5" style={{ lineHeight: '1.6', whiteSpace: 'pre-line' }}>{blogPost.content.conclusion}</p>
                </div>
              )}

              {/* Author + Share */}
              <div className="bd-footer-row">
                <div className="bd-footer-author">
                  <span className="bd-footer-name">
                    <FontAwesomeIcon icon={faUser} className="me-2" />
                    Written by <strong>{blogPost.author}</strong>
                  </span>
                  {blogPost.authorEmail && (
                    <a
                      href={`mailto:${blogPost.authorEmail}`}
                      className="bd-footer-email"
                      title={blogPost.authorEmail}
                    >
                      <FontAwesomeIcon icon={faEnvelope} className="me-2" />
                      <span>{blogPost.authorEmail}</span>
                    </a>
                  )}
                </div>

                <div className="share-buttons d-flex align-items-center">
                  <span className="text-muted me-2">
                    <FontAwesomeIcon icon={faShare} /> Share:
                  </span>
                  <a href="#" className="text-decoration-none me-2" style={{ color: brandColor }}>
                    <FontAwesomeIcon icon={faFacebook} />
                  </a>
                  <a href="#" className="text-decoration-none me-2" style={{ color: brandColor }}>
                    <FontAwesomeIcon icon={faTwitter} />
                  </a>
                  <a href="#" className="text-decoration-none" style={{ color: brandColor }}>
                    <FontAwesomeIcon icon={faPinterest} />
                  </a>
                </div>
              </div>
            </div>

            {/* Right Column - Sidebar */}
            <div className="col-lg-4">
              {/* About Author Card */}
              <div className="bd-author-card mb-4">
                <h5 className="serif bd-author-heading">
                  <FontAwesomeIcon icon={faUser} className="me-2" /> About the Author
                </h5>

                {/* Avatar + নাম */}
                <div className="bd-author-head">
                  <div className="bd-author-avatar">
                    {blogPost.author?.charAt(0)?.toUpperCase() || 'A'}
                  </div>
                  <div className="bd-author-id">
                    <strong className="bd-author-name">{blogPost.author}</strong>
                    <span className="bd-author-role">Content Writer & Hospitality Expert</span>
                  </div>
                </div>

                {/* Email — আলাদা সারিতে, ভাঙবে না */}
                {blogPost.authorEmail && (
                  <a
                    href={`mailto:${blogPost.authorEmail}`}
                    className="bd-author-email"
                    title={blogPost.authorEmail}
                  >
                    <span className="bd-author-email-icon">
                      <FontAwesomeIcon icon={faEnvelope} />
                    </span>
                    <span className="bd-author-email-text">{blogPost.authorEmail}</span>
                  </a>
                )}

                <p className="bd-author-bio">
                  Passionate about sharing insights on luxury travel, hospitality, and creating unforgettable experiences for guests worldwide.
                </p>
              </div>

              {/* Blog Info Card */}
              <div className="sidebar-card mb-4 p-4 rounded-4 shadow-sm" style={{ backgroundColor: '#ffffff', border: `1px solid ${brandColor}30` }}>
                <h5 className="serif mb-4" style={{ color: brandColor }}>
                  <FontAwesomeIcon icon={faInfoCircle} className="me-2" /> Blog Info
                </h5>
                <ul className="list-unstyled mb-0">
                  <li className="mb-3 d-flex justify-content-between">
                    <strong className="text-muted">Status:</strong>
                    <span className={`badge ${blogPost.status === 'Published' ? '' : 'bg-warning'} px-3 py-2 rounded-pill`} style={{ backgroundColor: blogPost.status === 'Published' ? brandColor : '#ffc107' }}>
                      {blogPost.status}
                    </span>
                  </li>
                  <li className="mb-3 d-flex justify-content-between">
                    <strong className="text-muted">Category:</strong>
                    <span className="text-dark">{blogPost.category}</span>
                  </li>
                  <li className="mb-3 d-flex justify-content-between">
                    <strong className="text-muted">Published:</strong>
                    <span className="text-dark">{blogPost.date}</span>
                  </li>
                  <li className="mb-3 d-flex justify-content-between">
                    <strong className="text-muted">Reading Time:</strong>
                    <span className="text-dark">{blogPost.readTime}</span>
                  </li>
                  <li className="d-flex justify-content-between">
                    <strong className="text-muted">Total Views:</strong>
                    <span className="text-dark">{Number(blogPost.views).toLocaleString()}</span>
                  </li>
                </ul>
              </div>

              {/* Book Now CTA */}
              <div className="book-now-card position-relative rounded-4 overflow-hidden shadow-lg mb-4" style={{ minHeight: '250px' }}>
                <div className="position-absolute top-0 start-0 w-100 h-100">
                  <img
                    src={getFinalImageUrl()}
                    alt="Book your stay"
                    className="img-fluid w-100 h-100"
                    style={{ objectFit: 'cover' }}
                    onError={handleImageError}
                  />
                  <div className="position-absolute top-0 start-0 w-100 h-100" style={{
                    background: `linear-gradient(135deg, ${brandColor}CC 0%, ${brandColor}99 100%)`
                  }}></div>
                </div>
                <div className="book-content p-4 position-relative text-white" style={{ zIndex: 1 }}>
                  <div className="mb-3">
                    <FontAwesomeIcon icon={faHotel} style={{ fontSize: '40px' }} />
                  </div>
                  <h4 className="serif mb-3" style={{ fontWeight: '700' }}>Book Your Stay</h4>
                  <p className="small mb-4 text-white-50">Check availability and choose the perfect room for your needs.</p>
                </div>
              </div>

              {/* Back Button */}
              <button
                className="btn w-100 mt-2 py-2 rounded-pill"
                onClick={() => navigate('/blog')}
                style={{ fontWeight: '500', backgroundColor: brandColor, color: 'white', border: 'none' }}
              >
                <FontAwesomeIcon icon={faArrowLeft} className="me-2" />
                Back to All Blogs
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- More From Our Blog (অন্য blog গুলো) ---------- */}
      {(relatedLoading || visibleRelated.length > 0) && (
        <section className="bd-related">
          <div className="container">
            <div className="bd-related-head">
              <p className="bd-related-kicker serif">Keep Reading</p>
              <h2 className="bd-related-title serif">More From Our Blog</h2>
              <div className="bd-related-divider">
                <span></span><i>✦</i><span></span>
              </div>
            </div>

            <div className="bd-related-grid">
              {relatedLoading
                ? Array.from({ length: RELATED_LIMIT }).map((_, i) => (
                    <div key={i} className="bd-rcard bd-rcard--skeleton">
                      <div className="bd-rcard-img bd-skel"></div>
                      <div className="bd-rcard-body">
                        <div className="bd-skel bd-skel-line" style={{ width: '40%' }}></div>
                        <div className="bd-skel bd-skel-line bd-skel-title"></div>
                        <div className="bd-skel bd-skel-line"></div>
                        <div className="bd-skel bd-skel-line" style={{ width: '70%' }}></div>
                      </div>
                    </div>
                  ))
                : visibleRelated.map((blog) => {
                    const fallback = fallbackImages[(Number(blog.id) || 0) % fallbackImages.length];
                    const img = getImageUrl(blog.image) || fallback;
                    return (
                      <article
                        key={blog.id}
                        className="bd-rcard"
                        role="link"
                        tabIndex={0}
                        onClick={() => openBlog(blog.id)}
                        onKeyDown={(e) => { if (e.key === 'Enter') openBlog(blog.id); }}
                      >
                        <div className="bd-rcard-img">
                          <img
                            src={img}
                            alt={blog.title}
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = fallback;
                            }}
                          />
                          {blog.category && (
                            <span className="bd-rcard-cat">{blog.category}</span>
                          )}
                        </div>

                        <div className="bd-rcard-body">
                          <div className="bd-rcard-meta">
                            {formatDate(blog.created_at) && (
                              <span>
                                <FontAwesomeIcon icon={faCalendar} className="me-1" />
                                {formatDate(blog.created_at)}
                              </span>
                            )}
                            <span>
                              <FontAwesomeIcon icon={faClock} className="me-1" />
                              {blog.read_time || '5 min read'}
                            </span>
                          </div>

                          <h3 className="bd-rcard-title serif">{blog.title}</h3>

                          {makeExcerpt(blog) && (
                            <p className="bd-rcard-excerpt">{makeExcerpt(blog)}</p>
                          )}

                          <div className="bd-rcard-foot">
                            {blog.author && (
                              <span className="bd-rcard-author">
                                <FontAwesomeIcon icon={faUser} className="me-1" />
                                {blog.author}
                              </span>
                            )}
                            <span className="bd-rcard-more">
                              Read More <FontAwesomeIcon icon={faArrowRight} className="ms-1" />
                            </span>
                          </div>
                        </div>
                      </article>
                    );
                  })}
            </div>

            {!relatedLoading && (
              <div className="text-center mt-5">
                <button className="bd-related-all" onClick={() => navigate('/blog')}>
                  View All Blogs <FontAwesomeIcon icon={faArrowRight} className="ms-2" />
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      <Footer />

      <style>{`
        /* ---------- Banner email ---------- */
        .bd-banner-email { transition: color 0.2s ease; }
        .bd-banner-email:hover { color: #fff !important; text-decoration: underline !important; }

        /* ---------- About the Author card ---------- */
        .bd-author-card {
          background: #fff;
          border: 1px solid ${brandColor}30;
          border-radius: 1rem;
          padding: 24px;
          box-shadow: 0 .125rem .25rem rgba(0, 0, 0, .075);
        }
        .bd-author-heading {
          color: ${brandColor};
          margin-bottom: 18px;
        }

        /* Avatar + নাম পাশাপাশি */
        .bd-author-head {
          display: flex;
          align-items: center;
          gap: 14px;
          margin-bottom: 14px;
        }
        .bd-author-avatar {
          width: 56px;
          height: 56px;
          flex-shrink: 0;
          border-radius: 50%;
          background: linear-gradient(135deg, ${brandColor} 0%, ${brandDark} 100%);
          color: #fff;
          font-size: 24px;
          font-weight: 600;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 6px 14px ${brandColor}33;
        }
        .bd-author-id {
          display: flex;
          flex-direction: column;
          min-width: 0;
          line-height: 1.35;
        }
        .bd-author-name {
          color: ${brandColor};
          font-size: 1.1rem;
        }
        .bd-author-role {
          color: #6c757d;
          font-size: 0.85rem;
        }

        /* Email — আলাদা সারি, ভাঙবে না, লম্বা হলে ... */
        .bd-author-email {
          display: flex;
          align-items: center;
          gap: 10px;
          width: 100%;
          padding: 10px 12px;
          margin-bottom: 16px;
          border-radius: 10px;
          background: ${brandTint};
          color: ${brandColor} !important;
          text-decoration: none !important;
          font-size: 0.88rem;
          font-weight: 500;
          transition: background 0.25s ease, color 0.25s ease;
        }
        .bd-author-email-icon {
          width: 30px;
          height: 30px;
          flex-shrink: 0;
          border-radius: 8px;
          background: #fff;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 13px;
          transition: background 0.25s ease, color 0.25s ease;
        }
        .bd-author-email-text {
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .bd-author-email:hover {
          background: ${brandColor};
          color: #fff !important;
        }
        .bd-author-email:hover .bd-author-email-icon {
          background: rgba(255, 255, 255, 0.18);
          color: #fff;
        }

        .bd-author-bio {
          margin: 0;
          padding-top: 14px;
          border-top: 1px dashed ${brandColor}33;
          color: #6c757d;
          font-size: 0.88rem;
          line-height: 1.7;
        }

        /* ---------- লেখার নিচের Author + Share সারি ---------- */
        .bd-footer-row {
          margin-top: 24px;
          padding-top: 16px;
          border-top: 1px solid #dee2e6;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 12px 24px;
        }
        .bd-footer-author {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px 20px;
          min-width: 0;
        }
        .bd-footer-name {
          color: #6c757d;
          font-size: 0.95rem;
        }
        .bd-footer-name strong { color: ${brandColor}; }
        .bd-footer-email {
          display: inline-flex;
          align-items: center;
          max-width: 100%;
          color: ${brandColor} !important;
          text-decoration: none !important;
          font-size: 0.9rem;
          min-width: 0;
        }
        .bd-footer-email span {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .bd-footer-email:hover span { text-decoration: underline; }

        /* ---------- More From Our Blog ---------- */
        .bd-related {
          background: #FAF9F6;
          padding: 70px 0 80px;
          border-top: 1px solid ${brandColor}14;
        }
        .bd-related-head {
          text-align: center;
          margin-bottom: 44px;
        }
        .bd-related-kicker {
          color: ${brandColor};
          font-style: italic;
          font-size: 1.05rem;
          margin-bottom: 4px;
        }
        .bd-related-title {
          color: ${brandColor};
          font-weight: 700;
          font-size: clamp(1.8rem, 3vw, 2.4rem);
          margin-bottom: 12px;
        }
        .bd-related-divider {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 14px;
          color: ${brandColor};
        }
        .bd-related-divider span {
          width: 60px;
          height: 2px;
          background: linear-gradient(90deg, transparent, ${brandColor});
        }
        .bd-related-divider span:last-child {
          background: linear-gradient(90deg, ${brandColor}, transparent);
        }
        .bd-related-divider i { font-style: normal; font-size: 16px; }

        .bd-related-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 28px;
        }

        .bd-rcard {
          background: #fff;
          border-radius: 18px;
          overflow: hidden;
          border: 1px solid ${brandColor}14;
          box-shadow: 0 4px 18px rgba(0, 0, 0, 0.05);
          display: flex;
          flex-direction: column;
          cursor: pointer;
          transition: transform 0.35s ease, box-shadow 0.35s ease, border-color 0.35s ease;
          outline: none;
        }
        .bd-rcard:hover,
        .bd-rcard:focus-visible {
          transform: translateY(-8px);
          box-shadow: 0 18px 40px ${brandColor}22;
          border-color: ${brandColor}40;
        }

        .bd-rcard-img {
          position: relative;
          aspect-ratio: 16 / 10;
          overflow: hidden;
          background: ${brandTint};
        }
        .bd-rcard-img img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.6s ease;
        }
        .bd-rcard:hover .bd-rcard-img img { transform: scale(1.07); }

        .bd-rcard-cat {
          position: absolute;
          left: 14px;
          bottom: 14px;
          background: ${brandColor};
          color: #fff;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.5px;
          text-transform: uppercase;
          padding: 5px 12px;
          border-radius: 50px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
        }

        .bd-rcard-body {
          padding: 20px 22px 22px;
          display: flex;
          flex-direction: column;
          flex: 1;
        }
        .bd-rcard-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 6px 16px;
          color: #8a8a8a;
          font-size: 0.8rem;
          margin-bottom: 10px;
        }
        .bd-rcard-meta svg { color: ${brandColor}; }

        .bd-rcard-title {
          color: #2c3e50;
          font-size: 1.2rem;
          font-weight: 700;
          line-height: 1.35;
          margin-bottom: 10px;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
          transition: color 0.25s ease;
        }
        .bd-rcard:hover .bd-rcard-title { color: ${brandColor}; }

        .bd-rcard-excerpt {
          color: #6c757d;
          font-size: 0.9rem;
          line-height: 1.65;
          margin-bottom: 16px;
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .bd-rcard-foot {
          margin-top: auto;
          padding-top: 14px;
          border-top: 1px dashed ${brandColor}26;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }
        .bd-rcard-author {
          color: #6c757d;
          font-size: 0.82rem;
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .bd-rcard-more {
          color: ${brandColor};
          font-size: 0.85rem;
          font-weight: 600;
          white-space: nowrap;
        }
        .bd-rcard-more svg { transition: transform 0.25s ease; }
        .bd-rcard:hover .bd-rcard-more svg { transform: translateX(4px); }

        .bd-related-all {
          background: transparent;
          color: ${brandColor};
          border: 2px solid ${brandColor};
          padding: 11px 32px;
          border-radius: 50px;
          font-weight: 600;
          font-size: 0.95rem;
          transition: background 0.3s ease, color 0.3s ease, transform 0.3s ease;
        }
        .bd-related-all:hover {
          background: ${brandColor};
          color: #fff;
          transform: translateY(-2px);
        }

        /* Skeleton (loading) */
        .bd-rcard--skeleton { cursor: default; }
        .bd-rcard--skeleton:hover { transform: none; box-shadow: 0 4px 18px rgba(0, 0, 0, 0.05); }
        .bd-skel {
          background: linear-gradient(90deg, #f1ebe7 25%, #f8f4f1 50%, #f1ebe7 75%);
          background-size: 200% 100%;
          animation: bdSkel 1.3s ease-in-out infinite;
        }
        .bd-skel-line {
          height: 12px;
          border-radius: 6px;
          margin-bottom: 12px;
          width: 100%;
        }
        .bd-skel-title { height: 20px; width: 85%; }
        @keyframes bdSkel {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }

        /* Responsive */
        @media (max-width: 991px) {
          .bd-related-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 22px; }
        }
        @media (max-width: 576px) {
          .bd-author-card { padding: 20px; }
          .bd-footer-row { flex-direction: column; align-items: flex-start; }
          .bd-related { padding: 50px 0 60px; }
          .bd-related-grid { grid-template-columns: 1fr; }
        }
        @media (prefers-reduced-motion: reduce) {
          .bd-rcard, .bd-rcard-img img, .bd-skel { transition: none; animation: none; }
        }
      `}</style>
    </>
  );
};

export default BlogDetails;