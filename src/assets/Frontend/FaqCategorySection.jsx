import { useEffect, useState } from 'react'
import axios from 'axios'

// ⚠️ আপনার project অনুযায়ী বদলান
const API_BASE = import.meta.env.VITE_BASE_URL  || 'http://127.0.0.1:8000/api'

export default function FaqCategorySection() {
  const [groups, setGroups] = useState([])
  const [activeSlug, setActiveSlug] = useState('')
  const [openId, setOpenId] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    axios
      .get(`${API_BASE}/faqs/grouped`)
      .then(({ data }) => {
        const list = data.data || []
        setGroups(list)
        if (list.length) setActiveSlug(list[0].slug)
      })
      .catch(() => setGroups([]))
      .finally(() => setLoading(false))
  }, [])

  const active = groups.find((g) => g.slug === activeSlug)

  if (loading) return <div className="text-center py-5">Loading...</div>
  if (!groups.length) return null

  return (
    <section className="faq-section py-5">
      <div className="container">
        <h2 className="text-center mb-4">Frequently Asked Questions</h2>

        {/* ---------- Category tabs ---------- */}
        <ul className="nav nav-pills justify-content-center flex-wrap gap-2 mb-4">
          {groups.map((g) => (
            <li className="nav-item" key={g.slug}>
              <button
                type="button"
                className={`nav-link ${g.slug === activeSlug ? 'active' : ''}`}
                onClick={() => { setActiveSlug(g.slug); setOpenId(null) }}
              >
                {g.name} <span className="badge bg-light text-dark ms-1">{g.faqs.length}</span>
              </button>
            </li>
          ))}
        </ul>

        {/* ---------- FAQ accordion ---------- */}
        <div className="accordion mx-auto" style={{ maxWidth: 850 }}>
          {active?.faqs.map((f) => {
            const isOpen = openId === f.id
            return (
              <div className="accordion-item" key={f.id}>
                <h2 className="accordion-header">
                  <button
                    type="button"
                    className={`accordion-button ${isOpen ? '' : 'collapsed'}`}
                    onClick={() => setOpenId(isOpen ? null : f.id)}
                  >
                    {f.faq_question}
                  </button>
                </h2>
                <div className={`accordion-collapse collapse ${isOpen ? 'show' : ''}`}>
                  <div className="accordion-body" style={{ whiteSpace: 'pre-line' }}>
                    {f.faq_answe}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}