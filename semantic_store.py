from __future__ import annotations

import io
import json
import os
import re
import threading
import time
import uuid
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Tuple

import numpy as np

try:
    import faiss  # type: ignore
except Exception:  # noqa: BLE001
    faiss = None


class SemanticSearchError(RuntimeError):
    """Raised when semantic index operations fail."""


class TextExtractorError(RuntimeError):
    """Raised when a document cannot be parsed into text."""


def _clean_whitespace(text: str) -> str:
    """Normalize whitespace without destroying paragraph structure."""
    normalized = text.replace("\r\n", "\n").replace("\r", "\n")
    normalized = re.sub(r"\n{3,}", "\n\n", normalized)
    normalized = re.sub(r"[ \t]+", " ", normalized)
    return normalized.strip()


def chunk_text(text: str, chunk_size: int = 1200, overlap: int = 200) -> List[str]:
    """Split text into overlapping character windows."""
    cleaned = _clean_whitespace(text)
    if not cleaned:
        return []
    if len(cleaned) <= chunk_size:
        return [cleaned]
    chunks: List[str] = []
    start = 0
    length = len(cleaned)
    overlap = max(0, min(overlap, chunk_size // 2))
    while start < length:
        end = min(length, start + chunk_size)
        chunk = cleaned[start:end]
        # Try to end on a sentence boundary for readability
        if end < length:
            boundary = chunk.rfind(". ")
            if boundary != -1 and boundary > len(chunk) * 0.5:
                end = start + boundary + 1
                chunk = cleaned[start:end]
        chunks.append(chunk.strip())
        if end >= length:
            break
        start = max(end - overlap, 0)
        if start == end:  # avoid infinite loop when overlap is zero
            start = end
    return [c for c in chunks if c]


def _read_pdf(data: bytes) -> str:
    from pypdf import PdfReader  # type: ignore

    reader = PdfReader(io.BytesIO(data))
    pages: List[str] = []
    for page in reader.pages:
        try:
            content = page.extract_text() or ""
        except Exception as exc:  # noqa: BLE001
            raise TextExtractorError(f"Failed to parse PDF: {exc}") from exc
        if content:
            pages.append(content)
    return "\n\n".join(pages).strip()


def _read_docx(data: bytes) -> str:
    from docx import Document  # type: ignore

    doc = Document(io.BytesIO(data))
    paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
    return "\n\n".join(paragraphs).strip()


def _read_pptx(data: bytes) -> str:
    from pptx import Presentation  # type: ignore

    prs = Presentation(io.BytesIO(data))
    slides: List[str] = []
    for slide in prs.slides:
        texts: List[str] = []
        for shape in slide.shapes:
            if hasattr(shape, "text") and shape.text:
                texts.append(shape.text)
        if texts:
            slides.append("\n".join(texts))
    return "\n\n".join(slides).strip()


def _read_html(data: bytes) -> str:
    from bs4 import BeautifulSoup  # type: ignore

    soup = BeautifulSoup(data, "html.parser")
    return soup.get_text(separator="\n").strip()


def _read_csv(data: bytes) -> str:
    import csv

    stream = io.StringIO(data.decode("utf-8", errors="ignore"))
    reader = csv.reader(stream)
    rows = [", ".join(cell.strip() for cell in row if cell.strip()) for row in reader]
    return "\n".join(row for row in rows if row).strip()


def detect_text(data: bytes, filename: str, content_type: Optional[str]) -> str:
    """Best-effort text extraction for supported formats."""
    ext = (Path(filename).suffix or "").lower()
    ctype = (content_type or "").lower()
    try:
        if ext in {".txt", ".md", ".markdown", ".json"} or ctype.startswith("text/"):
            return data.decode("utf-8", errors="ignore")
        if ext == ".pdf" or "pdf" in ctype:
            return _read_pdf(data)
        if ext in {".docx"} or "wordprocessingml" in ctype:
            return _read_docx(data)
        if ext in {".pptx"} or "presentationml" in ctype:
            return _read_pptx(data)
        if ext in {".html", ".htm"} or "html" in ctype:
            return _read_html(data)
        if ext in {".csv"} or ctype.endswith("csv"):
            return _read_csv(data)
    except TextExtractorError:
        raise
    except Exception as exc:  # noqa: BLE001
        raise TextExtractorError(f"Unable to parse {filename}: {exc}") from exc

    # Fallback: try UTF-8 decode
    try:
        return data.decode("utf-8")
    except UnicodeDecodeError:
        return data.decode("utf-8", errors="ignore")


def _sanitize_tags(tags: Optional[Sequence[str]]) -> List[str]:
    sanitized: List[str] = []
    if not tags:
        return sanitized
    seen = set()
    for raw in tags:
        tag = (raw or "").strip().lower()
        if tag and tag not in seen:
            seen.add(tag)
            sanitized.append(tag)
    return sanitized


def _estimate_tokens(text: str) -> int:
    return max(1, len(text) // 4)


def _uuid_int() -> int:
    return uuid.uuid4().int & ((1 << 63) - 1)


def _coerce_list(value: Any) -> List[str]:
    if not value:
        return []
    if isinstance(value, str):
        return [value.strip()]
    if isinstance(value, Sequence):
        cleaned = []
        for item in value:
            if isinstance(item, str):
                trimmed = item.strip()
                if trimmed:
                    cleaned.append(trimmed)
        return cleaned
    return []


@dataclass
class DocumentRecord:
    doc_id: str
    title: str
    source_filename: str
    content_type: str
    tags: List[str]
    chunk_count: int
    created_at: float
    last_updated: float
    summary: str
    description: Optional[str] = None
    uploader: Optional[str] = None
    bytes: Optional[int] = None
    metadata: Dict[str, Any] = field(default_factory=dict)


class SemanticStore:
    """Persistent FAISS-backed embedding store with Azure OpenAI embeddings."""

    def __init__(
        self,
        data_dir: Path,
        *,
        azure_endpoint: Optional[str],
        azure_api_key: Optional[str],
        azure_api_version: str = "2024-02-01",
        embeddings_deployment: Optional[str],
        chunk_size: Optional[int] = None,
        chunk_overlap: Optional[int] = None,
        default_top_k: Optional[int] = None,
    ) -> None:
        self.data_dir = data_dir
        self.data_dir.mkdir(parents=True, exist_ok=True)
        self.meta_path = self.data_dir / "metadata.json"
        self.index_path = self.data_dir / "faiss.index"
        self.azure_endpoint = (azure_endpoint or "").rstrip("/")
        self.azure_api_key = azure_api_key or ""
        self.azure_api_version = azure_api_version
        self.embeddings_deployment = embeddings_deployment or ""
        self.chunk_size = int(chunk_size or os.getenv("KNOWLEDGE_CHUNK_SIZE") or 1200)
        self.chunk_overlap = int(chunk_overlap or os.getenv("KNOWLEDGE_CHUNK_OVERLAP") or 200)
        self.default_top_k = int(default_top_k or os.getenv("KNOWLEDGE_TOP_K") or 4)
        self.embed_batch = int(os.getenv("KNOWLEDGE_EMBED_BATCH") or 16)
        self.embed_timeout = float(os.getenv("KNOWLEDGE_EMBED_TIMEOUT") or 40.0)
        self._index: Optional[Any] = None
        self._dim: Optional[int] = None
        self._chunks: List[Dict[str, Any]] = []
        self._docs: Dict[str, DocumentRecord] = {}
        self._id_lookup: Dict[int, Dict[str, Any]] = {}
        self._lock = threading.RLock()
        self._load_state()

    # ------------------------------------------------------------------ #
    # Persistence helpers
    # ------------------------------------------------------------------ #
    def _load_state(self) -> None:
        if self.meta_path.exists():
            try:
                payload = json.loads(self.meta_path.read_text(encoding="utf-8"))
            except Exception as exc:  # noqa: BLE001
                raise SemanticSearchError(f"Failed to load semantic metadata: {exc}") from exc
            self._dim = payload.get("dim")
            for doc in payload.get("documents", []):
                record = DocumentRecord(**doc)
                self._docs[record.doc_id] = record
            for chunk in payload.get("chunks", []):
                self._chunks.append(chunk)
                if "vector_id" in chunk:
                    self._id_lookup[int(chunk["vector_id"])] = chunk
        if self.index_path.exists() and faiss:
            try:
                self._index = faiss.read_index(str(self.index_path))
            except Exception as exc:  # noqa: BLE001
                raise SemanticSearchError(f"Failed to load FAISS index: {exc}") from exc
        elif self._dim and faiss:
            self._index = self._create_index(self._dim)

    def _persist(self) -> None:
        payload = {
            "dim": self._dim,
            "documents": [vars(doc) for doc in self._docs.values()],
            "chunks": self._chunks,
        }
        tmp_meta = self.meta_path.with_suffix(".tmp")
        tmp_meta.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
        tmp_meta.replace(self.meta_path)
        if self._index is not None and faiss:
            faiss.write_index(self._index, str(self.index_path))

    def _create_index(self, dim: int) -> Any:
        if not faiss:
            raise SemanticSearchError("faiss-cpu is not installed.")
        base = faiss.IndexFlatIP(dim)
        return faiss.IndexIDMap2(base)

    def _ensure_index(self, dim: int) -> None:
        if self._index is None:
            self._index = self._create_index(dim)
            self._dim = dim
        elif self._dim is None:
            self._dim = dim
        elif self._dim != dim:
            raise SemanticSearchError(
                f"Embedding dimension mismatch. Existing index={self._dim}, new vectors={dim}."
            )

    # ------------------------------------------------------------------ #
    # Public API
    # ------------------------------------------------------------------ #
    @property
    def is_ready(self) -> bool:
        return bool(faiss and self._index is not None)

    @property
    def can_embed(self) -> bool:
        return bool(self.azure_endpoint and self.azure_api_key and self.embeddings_deployment)

    def stats(self) -> Dict[str, Any]:
        docs = len(self._docs)
        chunks = len(self._chunks)
        latest = max((doc.last_updated for doc in self._docs.values()), default=None)
        return {
            "documents": docs,
            "chunks": chunks,
            "last_updated": latest,
            "chunk_size": self.chunk_size,
        }

    def list_documents(self, limit: Optional[int] = None) -> List[Dict[str, Any]]:
        records = sorted(self._docs.values(), key=lambda doc: doc.last_updated, reverse=True)
        if limit is not None:
            records = records[:limit]
        return [vars(doc) for doc in records]

    def get_document(self, doc_id: str) -> Optional[Dict[str, Any]]:
        doc = self._docs.get(doc_id)
        return vars(doc) if doc else None

    def delete_document(self, doc_id: str) -> None:
        if not doc_id:
            raise SemanticSearchError("doc_id is required.")
        with self._lock:
            if doc_id not in self._docs:
                raise SemanticSearchError("Document not found.")
            target_chunks = [chunk for chunk in self._chunks if chunk.get("doc_id") == doc_id]
            if self._index and target_chunks:
                ids = np.array([chunk["vector_id"] for chunk in target_chunks], dtype="int64")
                try:
                    self._index.remove_ids(ids)
                except Exception:
                    # Best effort; continue cleanup
                    pass
            self._chunks = [chunk for chunk in self._chunks if chunk.get("doc_id") != doc_id]
            for chunk in target_chunks:
                self._id_lookup.pop(int(chunk.get("vector_id")), None)
            self._docs.pop(doc_id, None)
            self._persist()

    def ingest_document(
        self,
        *,
        text: str,
        title: str,
        source_filename: str,
        content_type: str,
        tags: Optional[Sequence[str]] = None,
        metadata: Optional[Dict[str, Any]] = None,
        doc_id: Optional[str] = None,
        description: Optional[str] = None,
        uploader: Optional[str] = None,
        bytes_length: Optional[int] = None,
    ) -> Dict[str, Any]:
        cleaned = _clean_whitespace(text)
        if not cleaned:
            raise SemanticSearchError("Document has no textual content.")
        chunks = chunk_text(cleaned, self.chunk_size, self.chunk_overlap)
        if not chunks:
            raise SemanticSearchError("Text chunker returned no chunks.")
        embeddings = self._embed_texts(chunks)
        if not embeddings:
            raise SemanticSearchError("Embedding service returned no vectors.")
        dim = len(embeddings[0])
        with self._lock:
            self._ensure_index(dim)
            doc_id = doc_id or uuid.uuid4().hex
            existing = [chunk for chunk in self._chunks if chunk.get("doc_id") == doc_id]
            if existing and self._index:
                ids = np.array([chunk["vector_id"] for chunk in existing], dtype="int64")
                try:
                    self._index.remove_ids(ids)
                except Exception:
                    pass
                self._chunks = [chunk for chunk in self._chunks if chunk.get("doc_id") != doc_id]
                for chunk in existing:
                    self._id_lookup.pop(int(chunk["vector_id"]), None)

            now = time.time()
            doc_tags = _sanitize_tags(tags)
            meta_payload = dict(metadata or {})
            batch_vectors = np.array(embeddings, dtype="float32")
            norms = np.linalg.norm(batch_vectors, axis=1, keepdims=True)
            norms[norms == 0] = 1.0
            batch_vectors = batch_vectors / norms
            vector_ids = np.array([_uuid_int() for _ in chunks], dtype="int64")
            if self._index is None:
                raise SemanticSearchError("Semantic index is not initialized.")
            self._index.add_with_ids(batch_vectors, vector_ids)

            new_chunks: List[Dict[str, Any]] = []
            for idx, (chunk_body, vector_id) in enumerate(zip(chunks, vector_ids)):
                chunk_meta = {
                    "chunk_id": uuid.uuid4().hex,
                    "doc_id": doc_id,
                    "chunk_index": idx,
                    "text": chunk_body,
                    "vector_id": int(vector_id),
                    "created_at": now,
                    "metadata": dict(meta_payload),
                    "chars": len(chunk_body),
                    "tokens": _estimate_tokens(chunk_body),
                }
                new_chunks.append(chunk_meta)
                self._id_lookup[int(vector_id)] = chunk_meta
            self._chunks.extend(new_chunks)

            summary = cleaned[:420] + ("..." if len(cleaned) > 420 else "")
            doc_record = DocumentRecord(
                doc_id=doc_id,
                title=title or source_filename,
                source_filename=source_filename,
                content_type=content_type or "application/octet-stream",
                tags=doc_tags,
                chunk_count=len(new_chunks),
                created_at=now,
                last_updated=now,
                summary=summary,
                description=description,
                uploader=uploader,
                bytes=bytes_length,
                metadata=dict(meta_payload),
            )
            self._docs[doc_id] = doc_record
            self._persist()
            return {
                "doc": vars(doc_record),
                "chunks": len(new_chunks),
            }

    def search(
        self,
        query: str,
        *,
        top_k: Optional[int] = None,
        filters: Optional[Dict[str, Any]] = None,
    ) -> List[Dict[str, Any]]:
        query = (query or "").strip()
        if not query:
            return []
        if not self._chunks or self._index is None:
            return []
        embedding = self._embed_texts([query])[0]
        vector = np.array([embedding], dtype="float32")
        norms = np.linalg.norm(vector, axis=1, keepdims=True)
        norms[norms == 0] = 1.0
        vector = vector / norms
        limit = int(top_k or self.default_top_k)
        # Fetch extra hits to allow filtering without re-querying
        fetch = min(len(self._chunks), limit * 3)
        distances, ids = self._index.search(vector, fetch)
        matches: List[Dict[str, Any]] = []
        doc_filters = set(_coerce_list(filters.get("doc_ids")) if filters else [])
        tag_filters = set(_sanitize_tags(_coerce_list(filters.get("tags")) if filters else []))
        content_filters = set(_coerce_list(filters.get("content_types")) if filters else [])

        for score, vector_id in zip(distances[0], ids[0]):
            if vector_id == -1:
                continue
            chunk = self._id_lookup.get(int(vector_id))
            if not chunk:
                continue
            doc = self._docs.get(chunk["doc_id"])
            if not doc:
                continue
            if doc_filters and doc.doc_id not in doc_filters:
                continue
            if tag_filters and not (tag_filters & set(doc.tags)):
                continue
            if content_filters and doc.content_type not in content_filters:
                continue
            cosine = float(score)
            confidence = max(0.0, min(1.0, (cosine + 1.0) / 2.0))
            matches.append(
                {
                    "chunk_id": chunk["chunk_id"],
                    "doc_id": doc.doc_id,
                    "chunk_index": chunk["chunk_index"],
                    "text": chunk["text"],
                    "score": confidence,
                    "raw_score": cosine,
                    "title": doc.title,
                    "tags": doc.tags,
                    "source_filename": doc.source_filename,
                    "content_type": doc.content_type,
                    "metadata": chunk.get("metadata", {}),
                    "created_at": chunk.get("created_at"),
                    "tokens": chunk.get("tokens"),
                }
            )
            if len(matches) >= limit:
                break
        return matches

    def get_document_text(self, doc_id: str) -> str:
        doc_id = (doc_id or "").strip()
        if not doc_id:
            raise SemanticSearchError("doc_id is required.")
        with self._lock:
            doc = self._docs.get(doc_id)
            if not doc:
                raise SemanticSearchError(f"Document {doc_id} not found.")
            chunks = sorted(
                (chunk for chunk in self._chunks if chunk.get("doc_id") == doc_id),
                key=lambda c: c.get("chunk_index", 0),
            )
            text_parts = [chunk.get("text", "") for chunk in chunks]
            return "\n\n".join(part for part in text_parts if part)

    def update_document_text(self, doc_id: str, text: str) -> Dict[str, Any]:
        doc_id = (doc_id or "").strip()
        if not doc_id:
            raise SemanticSearchError("doc_id is required to update content.")
        cleaned = _clean_whitespace(text)
        if not cleaned:
            raise SemanticSearchError("Updated content is empty.")
        with self._lock:
            record = self._docs.get(doc_id)
            if not record:
                raise SemanticSearchError(f"Document {doc_id} not found.")
        # Reuse existing metadata when re-ingesting
        result = self.ingest_document(
            text=cleaned,
            title=record.title,
            source_filename=record.source_filename,
            content_type=record.content_type,
            tags=record.tags,
            metadata=record.metadata,
            doc_id=doc_id,
            description=record.description,
            uploader=record.uploader,
            bytes_length=len(cleaned.encode("utf-8")),
        )
        return result.get("doc") or vars(self._docs[doc_id])

    def update_document_metadata(
        self,
        doc_id: str,
        *,
        title: Optional[str] = None,
        description: Optional[str] = None,
        tags: Optional[Sequence[str]] = None,
        uploader: Optional[str] = None,
        source_filename: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        doc_id = (doc_id or "").strip()
        if not doc_id:
            raise SemanticSearchError("doc_id is required to update a document.")
        with self._lock:
            record = self._docs.get(doc_id)
            if not record:
                raise SemanticSearchError(f"Document {doc_id} not found.")
            if title is not None and title.strip():
                record.title = title.strip()
            if description is not None:
                record.description = description.strip() or None
            if tags is not None:
                record.tags = _sanitize_tags(tags)
            if uploader is not None:
                record.uploader = uploader.strip() or None
            if source_filename is not None and source_filename.strip():
                record.source_filename = source_filename.strip()
            if metadata is not None and isinstance(metadata, dict):
                record.metadata = dict(metadata)
            record.last_updated = time.time()
            self._docs[doc_id] = record
            self._persist()
            return vars(record)

    # ------------------------------------------------------------------ #
    # Embedding plumbing
    # ------------------------------------------------------------------ #
    def _embed_texts(self, texts: Sequence[str]) -> List[List[float]]:
        if not self.can_embed:
            raise SemanticSearchError("Azure OpenAI embeddings are not configured.")
        import urllib.error
        import urllib.request

        url = (
            f"{self.azure_endpoint}/openai/deployments/"
            f"{self.embeddings_deployment}/embeddings?api-version={self.azure_api_version}"
        )
        vectors: List[List[float]] = []
        batch_size = max(1, self.embed_batch)
        for start in range(0, len(texts), batch_size):
            batch = [text[:6000] for text in texts[start : start + batch_size]]
            payload = json.dumps({"input": batch}).encode("utf-8")
            req = urllib.request.Request(
                url=url,
                data=payload,
                headers={
                    "Content-Type": "application/json",
                    "api-key": self.azure_api_key,
                },
                method="POST",
            )
            try:
                with urllib.request.urlopen(req, timeout=self.embed_timeout) as resp:
                    result = json.loads(resp.read().decode("utf-8"))
            except urllib.error.HTTPError as http_err:  # pragma: no cover - network errors
                body = http_err.read().decode("utf-8", errors="ignore")
                raise SemanticSearchError(f"Azure embeddings HTTP {http_err.code}: {body or http_err.reason}") from http_err
            except Exception as exc:  # noqa: BLE001
                raise SemanticSearchError(f"Azure embeddings call failed: {exc}") from exc
            entries = result.get("data") or []
            if not entries:
                raise SemanticSearchError("Azure embeddings returned no results.")
            vectors.extend(entry.get("embedding") for entry in entries if entry.get("embedding"))
        return vectors


__all__ = [
    "SemanticStore",
    "SemanticSearchError",
    "TextExtractorError",
    "detect_text",
    "chunk_text",
]
