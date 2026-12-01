import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import "../css/Backend/career.css";
import Header from "./Common/Header";
import Footer from "./Common/Footer";

// ⚠️ path আপনার folder অনুযায়ী ঠিক করুন (src/Config/api.js)
import { API_BASE_URL } from "../../Config/api";

const ALL = "ALL";

// Loading এর সময় card এর আকারে skeleton
const SkeletonCard = () => (
  <div className="cr-card cr-skeleton" aria-hidden="true">
    <div className="cr-sk cr-sk-pill" />
    <div className="cr-sk cr-sk-title" />
    <div className="cr-sk cr-sk-line" />
    <div className="cr-sk cr-sk-line" />
    <div className="cr-sk cr-sk-line short" />
    <div className="cr-sk cr-sk-btn" />
  </div>
);

const JobCard = ({ job, index }) => (
  <article className="cr-card" style={{ "--i": index }}>
    <div className="cr-card-top">
      <span className="cr-pill">{job.category || "General"}</span>
      <span className="cr-code">#{String(job.id).padStart(3, "0")}</span>
    </div>

    <h3 className="cr-title">{job.title || "Position Available"}</h3>

    <p className="cr-desc">
      {job.description || "Join our team and grow your career with us."}
    </p>

    <ul className="cr-meta">
      <li>
        <i className="bi bi-geo-alt" />
        <span>{job.locations || "Location TBD"}</span>
      </li>
      <li>
        <i className="bi bi-briefcase" />
        <span>{job.type || "Full-time"}</span>
      </li>
      <li>
        <i className="bi bi-calendar3" />
        <span>{(job.posted || "Recently posted").replace(/^Posted\s*/i, "")}</span>
      </li>
    </ul>

    <Link to={`/career/${job.id}`} className="cr-btn">
      View Details
      <i className="bi bi-arrow-right" />
    </Link>
  </article>
);

const Career = () => {
  const [careerData, setCareerData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(ALL);

  // পেজ লোড হলে উপরে
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const fetchCareerData = async (signal) => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`${API_BASE_URL}/jobs`, {
        signal,
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error(`Failed to load jobs (${response.status})`);

      const data = await response.json();
      const list = Array.isArray(data?.data)
        ? data.data
        : Array.isArray(data?.data?.data)
        ? data.data.data
        : [];

      setCareerData(list);
    } catch (err) {
      if (err.name === "AbortError") return;
      console.error("Error fetching jobs:", err);
      setError(err.message || "Something went wrong");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    fetchCareerData(controller.signal);
    return () => controller.abort();
  }, []);

  // সব category (data থেকে)
  const categories = useMemo(() => {
    const set = new Set(careerData.map((j) => (j.category || "General").trim()));
    return [ALL, ...[...set].sort()];
  }, [careerData]);

  // Search + category filter
  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return careerData.filter((job) => {
      const cat = (job.category || "General").trim();
      if (category !== ALL && cat !== category) return false;
      if (!q) return true;
      return [job.title, job.locations, job.category, job.type]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [careerData, search, category]);

  const clearFilters = () => {
    setSearch("");
    setCategory(ALL);
  };

  return (
    <>
      <Header />

      <main className="cr-page">
        {/* ---------- Hero ---------- */}
        <section className="cr-hero">
          <div className="cr-container">
            <span className="cr-eyebrow">
              <span className="cr-eyebrow-line" />
              Careers at Akashbari Hotels & Resorts
              <span className="cr-eyebrow-line" />
            </span>
            <h1 className="cr-hero-title">Join Our Team</h1>
            <p className="cr-hero-text">
              Be part of a team that creates unforgettable travel experiences and makes dreams come true.
            </p>

            {!loading && !error && careerData.length > 0 && (
              <div className="cr-stats">
                <div className="cr-stat">
                  <strong>{careerData.length}</strong>
                  <span>Open Positions</span>
                </div>
                <div className="cr-stat-divider" />
                <div className="cr-stat">
                  <strong>{categories.length - 1}</strong>
                  <span>Departments</span>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ---------- Jobs ---------- */}
        <section className="cr-body">
          <div className="cr-container">
            {/* Toolbar */}
            {!error && careerData.length > 0 && (
              <div className="cr-toolbar">
                <div className="cr-search">
                  <i className="bi bi-search" />
                  <input
                    type="text"
                    placeholder="Search by position, location or department..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    aria-label="Search jobs"
                  />
                  {search && (
                    <button type="button" onClick={() => setSearch("")} aria-label="Clear search">
                      <i className="bi bi-x-lg" />
                    </button>
                  )}
                </div>

                <div className="cr-chips" role="tablist" aria-label="Filter by department">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={category === cat}
                      className={`cr-chip ${category === cat ? "active" : ""}`}
                      onClick={() => setCategory(cat)}
                    >
                      {cat === ALL ? "All" : cat}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Result count */}
            {!loading && !error && careerData.length > 0 && (
              <p className="cr-count">
                Showing <strong>{filteredJobs.length}</strong> of {careerData.length} positions
              </p>
            )}

            {/* States */}
            {loading ? (
              <div className="cr-grid">
                {[1, 2, 3, 4, 5, 6].map((n) => <SkeletonCard key={n} />)}
              </div>
            ) : error ? (
              <div className="cr-state">
                <i className="bi bi-wifi-off" />
                <h3>Couldn't load jobs</h3>
                <p>{error}</p>
                <button type="button" className="cr-btn cr-btn-inline" onClick={() => fetchCareerData()}>
                  <i className="bi bi-arrow-clockwise" /> Try Again
                </button>
              </div>
            ) : careerData.length === 0 ? (
              <div className="cr-state">
                <i className="bi bi-briefcase" />
                <h3>No openings right now</h3>
                <p>Please check back later for new positions.</p>
              </div>
            ) : filteredJobs.length === 0 ? (
              <div className="cr-state">
                <i className="bi bi-search" />
                <h3>No matching positions</h3>
                <p>Try a different keyword or department.</p>
                <button type="button" className="cr-btn cr-btn-inline cr-btn-outline" onClick={clearFilters}>
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="cr-grid">
                {filteredJobs.map((job, i) => (
                  <JobCard key={job.id} job={job} index={i} />
                ))}
              </div>
            )}

            {/* CTA */}
            {!loading && (
              <div className="cr-cta">
                <div>
                  <h3>Don't see the right role?</h3>
                  <p>We're always looking for passionate people. Get in touch and tell us about yourself.</p>
                </div>
                <Link to="/contact" className="cr-btn cr-btn-inline cr-btn-light">
                  Contact Us <i className="bi bi-arrow-right" />
                </Link>
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
};

export default Career;