import { useEffect, useMemo, useState } from 'react'
import { Activity, ArrowDownToLine, ArrowUpFromLine, Braces, Check, ChevronDown, Clock3, Code2, Command, Copy, FileJson2, FolderOpen, Globe2, History, KeyRound, Layers3, Menu, MoreHorizontal, Plus, RotateCcw, Search, Send, Settings2, ShieldCheck, Sparkles, Trash2, X } from 'lucide-react'
import { z } from 'zod'
import type { ApiRequest, ApiResponse, HeaderRow, HistoryEntry, HttpMethod } from './types'

const newHeader = (key = '', value = '', enabled = true): HeaderRow => ({ id: crypto.randomUUID(), key, value, enabled })
const starterHeaders = () => [newHeader('Content-Type', 'application/json'), newHeader('Accept', 'application/json')]
const seeds: ApiRequest[] = [
  { id: 'get-tasks', name: 'List all tasks', method: 'GET', path: '/api/demo/tasks', headers: starterHeaders(), body: '' },
  { id: 'create-task', name: 'Create a task', method: 'POST', path: '/api/demo/tasks', headers: starterHeaders(), body: '{\n  "title": "Ship the new API workspace",\n  "priority": "high"\n}' },
  { id: 'update-task', name: 'Update a task', method: 'PATCH', path: '/api/demo/tasks/tsk_01', headers: starterHeaders(), body: '{\n  "completed": true\n}' },
  { id: 'delete-task', name: 'Delete a task', method: 'DELETE', path: '/api/demo/tasks/tsk_03', headers: starterHeaders(), body: '' },
  { id: 'profile', name: 'Get my profile', method: 'GET', path: '/api/demo/profile', headers: [newHeader('Authorization', 'Bearer demo-token'), ...starterHeaders()], body: '' },
  { id: 'echo', name: 'Echo a payload', method: 'POST', path: '/api/demo/echo', headers: [...starterHeaders(), newHeader('X-Workspace', 'apiary-demo')], body: '{\n  "hello": "world",\n  "source": "Apiary"\n}' },
]
const methods: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']
const methodClass: Record<HttpMethod, string> = { GET: 'get', POST: 'post', PUT: 'put', PATCH: 'patch', DELETE: 'delete' }
const collectionSchema = z.object({ requests: z.array(z.object({ name: z.string(), method: z.enum(methods), path: z.string(), headers: z.array(z.object({ key: z.string().optional(), value: z.string().optional(), enabled: z.boolean().optional() })).optional(), body: z.string().optional() })).max(100) })
const readJSON = <T,>(key: string, fallback: T): T => { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback } catch { return fallback } }

