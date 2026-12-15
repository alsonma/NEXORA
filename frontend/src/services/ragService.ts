
import api from "./api";

// ==========================================
// DOCUMENT TYPES
// ==========================================

export interface RAGUploadedDocument {
  id: string;
  versionId: string;
  jobId: string;
  title: string;
  originalFileName: string;
  mimeType: string;
  fileSizeBytes: number;
  status: string;
  ingestionStatus: string;
  canManage?: boolean;
}

interface RAGUploadResponse {
  success: boolean;
  message: string;
  document: RAGUploadedDocument;
}

// ==========================================
// SEARCH TYPES
// ==========================================

export interface RAGSearchResult {
  documentId: string;
  documentTitle: string;
  originalFileName: string;
  versionId: string;
  versionNumber: number;
  chunkId: string;
  chunkIndex: number;
  content: string;
  pageNumber: number | null;
  sectionTitle: string | null;
  similarity: number;
}

interface RAGSearchResponse {
  success: boolean;
  count: number;
  results: RAGSearchResult[];
}

// ==========================================
// AI ANSWER TYPES
// ==========================================

export interface RAGAnswerSource {
  documentId: string;
  documentTitle: string;
  originalFileName: string;
  versionId: string;
  versionNumber: number;
  similarity: number;
  chunkId: string;
  pageNumber: number | null;
  sectionTitle: string | null;
}

export interface RAGAnswerResponse {
  success: boolean;
  message: string;
  answer: string;
  sources: RAGAnswerSource[];
  retrievedChunks: number;
}

// ==========================================
// DOCUMENT LIST TYPES
// ==========================================

interface RAGDocumentsResponse {
  success: boolean;
  count: number;
  documents: RAGUploadedDocument[];
}

// ==========================================
// DELETE TYPES
// ==========================================

export interface RAGDeleteResponse {
  success: boolean;
  message: string;
  deletedCount: number;
  deletedDocumentIds: string[];
  storageCleanupFailedIds?: string[];
}

// ==========================================
// RAG SERVICE
// ==========================================

const ragService = {

  // ========================================
  // UPLOAD DOCUMENT
  // ========================================

  uploadDocument: async (
    file: File,
    title?: string,
    description?: string
  ): Promise<RAGUploadResponse> => {
    const formData = new FormData();

    formData.append("file", file);

    if (title?.trim()) {
      formData.append("title", title.trim());
    }

    if (description?.trim()) {
      formData.append("description", description.trim());
    }

    const response = await api.post<RAGUploadResponse>(
      "/v1/rag/documents/upload",
      formData,
      {
        headers: {
          "Content-Type": undefined
        },
        timeout: 65000
      }
    );

    return response.data;
  },

  // ========================================
  // SEARCH DOCUMENTS
  // ========================================

  searchDocuments: async (
    query: string,
    topK: number = 5
  ): Promise<RAGSearchResponse> => {
    const response = await api.post<RAGSearchResponse>(
      "/v1/rag/documents/search",
      {
        query,
        top_k: topK
      },
      {
        timeout: 65000
      }
    );

    return response.data;
  },

  // ========================================
  // GENERATE AI ANSWER
  // ========================================

  answerQuestion: async (
    query: string,
    topK: number = 5
  ): Promise<RAGAnswerResponse> => {
    const response = await api.post<RAGAnswerResponse>(
      "/v1/rag/documents/answer",
      {
        query,
        top_k: topK
      },
      {
        timeout: 185000
      }
    );

    return response.data;
  },

  // ========================================
  // GET DOCUMENTS
  // ========================================

  getDocuments: async (): Promise<RAGDocumentsResponse> => {
    const response = await api.get<RAGDocumentsResponse>(
      "/v1/rag/documents",
      {
        timeout: 30000
      }
    );

    return response.data;
  },

  // ========================================
  // BULK DELETE DOCUMENTS
  // ========================================

  deleteDocuments: async (
    documentIds: string[]
  ): Promise<RAGDeleteResponse> => {
    const response = await api.delete<RAGDeleteResponse>(
      "/v1/rag/documents",
      {
        data: {
          documentIds
        },
        timeout: 125000
      }
    );

    return response.data;
  }

};

export default ragService;
