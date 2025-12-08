"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type KnowledgeDoc = {
  doc_id: string;
  title: string;
  tags: string[];
  summary: string;
  description?: string;
  chunk_count: number;
  content_type: string;
  source_filename: string;
  created_at?: number;
  last_updated?: number;
  uploader?: string;
  bytes?: number;
};

type KnowledgeStats = {
  documents: number;
  chunks: number;
  last_updated?: number;
  chunk_size: number;
};

type ChunkMatch = {
  chunk_id: string;
  doc_id: string;
  chunk_index: number;
  text: string;
  score: number;
  title: string;
  tags: string[];
  source_filename: string;
  content_type: string;
  metadata?: Record<string, unknown>;
  created_at?: number;
};

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE?.replace(/\/$/, "") || "/api/orchestrator";
const STORAGE_KEY = "multi-knowledge-admin-token";

export default function KnowledgeAdmin() {
  const [docs, setDocs] = useState<KnowledgeDoc[]>([]);
  const [stats, setStats] = useState<KnowledgeStats | null>(null);
  const [matches, setMatches] = useState<ChunkMatch[]>([]);
  const [query, setQuery] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [docFilter, setDocFilter] = useState("");
  const [topK, setTopK] = useState(4);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [tags, setTags] = useState("");
  const [description, setDescription] = useState("");
  const [docId, setDocId] = useState("");
  const [uploader, setUploader] = useState("");
  const [adminToken, setAdminToken] = useState("");
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [searching, setSearching] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [expandedDocId, setExpandedDocId] = useState<string | null>(null);
  const [viewingDoc, setViewingDoc] = useState<KnowledgeDoc | null>(null);
  const [editingDoc, setEditingDoc] = useState<KnowledgeDoc | null>(null);
  const [contentCache, setContentCache] = useState<Record<string, string>>({});
  const [contentLoading, setContentLoading] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editTags, setEditTags] = useState("");
  const [editUploader, setEditUploader] = useState("");
  const [editSource, setEditSource] = useState("");
  const [editContent, setEditContent] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const cached = window.localStorage.getItem(STORAGE_KEY) || "";
    setAdminToken(cached);
  }, []);

  useEffect(() => {
    if (adminToken) {
      window.localStorage.setItem(STORAGE_KEY, adminToken);
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }, [adminToken]);

  const authHeaders = useMemo(() => {
    const headers = new Headers();
    if (adminToken.trim()) {
      headers.set("X-Admin-Token", adminToken.trim());
    }
    return headers;
  }, [adminToken]);

  const fetchDocs = useCallback(async () => {
    if (!adminToken.trim()) {
      setError("Enter your admin token to continue.");
      return;
    }
    setLoadingDocs(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE}/knowledge`, {
        method: "GET",
        headers: authHeaders,
        cache: "no-store"
      });
      const payload = await response.json();
      if (!response.ok || payload.success === false) {
        throw new Error(payload.error || "Unable to load documents");
      }
      setDocs(Array.isArray(payload.documents) ? payload.documents : []);
      setStats(payload.stats || null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to load documents";
      setError(message);
    } finally {
      setLoadingDocs(false);
    }
  }, [adminToken, authHeaders]);

  useEffect(() => {
    if (adminToken.trim()) {
      fetchDocs().catch(() => {});
    }
  }, [adminToken, fetchDocs]);

  const fetchContent = useCallback(
    async (docId: string) => {
      if (!adminToken.trim()) {
        setError("Enter your admin token to continue.");
        return;
      }
      if (contentCache[docId]) {
        return;
      }
      setContentLoading(docId);
      try {
        const response = await fetch(`${API_BASE}/knowledge/content?doc_id=${encodeURIComponent(docId)}`, {
          method: "GET",
          headers: authHeaders,
          cache: "no-store",
        });
        const data = await response.json();
        if (!response.ok || data.success === false) {
          throw new Error(data.error || "Unable to load content");
        }
        setContentCache((prev) => ({ ...prev, [docId]: data.text || "" }));
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unable to load content";
        setError(message);
      } finally {
        setContentLoading(null);
      }
    },
    [API_BASE, adminToken, authHeaders, contentCache],
  );

  const deleteDoc = useCallback(
    async (docId: string) => {
      if (!adminToken.trim()) {
        setError("Enter your admin token to continue.");
        return;
      }
      if (!window.confirm("Delete this document from the semantic store? This cannot be undone.")) {
        return;
      }
      setDeletingId(docId);
      setError(null);
      try {
        const headers = new Headers(authHeaders);
        headers.set("Content-Type", "application/json");
        const response = await fetch(`${API_BASE}/knowledge/delete`, {
          method: "POST",
          headers,
          body: JSON.stringify({ doc_id: docId })
        });
        const payload = await response.json();
        if (!response.ok || payload.success === false) {
          throw new Error(payload.error || "Unable to delete document");
        }
        setStatus(`Deleted ${docId}`);
        await fetchDocs();
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unable to delete document";
        setError(message);
      } finally {
        setDeletingId(null);
      }
    },
    [API_BASE, adminToken, authHeaders, fetchDocs],
  );

  const openEdit = useCallback((doc: KnowledgeDoc) => {
    const isText = doc.content_type?.startsWith("text/") || doc.source_filename?.toLowerCase().endsWith(".txt");
    if (isText && !contentCache[doc.doc_id]) {
      fetchContent(doc.doc_id).catch(() => {});
    }
    setEditingDoc(doc);
    setEditTitle(doc.title || "");
    setEditDescription(doc.description || "");
    setEditTags(doc.tags?.join(", ") || "");
    setEditUploader(doc.uploader || "");
    setEditSource(doc.source_filename || "");
    setEditContent(isText ? contentCache[doc.doc_id] || "" : "");
  }, [contentCache, fetchContent]);

  // Sync content into editor when cache updates
  useEffect(() => {
    if (editingDoc && (editingDoc.content_type?.startsWith("text/") || editingDoc.source_filename?.toLowerCase().endsWith(".txt"))) {
      const cached = contentCache[editingDoc.doc_id];
      if (cached !== undefined) {
        setEditContent(cached);
      }
    }
  }, [contentCache, editingDoc]);

  // Load full content when viewing modal opens
  useEffect(() => {
    if (viewingDoc && !contentCache[viewingDoc.doc_id]) {
      fetchContent(viewingDoc.doc_id).catch(() => {});
    }
  }, [contentCache, fetchContent, viewingDoc]);

  const closeEdit = useCallback(() => {
    setEditingDoc(null);
    setSavingEdit(false);
  }, []);

  const parseTags = useCallback((value: string) => {
    return value
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
  }, []);

  const handleSaveEdit = useCallback(async () => {
    if (!editingDoc) return;
    const isText = editingDoc.content_type?.startsWith("text/") || editingDoc.source_filename?.toLowerCase().endsWith(".txt");
    const payload = {
      doc_id: editingDoc.doc_id,
      title: editTitle.trim(),
      description: editDescription.trim(),
      tags: parseTags(editTags),
      uploader: editUploader.trim(),
      source_filename: editSource.trim(),
    };
    setSavingEdit(true);
    setError(null);
    try {
      const headers = new Headers(authHeaders);
      headers.set("Content-Type", "application/json");
      const response = await fetch(`${API_BASE}/knowledge/update`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok || data.success === false) {
        throw new Error(data.error || "Unable to save changes");
      }
      if (isText) {
        const contentResp = await fetch(`${API_BASE}/knowledge/update_content`, {
          method: "POST",
          headers,
          body: JSON.stringify({ doc_id: editingDoc.doc_id, text: editContent }),
        });
        const contentData = await contentResp.json();
        if (!contentResp.ok || contentData.success === false) {
          throw new Error(contentData.error || "Unable to save content");
        }
        setContentCache((prev) => ({ ...prev, [editingDoc.doc_id]: editContent }));
      }
      setDocs((prev) =>
        prev.map((doc) => (doc.doc_id === editingDoc.doc_id ? { ...doc, ...(data.doc || payload), tags: data.doc?.tags || payload.tags } : doc))
      );
      setStatus("Document updated");
      closeEdit();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to save changes";
      setError(message);
    } finally {
      setSavingEdit(false);
    }
  }, [
    API_BASE,
    authHeaders,
    closeEdit,
    editContent,
    editDescription,
    editSource,
    editTags,
    editTitle,
    editUploader,
    editingDoc,
    parseTags,
  ]);

  const handleFileInput = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0];
    setFile(selected ?? null);
    if (selected && !title.trim()) {
      setTitle(selected.name.replace(/\.[^.]+$/, ""));
    }
  }, [title]);

  const handleUpload = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      if (!adminToken.trim()) {
        setError("Admin token required.");
        return;
      }
      if (!file) {
        setError("Select a file to ingest.");
        return;
      }
      setUploading(true);
      setError(null);
      try {
        const form = new FormData();
        form.append("file", file);
        if (title.trim()) form.append("title", title.trim());
        if (tags.trim()) form.append("tags", tags.trim());
        if (description.trim()) form.append("description", description.trim());
        if (docId.trim()) form.append("doc_id", docId.trim());
        if (uploader.trim()) form.append("uploader", uploader.trim());

        const headers = new Headers(authHeaders);
        const response = await fetch(`${API_BASE}/knowledge/upload`, {
          method: "POST",
          headers,
          body: form
        });
        const payload = await response.json();
        if (!response.ok || payload.success === false) {
          throw new Error(payload.error || "Upload failed");
        }
        setStatus(`Ingested ${payload.chunks} chunks from ${payload.doc?.title || "document"}.`);
        setTimeout(() => setStatus(null), 3200);
        setFile(null);
        setTitle("");
        setTags("");
        setDescription("");
        setDocId("");
        fetchDocs().catch(() => {});
      } catch (err) {
        const message = err instanceof Error ? err.message : "Upload failed.";
        setError(message);
      } finally {
        setUploading(false);
      }
    },
    [adminToken, authHeaders, description, docId, fetchDocs, file, tags, title, uploader]
  );

  const handleSearch = useCallback(async () => {
    if (!adminToken.trim()) {
      setError("Admin token required.");
      return;
    }
    if (!query.trim()) {
      setMatches([]);
      return;
    }
    setSearching(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set("q", query.trim());
      params.set("k", String(Math.max(1, topK)));
      if (tagFilter.trim()) params.set("tags", tagFilter.trim());
      if (docFilter.trim()) params.set("doc_id", docFilter.trim());
      const response = await fetch(`${API_BASE}/knowledge?${params.toString()}`, {
        headers: authHeaders,
        cache: "no-store"
      });
      const payload = await response.json();
      if (!response.ok || payload.success === false) {
        throw new Error(payload.error || "Search failed");
      }
      setMatches(Array.isArray(payload.matches) ? payload.matches : []);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Search failed.";
      setError(message);
    } finally {
      setSearching(false);
    }
  }, [adminToken, authHeaders, docFilter, query, tagFilter, topK]);

  const lastUpdated = useMemo(() => {
    if (!stats?.last_updated) return null;
    return new Date(stats.last_updated * 1000).toLocaleString();
  }, [stats]);

  return (
    <div className="knowledge-shell">
      <section className="knowledge-hero">
        <div className="hero-copy">
          <p className="eyebrow">Desk Procedures</p>
          <h1>Desk Procedures</h1>
          <p>Upload reference documents that the agents can recall during execution.</p>
          <label className="token-field">
            Admin token
            <input
              type="password"
              value={adminToken}
              onChange={(event) => setAdminToken(event.target.value)}
              placeholder="Paste token from ops vault"
            />
          </label>
          {error && <p className="hero-error">{error}</p>}
          {status && <p className="hero-status">{status}</p>}
        </div>
        <div className="hero-stats">
          <div className="stat-card">
            <span className="stat-label">Documents</span>
            <strong className="stat-value">{stats?.documents ?? docs.length}</strong>
            <span className="stat-sub">Tracked references</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Chunks</span>
            <strong className="stat-value">{stats?.chunks ?? 0}</strong>
            <span className="stat-sub">{stats ? `~${stats.chunk_size} chars` : "auto chunking"}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Last refresh</span>
            <strong className="stat-value">
              {lastUpdated || (docs.length ? "moments ago" : "—")}
            </strong>
            <span className="stat-sub">UTC timestamp</span>
          </div>
        </div>
      </section>

      <section className="knowledge-grid">
        <article className="knowledge-card upload-card">
          <header>
            <div>
              <p className="eyebrow">Ingestion</p>
              <h2>Drop in any format</h2>
              <p>PDF, DOCX, PPTX, Markdown, CSV, HTML, TXT — we auto-extract the text and embed it.</p>
            </div>
          </header>
          <form onSubmit={handleUpload} className="upload-form">
            <label className={`drop-zone ${file ? "has-file" : ""}`}>
              <input type="file" hidden onChange={handleFileInput} />
              {file ? (
                <>
                  <strong>{file.name}</strong>
                  <span>{(file.size / 1024 / 1024).toFixed(2)} MB</span>
                  <button type="button" onClick={() => setFile(null)}>
                    Clear
                  </button>
                </>
              ) : (
                <>
                  <strong>Click to browse</strong>
                  <span>or drag & drop a document</span>
                </>
              )}
            </label>
            <div className="form-row">
              <label>
                Display name
                <input
                  type="text"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Grid stability SOP"
                />
              </label>
              <label>
                Optional doc ID
                <input
                  type="text"
                  value={docId}
                  onChange={(event) => setDocId(event.target.value)}
                  placeholder="stable-grid-sop"
                />
              </label>
            </div>
            <div className="form-row">
              <label>
                Tags
                <input
                  type="text"
                  value={tags}
                  onChange={(event) => setTags(event.target.value)}
                  placeholder="outage, incident, sev1"
                />
              </label>
              <label>
                Uploader
                <input
                  type="text"
                  value={uploader}
                  onChange={(event) => setUploader(event.target.value)}
                  placeholder="Ops on-call"
                />
              </label>
            </div>
            <label>
              Description
              <textarea
                rows={3}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Why this document matters for agents"
              />
            </label>
            <button type="submit" disabled={uploading}>
              {uploading ? "Uploading…" : "Embed document"}
            </button>
          </form>
        </article>

        <article className="knowledge-card search-card">
          <header>
            <div>
              <p className="eyebrow">Semantic search</p>
              <h2>Preview retrieved chunks</h2>
              <p>Test the FAISS index and confirm the orchestrator will see the right snippets.</p>
            </div>
          </header>
          <div className="search-form">
            <label>
              Query
              <input
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="How do we triage a SEV-1 outage?"
              />
            </label>
            <div className="form-row">
              <label>
                Tags filter
                <input
                  type="text"
                  value={tagFilter}
                  onChange={(event) => setTagFilter(event.target.value)}
                  placeholder="outage"
                />
              </label>
              <label>
                Doc filter
                <input
                  type="text"
                  value={docFilter}
                  onChange={(event) => setDocFilter(event.target.value)}
                  placeholder="doc uuid or slug"
                />
              </label>
              <label>
                Top K
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={topK}
                  onChange={(event) => setTopK(Number(event.target.value))}
                />
              </label>
            </div>
            <div className="search-actions">
              <button type="button" onClick={handleSearch} disabled={searching}>
                {searching ? "Searching…" : "Run semantic search"}
              </button>
              <button type="button" className="ghost" onClick={() => setMatches([])}>
                Clear results
              </button>
            </div>
          </div>
          <div className="search-results">
            {matches.length === 0 && !searching && (
              <p className="empty">Run a query to preview the retrieved context.</p>
            )}
            {matches.map((match) => (
              <div key={match.chunk_id} className="match-card">
                <header>
                  <div>
                    <h3>{match.title}</h3>
                    <p>
                      Chunk {match.chunk_index + 1} · Score {(match.score * 100).toFixed(1)}%
                    </p>
                  </div>
                  <code>{match.doc_id}</code>
                </header>
                {match.tags?.length ? (
                  <div className="tag-row">
                    {match.tags.map((tag) => (
                      <span key={tag}>{tag}</span>
                    ))}
                  </div>
                ) : null}
                <p className="match-text">{match.text}</p>
                <footer>
                  <span>{match.source_filename}</span>
                  {match.created_at && (
                    <span>{new Date(match.created_at * 1000).toLocaleString()}</span>
                  )}
                </footer>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="knowledge-docs">
        <header>
          <div>
            <p className="eyebrow">Library</p>
            <h2>Documents ready for recall</h2>
            <p>Alphabetized by last update. Click a document ID to copy it into an orchestrator payload.</p>
          </div>
          <button type="button" className="refresh-pill" onClick={fetchDocs} disabled={loadingDocs}>
            {loadingDocs ? "Refreshing…" : "Refresh list"}
          </button>
        </header>
        {loadingDocs && <p className="empty">Loading documents…</p>}
        {!loadingDocs && docs.length === 0 && (
          <p className="empty">No documents yet. Upload your first reference above.</p>
        )}
        <div className="doc-grid">
          {docs.map((doc) => (
            <article key={doc.doc_id} className="doc-card">
              <header>
                <div>
                  <h3>{doc.title}</h3>
                  <p>{doc.source_filename}</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigator.clipboard.writeText(doc.doc_id)}
                  title="Copy doc id"
                >
                  {doc.doc_id}
                </button>
              </header>
              <div className="doc-actions">
                <button
                  type="button"
                  className="ghost"
                  onClick={() => {
                    setViewingDoc(doc);
                    setExpandedDocId(doc.doc_id);
                    fetchContent(doc.doc_id).catch(() => {});
                  }}
                >
                  View
                </button>
                <button
                  type="button"
                  className="ghost"
                  onClick={() => openEdit(doc)}
                  disabled={!doc.content_type?.startsWith("text/") && !doc.source_filename?.toLowerCase().endsWith(".txt")}
                  title={
                    doc.content_type?.startsWith("text/") || doc.source_filename?.toLowerCase().endsWith(".txt")
                      ? "Edit document"
                      : "Editing content allowed only for text files"
                  }
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="ghost"
                  onClick={() => deleteDoc(doc.doc_id)}
                  disabled={deletingId === doc.doc_id}
                  title="Delete from semantic store"
                >
                  {deletingId === doc.doc_id ? "Deleting…" : "Delete"}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {editingDoc && (
        <div className="modal-backdrop apple-blur">
          <div className="modal apple-card">
            <header className="modal-header">
              <div>
                <p className="eyebrow">Document</p>
                <h3>Edit document</h3>
              </div>
              <button type="button" onClick={closeEdit} className="ghost circle">
                ×
              </button>
            </header>
            <div className="modal-body">
              <label>
                Display name
                <input type="text" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
              </label>
              <label>
                Source filename
                <input type="text" value={editSource} onChange={(e) => setEditSource(e.target.value)} />
              </label>
              <label>
                Tags (comma separated)
                <input type="text" value={editTags} onChange={(e) => setEditTags(e.target.value)} />
              </label>
              <label>
                Description
                <textarea rows={3} value={editDescription} onChange={(e) => setEditDescription(e.target.value)} />
              </label>
              <label>
                Uploader
                <input type="text" value={editUploader} onChange={(e) => setEditUploader(e.target.value)} />
              </label>
              {(editingDoc.content_type?.startsWith("text/") ||
                editingDoc.source_filename?.toLowerCase().endsWith(".txt")) && (
                <label>
                  Content
                  <textarea
                    rows={10}
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    placeholder="Edit document content…"
                  />
                </label>
              )}
            </div>
            <footer className="modal-footer">
              <button type="button" className="btn" onClick={closeEdit} disabled={savingEdit}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={handleSaveEdit} disabled={savingEdit}>
                {savingEdit ? "Saving…" : "Save"}
              </button>
            </footer>
          </div>
        </div>
      )}

      {viewingDoc && (
        <div className="modal-backdrop apple-blur">
          <div className="modal apple-card">
            <header className="modal-header">
              <div>
                <p className="eyebrow">Document</p>
                <h3>{viewingDoc.title}</h3>
                <p className="muted">{viewingDoc.source_filename}</p>
              </div>
              <button type="button" onClick={() => setViewingDoc(null)} className="ghost circle">
                ×
              </button>
            </header>
            <div className="modal-body">
              {viewingDoc.description && <p className="doc-description">{viewingDoc.description}</p>}
              <p className="doc-summary">{viewingDoc.summary}</p>
              {contentLoading === viewingDoc.doc_id && <p className="doc-summary">Loading content…</p>}
              {!contentLoading && contentCache[viewingDoc.doc_id] ? (
                <div className="doc-content-card">
                  <div className="doc-content-header">
                    <span>Content</span>
                  </div>
                  <pre className="doc-content">{contentCache[viewingDoc.doc_id]}</pre>
                </div>
              ) : null}
              {!contentLoading && !contentCache[viewingDoc.doc_id] && (
                <div className="doc-content-card muted">
                  <p>Content not available yet.</p>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => fetchContent(viewingDoc.doc_id)}
                  >
                    Retry loading
                  </button>
                </div>
              )}
            <div className="doc-meta">
                <span>{viewingDoc.chunk_count} chunks</span>
                {viewingDoc.uploader && <span>By {viewingDoc.uploader}</span>}
                {viewingDoc.last_updated && (
                  <span>{new Date(viewingDoc.last_updated * 1000).toLocaleDateString()}</span>
                )}
              </div>
              {viewingDoc.tags?.length ? (
                <div className="tag-row">
                  {viewingDoc.tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
              ) : null}
            </div>
            <footer className="modal-footer">
              <button type="button" onClick={() => setViewingDoc(null)} className="btn">
                Close
              </button>
            </footer>
          </div>
        </div>
      )}

      <style jsx>{`
        .modal-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.4);
          backdrop-filter: blur(10px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 2000;
          padding: 24px;
        }
        .modal.apple-card {
          background: #fff;
          border-radius: 24px;
          box-shadow: 0 24px 80px rgba(0, 0, 0, 0.25);
          width: min(960px, 92vw);
          max-height: 90vh;
          overflow: hidden;
          display: flex;
          flex-direction: column;
        }
        .modal-header,
        .modal-footer {
          padding: 20px 24px;
          border-bottom: 1px solid #e5e7eb;
        }
        .modal-footer {
          border-top: 1px solid #e5e7eb;
          border-bottom: 0;
          display: flex;
          justify-content: flex-end;
          gap: 12px;
        }
        .modal-body {
          padding: 20px 24px;
          overflow: auto;
          max-height: 70vh;
          gap: 16px;
          display: flex;
          flex-direction: column;
        }
        .modal-body label {
          display: flex;
          flex-direction: column;
          gap: 8px;
          font-weight: 600;
          color: #0f172a;
        }
        .modal-body input,
        .modal-body textarea {
          border: 1px solid #d1d5db;
          border-radius: 10px;
          padding: 10px 12px;
          font-size: 14px;
          background: #f8fafc;
        }
        .modal-body textarea {
          resize: vertical;
        }
        .btn {
          border: 1px solid #d1d5db;
          border-radius: 12px;
          padding: 10px 16px;
          font-weight: 600;
          color: #0f172a;
          background: linear-gradient(180deg, #fff 0%, #f1f5f9 100%);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.8);
          transition: transform 0.08s ease, box-shadow 0.12s ease;
        }
        .btn:hover {
          transform: translateY(-1px);
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.12);
        }
        .btn-primary {
          background: linear-gradient(180deg, #edf2ff 0%, #dce8ff 100%);
          border-color: #c7d7ff;
          color: #0f172a;
        }
        .doc-actions {
          display: flex;
          gap: 8px;
        }
        .doc-content-card {
          background: #f8fafc;
          border: 1px solid #e5e7eb;
          border-radius: 16px;
          padding: 12px 14px;
          overflow: auto;
        }
        .doc-content {
          background: #0b162d;
          color: #e2e8f0;
          border-radius: 12px;
          padding: 12px;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
          max-height: 50vh;
          overflow: auto;
          white-space: pre-wrap;
        }
        .ghost.circle {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          display: grid;
          place-items: center;
        }
      `}</style>
    </div>
  );
}