function App() {
  const [requests, setRequests] = useState<ApiRequest[]>(() => readJSON('apiary.requests', seeds))
  const [selectedId, setSelectedId] = useState(() => readJSON<string>('apiary.selected', 'get-tasks'))
  const [history, setHistory] = useState<HistoryEntry[]>(() => readJSON('apiary.history', []))
  const [activeTab, setActiveTab] = useState<'Params' | 'Headers' | 'Body' | 'Auth'>('Headers')
  const [response, setResponse] = useState<ApiResponse | null>(null)
  const [sending, setSending] = useState(false)
  const [responseView, setResponseView] = useState<'Pretty' | 'Raw' | 'Preview'>('Pretty')
  const [sidebarMode, setSidebarMode] = useState<'collection' | 'history'>('collection')
  const [query, setQuery] = useState('')
  const [toast, setToast] = useState('')
  const [importOpen, setImportOpen] = useState(false)
  const [importText, setImportText] = useState('')
  const [mobileNav, setMobileNav] = useState(false)
  const selected = requests.find((request) => request.id === selectedId) ?? requests[0]

  useEffect(() => localStorage.setItem('apiary.requests', JSON.stringify(requests)), [requests])
  useEffect(() => localStorage.setItem('apiary.selected', JSON.stringify(selectedId)), [selectedId])
  useEffect(() => localStorage.setItem('apiary.history', JSON.stringify(history)), [history])
  useEffect(() => { if (toast) { const timeout = window.setTimeout(() => setToast(''), 2500); return () => window.clearTimeout(timeout) } }, [toast])

  const filtered = useMemo(() => requests.filter((item) => `${item.name} ${item.path} ${item.method}`.toLowerCase().includes(query.toLowerCase())), [requests, query])
  const update = (patch: Partial<ApiRequest>) => setRequests((current) => current.map((item) => item.id === selectedId ? { ...item, ...patch } : item))
  const updateHeader = (id: string, patch: Partial<HeaderRow>) => update({ headers: selected.headers.map((header) => header.id === id ? { ...header, ...patch } : header) })

  async function sendRequest() {
    if (!selected || !selected.path.startsWith('/api/demo/')) { setToast('Choose a local demo endpoint'); return }
    let body: unknown
    if (selected.body.trim() && ['POST', 'PUT', 'PATCH'].includes(selected.method)) {
      try { body = JSON.parse(selected.body) } catch { setToast('Request body must be valid JSON'); setActiveTab('Body'); return }
    }
    setSending(true)
    setResponse(null)
    const started = performance.now()
    try {
      const headers = Object.fromEntries(selected.headers.filter((header) => header.enabled && header.key.trim()).map((header) => [header.key.trim(), header.value]))
      const result = await fetch(selected.path, { method: selected.method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) })
      const text = await result.text()
      const duration = Math.round(performance.now() - started)
      const responseHeaders = Object.fromEntries([...result.headers.entries()].slice(0, 12))
      setResponse({ status: result.status, statusText: result.statusText, duration, size: new Blob([text]).size, body: text, headers: responseHeaders })
      setHistory((items) => [{ id: crypto.randomUUID(), name: selected.name, method: selected.method, path: selected.path, status: result.status, duration, ranAt: new Date().toISOString() }, ...items].slice(0, 40))
    } catch (error) {
      setResponse({ status: 0, statusText: 'Network error', duration: Math.round(performance.now() - started), size: 0, body: JSON.stringify({ error: error instanceof Error ? error.message : 'Could not reach the local demo API', hint: 'Start the local API with npm run dev.' }, null, 2), headers: {} })
    } finally { setSending(false) }
  }

  function addRequest() {
    const request: ApiRequest = { id: crypto.randomUUID(), name: 'Untitled request', method: 'GET', path: '/api/demo/tasks', headers: starterHeaders(), body: '' }
    setRequests((items) => [...items, request]); setSelectedId(request.id); setResponse(null); setActiveTab('Headers'); setSidebarMode('collection')
  }
  function exportCollection() {
    const blob = new Blob([JSON.stringify({ name: 'Apiary local demo collection', version: 1, requests }, null, 2)], { type: 'application/json' })
    const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'apiary-collection.json'; link.click(); URL.revokeObjectURL(link.href); setToast('Collection exported')
  }
  function importCollection() {
    try {
      const parsed = collectionSchema.parse(JSON.parse(importText))
      const incoming = parsed.requests.map((item) => {
        if (!item.path.startsWith('/api/demo/')) throw new Error('Each request must use a /api/demo/ path and a supported method.')
        return { id: crypto.randomUUID(), name: item.name.slice(0, 80), method: item.method, path: item.path, headers: item.headers?.map((header) => newHeader(header.key ?? '', header.value ?? '', header.enabled !== false)) ?? starterHeaders(), body: item.body ?? '' }
      })
      setRequests((items) => [...items, ...incoming]); setImportOpen(false); setImportText(''); setToast(`Imported ${incoming.length} requests`)
    } catch (error) { setToast(error instanceof Error ? error.message : 'Import file is invalid') }
  }
  async function copy(value: string) { await navigator.clipboard.writeText(value); setToast('Copied to clipboard') }

  if (!selected) return <div className="empty-shell"><div className="brand-mark">a</div><h1>Your workspace is empty</h1><button className="primary-button" onClick={addRequest}><Plus size={16} /> Create a request</button></div>

  return <div className="app-shell">
    <header className="topbar">
      <button className="mobile-menu icon-button" aria-label="Toggle navigation" onClick={() => setMobileNav(!mobileNav)}><Menu size={19} /></button>
      <div className="brand"><div className="brand-mark">a</div><span>apiary</span><span className="brand-divider"/><span className="product-label">PLAYGROUND</span></div>
      <div className="topbar-center"><span className="workspace-dot"/><span>Personal workspace</span><ChevronDown size={14}/></div>
      <div className="topbar-actions"><div className="local-pill"><span/>Local demo</div><button className="icon-button" aria-label="Settings" onClick={() => setToast('Workspace settings are coming soon')}><Settings2 size={18}/></button><div className="avatar">TM</div></div>
    </header>

    <div className={`layout ${mobileNav ? 'nav-open' : ''}`}>
      <aside className="sidebar">
        <div className="sidebar-topline"><div className="collection-heading"><div className="collection-icon"><Layers3 size={15}/></div><span>Collections</span></div><button className="icon-button small" aria-label="New request" onClick={addRequest}><Plus size={17}/></button></div>
        <div className="collection-card"><div className="collection-title"><FolderOpen size={16}/><span>Getting started</span><ChevronDown size={13}/><button className="icon-button tiny" aria-label="Collection options" onClick={() => setToast('Collection options')}><MoreHorizontal size={16}/></button></div><div className="collection-sub">{requests.length} requests <span>·</span> Updated just now</div></div>
        <div className="side-tabs"><button className={sidebarMode === 'collection' ? 'active' : ''} onClick={() => setSidebarMode('collection')}><Layers3 size={14}/>Requests</button><button className={sidebarMode === 'history' ? 'active' : ''} onClick={() => setSidebarMode('history')}><History size={14}/>History</button></div>
        <div className="side-search"><Search size={14}/><input aria-label="Search requests" placeholder="Find a request" value={query} onChange={(e) => setQuery(e.target.value)}/><kbd>/</kbd></div>
        {sidebarMode === 'collection' ? <div className="request-list" role="list">{filtered.map((item) => <button key={item.id} className={`request-item ${selectedId === item.id ? 'selected' : ''}`} onClick={() => {setSelectedId(item.id); setResponse(null); setMobileNav(false)}}><span className={`method-text ${methodClass[item.method]}`}>{item.method}</span><span className="request-name">{item.name}</span><span className="request-ellipsis" onClick={(e) => {e.stopPropagation(); if (window.confirm(`Delete “${item.name}”?`)) { const rest = requests.filter((r) => r.id !== item.id); setRequests(rest); if (selectedId === item.id && rest[0]) setSelectedId(rest[0].id) }}}><MoreHorizontal size={15}/></span></button>)}{!filtered.length && <div className="side-empty">No matching requests</div>}<button className="new-request" onClick={addRequest}><Plus size={15}/>New request</button></div> : <div className="request-list history-list">{history.length ? history.map((entry) => <button key={entry.id} className="history-item" onClick={() => {const found = requests.find((item) => item.name === entry.name && item.path === entry.path); if (found) {setSelectedId(found.id); setSidebarMode('collection')}}}><span className={`method-text ${methodClass[entry.method]}`}>{entry.method}</span><span>{entry.name}<small>{entry.status || 'ERR'} · {entry.duration} ms</small></span><Clock3 size={13}/></button>) : <div className="history-empty"><History size={20}/><strong>No requests yet</strong><span>Sent requests will appear here.</span></div>}</div>}
        <div className="sidebar-bottom"><div className="learning-card"><div className="learning-icon"><Sparkles size={15}/></div><div><strong>Made for exploring</strong><span>Try a request against your local demo API.</span></div><button aria-label="Dismiss tip" onClick={(e) => (e.currentTarget.parentElement!.style.display = 'none')}><X size={14}/></button></div><div className="sidebar-footer"><span><ShieldCheck size={14}/> Runs on your machine</span><button onClick={() => setToast('Apiary v1.0.0')}><MoreHorizontal size={17}/></button></div></div>
      </aside>

      <main className="main-content">
        <div className="breadcrumbs"><span>Getting started</span><span className="crumb-slash">/</span><span className="crumb-current">{selected.name}</span><button className="icon-button tiny" aria-label="Request options" onClick={() => setToast('Request options')}><MoreHorizontal size={17}/></button><div className="breadcrumb-spacer"/><span className="saved-label"><Check size={13}/> All changes saved</span></div>
        <section className="request-panel">
          <div className="request-title-row"><div><div className="eyebrow">REQUEST BUILDER <span>•</span> DEMO SERVICE</div><input className="request-title" aria-label="Request name" value={selected.name} onChange={(e) => update({name: e.target.value})}/></div><button className="quiet-button" onClick={() => {setResponse(null); setToast('Request reset')}}><RotateCcw size={14}/> Reset</button></div>
          <div className="url-composer"><label className="method-select-wrap"><select className={`method-select ${methodClass[selected.method]}`} aria-label="HTTP method" value={selected.method} onChange={(e) => {update({method: e.target.value as HttpMethod}); setActiveTab(e.target.value === 'GET' || e.target.value === 'DELETE' ? 'Headers' : 'Body')}}>{methods.map((method) => <option key={method}>{method}</option>)}</select><ChevronDown size={13}/></label><div className="url-prefix">{window.location.host}</div><input className="url-input" aria-label="Local API route" value={selected.path} onChange={(e) => update({path: e.target.value})} spellCheck={false}/><button className="send-button" disabled={sending} onClick={sendRequest}>{sending ? <span className="spinner"/> : <Send size={15}/>}<span>{sending ? 'Sending' : 'Send'}</span><kbd>⌘ ↵</kbd></button></div>
          <div className="request-subnote"><span className="green-pulse"/> Requests stay within this demo service; only fixed /api/demo routes are accepted.<button onClick={() => setToast('Only /api/demo/* endpoints are accepted by this workspace')}>Learn more</button></div>
          <div className="editor-tabs" role="tablist">{(['Params', 'Headers', 'Body', 'Auth'] as const).map((tab) => <button key={tab} className={activeTab === tab ? 'active' : ''} role="tab" aria-selected={activeTab === tab} onClick={() => setActiveTab(tab)}>{tab}{tab === 'Headers' && <span className="tab-count">{selected.headers.filter((h) => h.enabled && h.key).length}</span>}{tab === 'Body' && selected.body.trim() && <span className="tab-indicator"/>}</button>)}</div>
          <div className="editor-area">
            {activeTab === 'Headers' && <div className="headers-editor"><div className="editor-caption"><span>KEY</span><span>VALUE</span><span/></div>{selected.headers.map((header) => <div className="header-row" key={header.id}><input type="checkbox" checked={header.enabled} aria-label={`Enable ${header.key || 'header'}`} onChange={(e) => updateHeader(header.id, {enabled:e.target.checked})}/><input className="header-key" placeholder="Header name" value={header.key} onChange={(e) => updateHeader(header.id, {key:e.target.value})}/><input className="header-value" placeholder="Value" value={header.value} onChange={(e) => updateHeader(header.id, {value:e.target.value})}/><button className="icon-button tiny delete-header" aria-label="Remove header" onClick={() => update({headers:selected.headers.filter((h) => h.id !== header.id)})}><X size={14}/></button></div>)}<button className="add-row" onClick={() => update({headers:[...selected.headers, newHeader()]})}><Plus size={14}/>Add header</button></div>}
            {activeTab === 'Body' && <div className="code-editor"><div className="code-gutter">{(selected.body || '').split('\n').map((_, i) => <span key={i}>{i + 1}</span>)}</div><textarea aria-label="JSON request body" spellCheck={false} placeholder="Add a JSON body…" value={selected.body} onChange={(e) => update({body:e.target.value})}/><div className="editor-language"><Braces size={12}/> JSON</div></div>}
            {activeTab === 'Params' && <div className="params-empty"><div className="empty-table-icon"><Code2 size={18}/></div><div><strong>No query parameters</strong><span>Demo routes accept parameters in their path. Add ?key=value to the local route when supported.</span></div></div>}
            {activeTab === 'Auth' && <div className="auth-panel"><div className="auth-icon"><KeyRound size={17}/></div><div className="auth-copy"><strong>Bearer token</strong><span>Local demo auth is available on <code>/api/demo/profile</code>.</span></div><div className="auth-token"><span>DEMO TOKEN</span><code>demo-token</code><button onClick={() => copy('demo-token')} aria-label="Copy demo token"><Copy size={14}/></button></div></div>}
          </div>
          <div className="request-footer"><span><LockIcon/> Local sandbox</span><span>Content type <strong>application/json</strong></span><button onClick={() => setToast('This collection is stored in your browser')}>Save request</button></div>
        </section>

        <section className="response-panel">
          <div className="response-head"><div className="response-title"><div className="response-glyph"><Activity size={16}/></div><h2>Response</h2>{response && <span className={`status-chip ${response.status >= 200 && response.status < 400 ? 'success' : 'error'}`}><i/>{response.status || 'ERR'} {response.status ? response.statusText : 'Network error'}</span>}</div>{response && <div className="response-metrics"><span><Clock3 size={13}/>{response.duration} ms</span><span><FileJson2 size={13}/>{formatBytes(response.size)}</span><button className="icon-button tiny" aria-label="Copy response" onClick={() => copy(response.body)}><Copy size={14}/></button></div>}</div>
          {!response ? <div className="response-placeholder"><div className="response-illustration"><div className="illustration-spark">✳</div><div className="illustration-card card-back"/><div className="illustration-card card-front"><div/><div/><div/></div><div className="illustration-dot dot-one"/><div className="illustration-dot dot-two"/></div><strong>Ready when you are</strong><span>Send a request to inspect the response.</span><div className="shortcut-hint"><kbd>⌘</kbd><kbd>↵</kbd><span>to send</span></div></div> : <><div className="response-tabs"><div>{(['Pretty', 'Raw', 'Preview'] as const).map((tab) => <button key={tab} className={responseView === tab ? 'active' : ''} onClick={() => setResponseView(tab)}>{tab}{tab === 'Pretty' && <span className="json-chip">JSON</span>}</button>)}</div><button className="icon-button tiny" onClick={() => copy(response.body)} aria-label="Copy response body"><Copy size={14}/></button></div>{responseView === 'Preview' ? <div className="preview-table"><div className="preview-label">RESPONSE HEADERS</div>{Object.entries(response.headers).map(([key, value]) => <div className="preview-row" key={key}><code>{key}</code><span>{value}</span></div>)}{!Object.keys(response.headers).length && <span className="muted">No response headers available.</span>}</div> : <div className="response-code"><div className="response-gutter">{response.body.split('\n').map((_, index) => <span key={index}>{index + 1}</span>)}</div><pre>{responseView === 'Pretty' ? prettyBody(response.body) : response.body}</pre></div>}</>}
        </section>
        <footer className="main-footer"><span><span className="footer-led"/>Demo API <code>v1.4</code></span><span>Powered by the local Apiary server</span><button onClick={() => setToast('Apiary API Playground · MIT License')}>Documentation <ArrowUpFromLine size={12}/></button></footer>
      </main>
      <aside className="right-rail"><button className="rail-item active" aria-label="Request panel"><Braces size={17}/></button><button className="rail-item" aria-label="Environment" onClick={() => setToast('Local Demo environment is active')}><Globe2 size={17}/></button><button className="rail-item" aria-label="API documentation" onClick={() => setToast('See docs/ARCHITECTURE.md in this project')}><FileJson2 size={17}/></button><div className="rail-spacer"/><button className="rail-item" aria-label="Keyboard shortcuts" onClick={() => setToast('Shortcut: Ctrl/⌘ + Enter sends the current request')}><Command size={17}/></button></aside>
    </div>
    <div className="bottom-toolbar"><button onClick={exportCollection}><ArrowDownToLine size={14}/>Export</button><button onClick={() => setImportOpen(true)}><ArrowUpFromLine size={14}/>Import</button><div className="toolbar-spacer"/><span><span/> Local workspace</span><button aria-label="Clear history" onClick={() => {setHistory([]);setToast('Request history cleared')}}><Trash2 size={14}/></button></div>
    {toast && <div className="toast" role="status"><Check size={15}/>{toast}</div>}
    {importOpen && <div className="modal-backdrop" onClick={() => setImportOpen(false)}><div className="import-modal" role="dialog" aria-modal="true" aria-labelledby="import-title" onClick={(e) => e.stopPropagation()}><div className="modal-top"><div className="modal-icon"><FileJson2 size={18}/></div><button className="icon-button" aria-label="Close" onClick={() => setImportOpen(false)}><X size={17}/></button></div><h2 id="import-title">Import a collection</h2><p>Paste an Apiary collection JSON file. Imported routes are limited to the local demo API.</p><textarea value={importText} onChange={(e) => setImportText(e.target.value)} placeholder={'{\n  "requests": [...]\n}'} spellCheck={false}/><div className="modal-actions"><button className="quiet-button" onClick={() => setImportOpen(false)}>Cancel</button><button className="primary-button" onClick={importCollection}><ArrowUpFromLine size={14}/>Import collection</button></div></div></div>}
  </div>
}

function formatBytes(size: number) { return size < 1024 ? `${size} B` : `${(size / 1024).toFixed(1)} KB` }
function prettyBody(body: string) { try { return JSON.stringify(JSON.parse(body), null, 2) } catch { return body } }
function LockIcon() { return <ShieldCheck size={13}/> }

export default App

