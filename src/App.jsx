import React, { useEffect, useMemo, useState } from 'react'
import {
  Archive,
  BarChart3,
  BookOpen,
  FileText,
  Grid2X2,
  HelpCircle,
  Menu,
  MoreVertical,
  PenLine,
  Radio,
  Settings,
  Wand2
} from 'lucide-react'

import { supabase } from './supabase'
import Auth from './Auth'

const sampleDraft = ''

export default function App() {
  const [session, setSession] = useState(null)
  const [draft, setDraft] = useState(sampleDraft)
  const [aiResponse, setAiResponse] = useState('')
  const [title, setTitle] = useState('')
  const [selectedTool, setSelectedTool] = useState('refine')
  const [menu, setMenu] = useState(false)
  const [loading, setLoading] = useState(false)

  const [drafts, setDrafts] = useState([])
  const [currentDraftId, setCurrentDraftId] = useState(null)
  const [saving, setSaving] = useState(false)

  const [aiScore, setAiScore] = useState(null)
  const [clarity, setClarity] = useState(null)
  const [tone, setTone] = useState('Not analyzed')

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

  const localScore = useMemo(() => {
    const words = draft.trim().split(/\s+/).filter(Boolean)
    const uniqueWords = new Set(words.map((w) => w.toLowerCase()))
    const vocabularyScore = uniqueWords.size / Math.max(words.length, 1)
    const sentenceCount = draft.split(/[.!?]+/).filter(Boolean).length || 1
    const avgSentenceLength = words.length / sentenceCount

    const value =
      70 + vocabularyScore * 20 - Math.abs(avgSentenceLength - 18)

    return Math.max(60, Math.min(98, Math.round(value)))
  }, [draft])

  if (!session) {
    return <Auth />
  }

  function newDraft() {
    setCurrentDraftId(null)
    setTitle('')
    setDraft('')
    setAiResponse('')
    setAiScore(null)
    setClarity(null)
    setTone('Not analyzed')
  }

  function openDraft(item) {
    setCurrentDraftId(item.id)
    setTitle(item.title || '')
    setDraft(item.content || '')
    setAiResponse(item.ai_response || '')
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

      if (data.error) {
        alert(data.error)
        return
      }

      setAiResponse(data.output || "No AI response returned.")

      if (data.metrics) {
        setAiScore(data.metrics.syntactic_precision)
        setClarity(data.metrics.clarity)
        setTone(data.metrics.tone)
      }
    } catch (error) {
      console.error(error)
      alert('AI request failed.')
    } finally {
      setLoading(false)
    }
  }

  function publishPDF() {
    const printWindow = window.open('', '_blank')

    printWindow.document.write(`
      <html>
        <head>
          <title>${title || 'Untitled Draft'}</title>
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
          <h1>${title || 'Untitled Draft'}</h1>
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

        <Nav icon={<FileText />} text="The Canvas" active />
        <Nav icon={<Grid2X2 />} text="Workshop" disabled />               
        <Nav icon={<Archive />} text="Archive" disabled />
        <Nav icon={<BarChart3 />} text="Style Studio" disabled />

        <div className="draft-list">
  <h3>SAVED DRAFTS</h3>

        <div className="draft-scroll">
          {drafts.length === 0 && <p>No saved drafts yet.</p>}

          {drafts.map((item) => (
            <button
              key={item.id}
              className={`draft-item ${
                currentDraftId === item.id ? "active" : ""
              }`}
              onClick={() => openDraft(item)}
            >
              <b>{item.title || "Untitled Draft"}</b>

              <small>
                {item.updated_at
                  ? new Date(item.updated_at).toLocaleString()
                  : "No update date"}
              </small>
            </button>
          ))}
        </div>
      </div>  
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="mobile" onClick={() => setMenu(true)}>
            <Menu />
          </button>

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
              <small>
                {currentDraftId ? 'Editing saved draft' : 'Not saved yet'}
              </small>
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

            <label className="editor-label">Your Writing</label>

            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Start writing or paste your content here..."
            />

            <div className="toolbar">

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
            <div className="ai-panel">
              <div className="auditor-title">
                <span>AI Auditor</span>
                <Radio size={18} />
              </div>

              <Metric label="Syntactic Precision" value={aiScore ?? localScore} />

                {clarity !== null ? (
                  <Metric label="Clarity" value={clarity} />
                ) : (
                  <p>Clarity: Run AI to analyze</p>
                )}

              <p>Tone: {tone}</p>
            </div>

            <div className="ai-response-panel">
              <div className="auditor-title">
                <span>AI Response</span>
                <Wand2 size={18} />
              </div>

              <div className="ai-response-box">
                {aiResponse || 'AI response will appear here...'}
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  )
}

function Nav({ icon, text, active, disabled }) {
  return (
    <button
      className={`nav ${active ? 'active' : ''} ${
        disabled ? 'disabled' : ''
      }`}
    >
      {React.cloneElement(icon, { size: 18 })}
      <span>{text}</span>
    </button>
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