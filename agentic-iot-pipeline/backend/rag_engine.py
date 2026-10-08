"""
RAGuard Multi-RAG Engine
Implements dual FAISS vector databases for technical and safety retrieval.
"""
# NOTE: SSL/offline env vars are set in main.py BEFORE this file is imported.
# These imports happen after the patch, so they pick up the offline settings.
import os
import json
import numpy as np
import faiss
from sentence_transformers import SentenceTransformer
from typing import List



class RAGuardEngine:
    """
    Multi-RAG architecture with separate FAISS indices for:
    1. Technical Manuals (how to fix)
    2. Safety Protocols (is it safe)
    """

    def __init__(self, data_dir: str):
        self.data_dir = data_dir
        self.model = SentenceTransformer('all-MiniLM-L6-v2')
        self.tech_index = None
        self.safety_index = None
        self.tech_chunks = []
        self.safety_chunks = []
        self._build_indices()

    def _chunk_text(self, text: str, chunk_size: int = 300, overlap: int = 50) -> List[str]:
        """Split text into overlapping chunks."""
        words = text.split()
        chunks = []
        for i in range(0, len(words), chunk_size - overlap):
            chunk = ' '.join(words[i:i + chunk_size])
            if chunk:
                chunks.append(chunk)
        return chunks

    def _build_index(self, texts: List[str]) -> faiss.IndexFlatL2:
        """Build a FAISS flat L2 index from text chunks."""
        embeddings = self.model.encode(texts, show_progress_bar=False)
        embeddings = np.array(embeddings, dtype=np.float32)
        faiss.normalize_L2(embeddings)
        index = faiss.IndexFlatIP(embeddings.shape[1])  # Inner product for cosine sim
        index.add(embeddings)
        return index

    def _build_indices(self):
        """Load documents and build both FAISS indices."""
        # Load technical manuals
        tech_path = os.path.join(self.data_dir, 'technical_manuals.txt')
        with open(tech_path, 'r', encoding='utf-8') as f:
            tech_text = f.read()
        self.tech_chunks = self._chunk_text(tech_text)
        self.tech_index = self._build_index(self.tech_chunks)

        # Load safety protocols
        safety_path = os.path.join(self.data_dir, 'safety_protocols.txt')
        with open(safety_path, 'r', encoding='utf-8') as f:
            safety_text = f.read()
        self.safety_chunks = self._chunk_text(safety_text)
        self.safety_index = self._build_index(self.safety_chunks)

        print(f"[RAGuard] Technical index: {len(self.tech_chunks)} chunks")
        print(f"[RAGuard] Safety index: {len(self.safety_chunks)} chunks")

    def retrieve_technical(self, query: str, k: int = 3) -> List[str]:
        """Retrieve top-k technical manual chunks for the query."""
        query_emb = self.model.encode([query], show_progress_bar=False)
        query_emb = np.array(query_emb, dtype=np.float32)
        faiss.normalize_L2(query_emb)
        scores, indices = self.tech_index.search(query_emb, k)
        results = []
        for idx in indices[0]:
            if 0 <= idx < len(self.tech_chunks):
                results.append(self.tech_chunks[idx])
        return results

    def retrieve_safety(self, query: str, k: int = 3) -> List[str]:
        """Retrieve top-k safety protocol chunks for the query."""
        query_emb = self.model.encode([query], show_progress_bar=False)
        query_emb = np.array(query_emb, dtype=np.float32)
        faiss.normalize_L2(query_emb)
        scores, indices = self.safety_index.search(query_emb, k)
        results = []
        for idx in indices[0]:
            if 0 <= idx < len(self.safety_chunks):
                results.append(self.safety_chunks[idx])
        return results

    def multi_rag_query(self, anomaly_description: str) -> dict:
        """
        Perform the core Multi-RAG (RAGuard) retrieval:
        simultaneously queries BOTH indices and returns structured context.
        """
        technical_context = self.retrieve_technical(anomaly_description, k=3)
        safety_context = self.retrieve_safety(anomaly_description, k=3)

        return {
            "query": anomaly_description,
            "technical_context": technical_context,
            "safety_context": safety_context,
        }

    def rebuild_technical_index(self, text: str):
        """Rebuild the technical FAISS index from newly uploaded document text."""
        self.tech_chunks = self._chunk_text(text)
        self.tech_index = self._build_index(self.tech_chunks)
        print(f"[RAGuard] Technical index rebuilt: {len(self.tech_chunks)} chunks from uploaded doc")

    def rebuild_safety_index(self, text: str):
        """Rebuild the safety FAISS index from newly uploaded document text."""
        self.safety_chunks = self._chunk_text(text)
        self.safety_index = self._build_index(self.safety_chunks)
        print(f"[RAGuard] Safety index rebuilt: {len(self.safety_chunks)} chunks from uploaded doc")
