import React, { useEffect, useMemo, useState } from 'react'
import {
  Archive,
  BarChart3,
  BookOpen,
  FileText,
  Grid2X2,
  HelpCircle,
  Link,
  List,
  Menu,
  MoreVertical,
  PenLine,
  Radio,
  Search,
  Settings,
  Wand2
} from 'lucide-react'

import { supabase } from './supabase'
import Auth from './Auth'

const sampleDraft = `In the quiet transition between the analog breath and the digital pulse, there exists a threshold—a space where silicon logic begins to mirror the chaotic elegance of human intuition.`

export default function App() {
  const [session, setSession] = useState(null)
  const [draft, setDraft] = useState(sampleDraft)
  const [title, setTitle] = useState('')
  const [selectedTool, setSelectedTool] = useState('refine')
  const [menu, setMenu] = useState(false)
  const [loading, setLoading] = useState(false)

  const [drafts, setDrafts] = useState([])
  const [currentDraftId, setCurrentDraftId] = useState(null)
  const [saving, setSaving] = useState(false)

  const [aiScore, setAiScore] = useState(null)
  const [clarity, setClarity] = useState(null)
  const [tone, setTone] = useState("Not analyzed")

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session) {
      loadDrafts()
    }
  }, [session])

  const wordCount = useMemo(
    () => draft.trim().split(/\s+/).filter(Boolean).length,
    [draft]
  )

  const score = useMemo(
    () =>
      Math.min(
        98,
        Math.max(
          72,
          Math.round(
            78 +
              new Set(
                draft.toLowerCase().match(/[a-z]+/g) || []
              ).size / 8
          )
        )
      ),
    [draft]
  )

  if (!session) {
    return <Auth />
  }

  function newDraft() {
    setCurrentDraftId(null)
    setTitle('')
    setDraft('')
  }

  function openDraft(item) {
    setCurrentDraftId(item.id)
    setTitle(item.title || '')
    setDraft(item.content || '')
  }

  async function loadDrafts() {
    const { data, error } = await supabase
      .from('drafts')
      .select('*')
      .order('updated_at', { ascending: false })

    if (error) {
      alert(error.message)
      return
    }

    setDrafts(data || [])
  }

  async function saveDraft() {
    setSaving(true)

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        alert('You must be logged in.')
        return
      }

      const payload = {
        user_id: user.id,
        title: title || 'Untitled Draft',
        content: draft,
        updated_at: new Date().toISOString(),
      }

      if (currentDraftId) {
        const { error } = await supabase
          .from('drafts')
          .update(payload)
          .eq('id', currentDraftId)

        if (error) throw error

        alert('Draft updated.')
      } else {
        const { data, error } = await supabase
          .from('drafts')
          .insert([payload])
          .select()
          .single()

        if (error) throw error

        setCurrentDraftId(data.id)
        alert('Draft saved.')
      }

      await loadDrafts()
    } catch (error) {
      alert(error.message)
    } finally {
      setSaving(false)
    }
  }

  async function runAI() {
    setLoading(true)

    try {
      const res = await fetch(
        'https://hvpucldlltzrachgzpvf.supabase.co/functions/v1/ai-writer',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            text: draft,
            action: selectedTool,
          }),
        }
      )

      const data = await res.json()

      setDraft(data.output)

      if (data.metrics) {
        setAiScore(data.metrics.syntactic_precision)
        setClarity(data.metrics.clarity)
        setTone(data.metrics.tone)
      }

      if (data.error) {
        alert(data.error)
        return
      }

      setDraft(data.output)
    } catch (error) {
      console.error(error)
      alert('AI request failed.')
    } finally {
      setLoading(false)
    }
  }

    function publishPDF() {
  const printWindow = window.open("", "_blank")

  printWindow.document.write(`
    <html>
      <head>
        <title>${title || "Untitled Draft"}</title>
        <style>
          body {
            font-family: Georgia, serif;
            padding: 48px;
            line-height: 1.7;
            color: #111;
          }
          h1 {
            font-size: 36px;
          }
          p {
            white-space: pre-wrap;
            font-size: 16px;
          }
        </style>
      </head>
      <body>
        <h1>${title || "Untitled Draft"}</h1>
        <p>${draft}</p>
      </body>
    </html>
  `)

  printWindow.document.close()
  printWindow.print()
}
  return (
    <div className="app-shell">
      <aside className={`sidebar ${menu ? 'show' : ''}`}>
        <div className="brand">
          <h1>PEN-AIs</h1>
          <button onClick={() => setMenu(false)}>×</button>
        </div>

        <div className="suite">
          <PenLine size={20} />
          <div>
            <b>PEN-AIS</b>
            <small>AI Writing Suite</small>
          </div>
        </div>

        <button className="new-btn" onClick={newDraft}>
          + New Draft
        </button>

        <Nav icon={<Grid2X2 />} text="Workshop" />
        <Nav icon={<FileText />} text="The Canvas" active />
        <Nav icon={<Archive />} text="Archive" />
        <Nav icon={<BarChart3 />} text="Style Studio" />

        <div className="bottom-nav">
          <Nav icon={<Settings />} text="Settings" />
          <Nav icon={<HelpCircle />} text="Help" />
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="mobile" onClick={() => setMenu(true)}>
            <Menu />
          </button>

          <div className="search">
            <Search size={16} />
            <input placeholder="Search Workshop..." />
          </div>

          <div className="actions">
            <button
              onClick={() => supabase.auth.signOut()}
              className="icon-logout"
            >
              Logout
            </button>

            
            <MoreVertical />

            <button className="publish" onClick={saveDraft} disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </button>

            <button className="publish" onClick={publishPDF}>
              Publish
            </button>

            <div className="avatar" />
          </div>
        </header>

        <div className="workspace">
          <section className="editor">
            <div className="meta">
              <span>{currentDraftId ? 'SAVED DRAFT' : 'NEW DRAFT'}</span>
              <small>{currentDraftId ? 'Editing saved draft' : 'Not saved yet'}</small>
            </div>

            <input
              className="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Untitled Draft"
            />

            <div className="stats">
              <span>
                <BookOpen size={14} />
                {Math.max(1, Math.ceil(wordCount / 200))} min read
              </span>

              <span>
                <FileText size={14} />
                {wordCount} words
              </span>
            </div>

            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Start writing your draft here..."
            />

            <div className="toolbar">
              <b>B</b>
              <i>I</i>

              <Link size={16} />
              <List size={16} />

              <select
                value={selectedTool}
                onChange={(e) => setSelectedTool(e.target.value)}
              >
                <option value="refine">Refine Selection</option>
                <option value="expand">Expand Insight</option>
                <option value="summarize">Summarize</option>
                <option value="grammar">Grammar Check</option>
                <option value="tone">Rewrite Tone</option>
              </select>

              <button onClick={runAI} disabled={loading}>
                <Wand2 size={16} />
                {loading ? 'Thinking...' : 'Run AI'}
              </button>
            </div>
          </section>

          <aside className="auditor">
            <div className="auditor-title">
              <span>AI Auditor</span>
              <Radio size={18} />
            </div>

            <Metric label="Syntactic Precision" value={aiScore || score} />
              <Metric label="Clarity" value={clarity || 75} />
              <p>Tone: {tone}</p>

            <div className="draft-list">
              <h3>Saved Drafts</h3>

              {drafts.length === 0 && (
                <p>No saved drafts yet.</p>
              )}

              {drafts.map((item) => (
                <button
                  key={item.id}
                  className={`draft-item ${
                    currentDraftId === item.id ? 'active' : ''
                  }`}
                  onClick={() => openDraft(item)}
                >
                  <b>{item.title || 'Untitled Draft'}</b>
                  <small>
                    {item.updated_at
                      ? new Date(item.updated_at).toLocaleString()
                      : 'No update date'}
                  </small>
                </button>
              ))}
            </div>
          </aside>
        </div>
      </main>
    </div>
  )
}

function Nav({ icon, text, active }) {
  return (
    <div className={`nav ${active ? 'active' : ''}`}>
      {React.cloneElement(icon, { size: 18 })}
      <span>{text}</span>
    </div>
  )
}

function Metric({ label, value }) {
  return (
    <div className="metric">
      <div>
        <span>{label}</span>
        <b>{value}%</b>
      </div>

      <section>
        <i style={{ width: value + '%' }} />
      </section>
    </div>
  )
}