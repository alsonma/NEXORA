
import { Navigate, useNavigate } from "react-router-dom";
import { usePermissions } from "../../context/PermissionContext";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  FileText,
  FileUp,
  Upload,
  CheckCircle,
  AlertCircle,
  Loader2,
  X,
  File,
  ArrowLeft,
  RefreshCw,
  Sparkles,
  Trash2
} from "lucide-react";

import ragService, {
  type RAGUploadedDocument,
  type RAGAnswerResponse
} from "../../services/ragService";

import "./RAGDocuments.css";

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".txt"];

// ==========================================
// DOCUMENT UPLOAD AND AI KNOWLEDGE COMPONENT
// ==========================================

const RAGDocumentsContent = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ==========================================
  // UPLOAD STATE
  // ==========================================

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ==========================================
  // DOCUMENT LIST STATE
  // ==========================================

  const [uploadedDocuments, setUploadedDocuments] = useState<
    RAGUploadedDocument[]
  >([]);

  const [documentsLoading, setDocumentsLoading] = useState(true);
  const [documentsError, setDocumentsError] = useState("");

  // ==========================================
  // BULK DELETE STATE
  // ==========================================

  const [selectedDocumentIds, setSelectedDocumentIds] = useState<string[]>([]);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [deleteSuccess, setDeleteSuccess] = useState("");

  const manageableDocuments = uploadedDocuments.filter(
    (document) => document.canManage === true
  );

  const allManageableSelected =
    manageableDocuments.length > 0 &&
    manageableDocuments.every((document) =>
      selectedDocumentIds.includes(document.id)
    );

  // ==========================================
  // AI QUESTION AND ANSWER STATE
  // ==========================================

  const [query, setQuery] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [answer, setAnswer] = useState<RAGAnswerResponse | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  // ==========================================
  // LOAD PERSISTENT DOCUMENTS
  // ==========================================

  const loadDocuments = useCallback(async () => {
    try {
      setDocumentsLoading(true);
      setDocumentsError("");

      const response = await ragService.getDocuments();
      

      if (!response.success) {
        throw new Error("Unable to load uploaded documents.");
      }

      const documents = response.documents ?? [];

      setUploadedDocuments(documents);

      // Remove selections for documents that are no longer manageable.
      setSelectedDocumentIds((previous) =>
        previous.filter((id) =>
          documents.some(
            (document) =>
              document.id === id && document.canManage === true
          )
        )
      );
    } catch (err: unknown) {
      const error = err as {
        response?: {
          data?: {
            message?: string;
            detail?: string;
          };
        };
        message?: string;
      };

      setDocumentsError(
        error.response?.data?.message ||
        error.response?.data?.detail ||
        error.message ||
        "Unable to load uploaded documents."
      );
    } finally {
      setDocumentsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDocuments();
  }, [loadDocuments]);

  // ==========================================
  // FILE SIZE FORMATTER
  // ==========================================

  const formatFileSize = (bytes: number) => {
    if (!bytes || bytes <= 0) {
      return "0 KB";
    }

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  // ==========================================
  // SIMILARITY FORMATTER
  // ==========================================

  const formatSimilarity = (similarity: number) => {
    return Number.isFinite(similarity)
      ? similarity.toFixed(3)
      : "N/A";
  };

  // ==========================================
  // ERROR MESSAGE HELPER
  // ==========================================

  const getErrorMessage = (err: unknown, fallback: string) => {
    const error = err as {
      response?: {
        data?: {
          details?: {
            detail?: string;
            message?: string;
          };
          detail?: string;
          message?: string;
        };
      };
      message?: string;
    };

    return (
      error.response?.data?.details?.detail ||
      error.response?.data?.details?.message ||
      error.response?.data?.detail ||
      error.response?.data?.message ||
      error.message ||
      fallback
    );
  };

  // ==========================================
  // FILE SELECTION
  // ==========================================

  const handleFileChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const selectedFile = event.target.files?.[0];

    setError("");
    setSuccess("");

    if (!selectedFile) return;

    const extension = selectedFile.name
      .toLowerCase()
      .slice(selectedFile.name.lastIndexOf("."));

    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      setError("Only PDF, DOCX and TXT files are supported.");
      event.target.value = "";
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("File size cannot exceed 20 MB.");
      event.target.value = "";
      return;
    }

    setFile(selectedFile);

    if (!title.trim()) {
      setTitle(
        selectedFile.name.replace(/\.[^/.]+$/, "")
      );
    }
  };

  // ==========================================
  // REMOVE SELECTED FILE
  // ==========================================

  const handleRemoveFile = () => {
    setFile(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // ==========================================
  // DOCUMENT UPLOAD
  // ==========================================

  const handleUpload = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!file) {
      setError("Please select a document first.");
      return;
    }

    if (!title.trim()) {
      setError("Please enter a document title.");
      return;
    }

    if (title.trim().length > 255) {
      setError("Title cannot exceed 255 characters.");
      return;
    }

    if (description.length > 10000) {
      setError("Description cannot exceed 10000 characters.");
      return;
    }

    try {
      setLoading(true);

      const response = await ragService.uploadDocument(
        file,
        title.trim(),
        description
      );

      if (!response.success || !response.document) {
        throw new Error(
          response.message || "Document upload failed."
        );
      }

      // Immediately display the uploaded document.
      setUploadedDocuments((previous) => [
        response.document,
        ...previous.filter(
          (document) => document.id !== response.document.id
        )
      ]);

      setSuccess(
        response.message || "Document uploaded successfully."
      );

      // Clear upload form.
      setFile(null);
      setTitle("");
      setDescription("");

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      // Reload the complete document list from PostgreSQL.
      await loadDocuments();

    } catch (err: unknown) {
      setError(
        getErrorMessage(err, "Unable to upload document.")
      );

      console.error("RAG upload error:", err);
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // ASK AI QUESTION
  // ==========================================

  const handleSearch = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setSearchError("");
    setAnswer(null);
    setHasSearched(false);

    if (!query.trim()) {
      setSearchError("Please enter a question.");
      return;
    }

    if (query.trim().length > 2000) {
      setSearchError("Question cannot exceed 2000 characters.");
      return;
    }

    try {
      setSearchLoading(true);

      // Generate an AI answer using retrieved company documents.
      const response = await ragService.answerQuestion(
        query.trim(),
        5
      );

      if (!response.success) {
        throw new Error(
          response.message || "AI answer generation failed."
        );
      }

      setAnswer(response);
      setHasSearched(true);

    } catch (err: unknown) {
      setSearchError(
        getErrorMessage(
          err,
          "Unable to generate an answer from company documents."
        )
      );

      console.error("RAG answer error:", err);
    } finally {
      setSearchLoading(false);
    }
  };

  // ==========================================
  // DOCUMENT STATUS DISPLAY
  // ==========================================

  const getDocumentStatus = (document: RAGUploadedDocument) => {
    return (
      document.ingestionStatus ||
      document.status ||
      "UNKNOWN"
    );
  };

  // ==========================================
  // SELECT / DESELECT DOCUMENT
  // ==========================================

  const handleDocumentSelection = (documentId: string) => {
    setSelectedDocumentIds((previous) =>
      previous.includes(documentId)
        ? previous.filter((id) => id !== documentId)
        : [...previous, documentId]
    );

    setDeleteError("");
    setDeleteSuccess("");
  };

  // ==========================================
  // SELECT ALL MANAGEABLE DOCUMENTS
  // ==========================================

  const handleSelectAll = () => {
    if (allManageableSelected) {
      setSelectedDocumentIds([]);
    } else {
      setSelectedDocumentIds(
        manageableDocuments.map((document) => document.id)
      );
    }

    setDeleteError("");
    setDeleteSuccess("");
  };

  // ==========================================
  // DELETE SELECTED DOCUMENTS
  // ==========================================

 const handleDeleteSelected = async () => {
  if (selectedDocumentIds.length === 0) {
    setDeleteError("Please select at least one document.");
    return;
  }

  const idsToDelete = manageableDocuments
    .filter((doc) => selectedDocumentIds.includes(doc.id))
    .map((doc) => doc.id);

  if (idsToDelete.length === 0) {
    setDeleteError("No valid documents selected.");
    return;
  }

  const confirmed = window.confirm(
    `Are you sure you want to permanently delete ${idsToDelete.length} document(s)? This action cannot be undone.`
  );

  if (!confirmed) return;

  try {
    setDeleteLoading(true);
    setDeleteError("");
    setDeleteSuccess("");

    const response = await ragService.deleteDocuments(idsToDelete);

    if (!response.success) {
      throw new Error(response.message || "Unable to delete documents.");
    }

    setSelectedDocumentIds([]);

    if (
      response.storageCleanupFailedIds &&
      response.storageCleanupFailedIds.length > 0
    ) {
      setDeleteError(
        `Documents deleted from the database, but storage cleanup failed for ${response.storageCleanupFailedIds.length} document(s).`
      );
    } else {
      setDeleteSuccess(
        `${response.deletedCount} document(s) deleted successfully.`
      );
    }

    await loadDocuments();
  } catch (err: any) {
    console.error("RAG document deletion error:", err);

    setDeleteError(
      err.response?.data?.message ||
      err.response?.data?.detail ||
      err.message ||
      "Unable to delete selected documents."
    );
  } finally {
    setDeleteLoading(false);
  }
};

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="rag-page">

      {/* ======================================
          HEADER
      ====================================== */}

      <div className="rag-header">
        <div>
          <button
            type="button"
            className="rag-back-button"
            onClick={() => navigate("/dashboard")}
          >
            <ArrowLeft size={17} />
            Back to Dashboard
          </button>

          <br />

          <span className="rag-eyebrow">
            AI KNOWLEDGE MANAGEMENT
          </span>

          <h1>RAG Documents</h1>

          <p>
            Upload company documents and ask questions using
            the NEXORA AI Knowledge Assistant.
          </p>
        </div>

        <div className="rag-header-icon">
          <FileText size={30} />
        </div>
      </div>

      {/* ======================================
          INFORMATION CARDS
      ====================================== */}

      <div className="rag-info-grid">

        <div className="rag-info-card">
          <div className="rag-info-icon">
            <FileUp size={22} />
          </div>

          <div>
            <h3>Document Upload</h3>
            <p>
              Upload company knowledge documents securely.
            </p>
          </div>
        </div>

        <div className="rag-info-card">
          <div className="rag-info-icon">
            <CheckCircle size={22} />
          </div>

          <div>
            <h3>Tenant Isolation</h3>
            <p>
              Documents are stored in your company's database.
            </p>
          </div>
        </div>

      </div>

      {/* ======================================
          AI KNOWLEDGE ASSISTANT
      ====================================== */}

      <section className="rag-card rag-search-card">

        <div className="rag-card-heading">
          <div>
            <h2>Ask NEXORA AI</h2>

            <p>
              Ask questions about your uploaded company documents
              and receive AI-generated answers with source references.
            </p>
          </div>

          <Sparkles size={23} />
        </div>

        <form onSubmit={handleSearch}>

          <label
            className="rag-label"
            htmlFor="rag-search-query"
          >
            Your question
          </label>

          <textarea
            id="rag-search-query"
            className="rag-textarea"
            placeholder="Example: What is the annual leave policy?"
            value={query}
            rows={3}
            maxLength={2000}
            onChange={(event) => {
              setQuery(event.target.value);
              setSearchError("");
            }}
          />

          {searchError && (
            <div className="rag-message rag-error">
              <AlertCircle size={18} />
              {searchError}
            </div>
          )}

          <button
            type="submit"
            className="rag-upload-button rag-search-button"
            disabled={searchLoading}
          >
            {searchLoading ? (
              <>
                <Loader2
                  size={19}
                  className="rag-spinner"
                />
                Generating AI answer...
              </>
            ) : (
              <>
                <Sparkles size={19} />
                Ask AI
              </>
            )}
          </button>

        </form>

        {/* ==================================
            AI ANSWER
        ================================== */}

        {hasSearched && answer && (
          <div className="rag-search-results">

            <div className="rag-results-heading">
              <h3>
                <Sparkles size={19} />
                AI Answer
              </h3>

              <span className="rag-count">
                {answer.retrievedChunks}
              </span>
            </div>

            <article className="rag-result-item">

              <div className="rag-result-top">
                <div className="rag-result-document">
                  <Sparkles size={20} />

                  <div>
                    <strong>
                      NEXORA AI Knowledge Assistant
                    </strong>

                    <span>
                      Generated from your company documents
                    </span>
                  </div>
                </div>
              </div>

              <div
                className="rag-result-content"
                style={{ whiteSpace: "pre-wrap" }}
              >
                {answer.answer}
              </div>

            </article>

            {/* ==================================
                SOURCE DOCUMENTS
            ================================== */}

            <div className="rag-results-heading">
              <h3>
                <FileText size={19} />
                Source Documents
              </h3>

              <span className="rag-count">
                {answer.sources?.length ?? 0}
              </span>
            </div>

            {!answer.sources || answer.sources.length === 0 ? (
              <div className="rag-empty">
                <FileText size={36} />

                <h3>No source documents returned</h3>

                <p>
                  The AI response did not include source references.
                </p>
              </div>
            ) : (
              <div className="rag-result-list">

                {answer.sources.map((source, index) => (
                  <article
                    className="rag-result-item"
                    key={`${source.documentId}-${source.chunkId}`}
                  >

                    <div className="rag-result-top">

                      <div className="rag-result-document">
                        <FileText size={19} />

                        <div>
                          <strong>
                            {source.documentTitle}
                          </strong>

                          <span>
                            {source.originalFileName}
                          </span>
                        </div>
                      </div>

                      <span className="rag-result-score">
                        Similarity:{" "}
                        {formatSimilarity(source.similarity)}
                      </span>

                    </div>

                    {source.sectionTitle && (
                      <h4>
                        {source.sectionTitle}
                      </h4>
                    )}

                    <div className="rag-result-meta">

                      <span>
                        Source {index + 1}
                      </span>

                      <span>
                        Version {source.versionNumber}
                      </span>

                      {source.pageNumber != null && (
                        <span>
                          Page {source.pageNumber}
                        </span>
                      )}

                    </div>

                  </article>
                ))}

              </div>
            )}

            <p className="rag-result-meta">
              Retrieved chunks: {answer.retrievedChunks}
            </p>

          </div>
        )}

      </section>

      {/* ======================================
          UPLOAD AND DOCUMENT HISTORY
      ====================================== */}

      <div className="rag-content-grid">

        {/* ==================================
            UPLOAD FORM
        ================================== */}

        <section className="rag-card">

          <div className="rag-card-heading">
            <div>
              <h2>Upload a document</h2>
              <p>Select a file and provide its details.</p>
            </div>

            <Upload size={22} />
          </div>

          <form onSubmit={handleUpload}>

            <label className="rag-label">
              Document file
            </label>

            <div
              className={`rag-dropzone ${
                file ? "rag-dropzone-selected" : ""
              }`}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" ||
                  event.key === " "
                ) {
                  event.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
            >

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt"
                hidden
                onChange={handleFileChange}
              />

              {file ? (
                <>
                  <FileText size={34} />

                  <strong>{file.name}</strong>

                  <span>
                    {formatFileSize(file.size)}
                  </span>
                </>
              ) : (
                <>
                  <Upload size={34} />

                  <strong>
                    Click to select a document
                  </strong>

                  <span>
                    PDF, DOCX or TXT · Maximum 20 MB
                  </span>
                </>
              )}

            </div>

            {file && (
              <button
                type="button"
                className="rag-remove-file"
                onClick={handleRemoveFile}
              >
                <X size={15} />
                Remove selected file
              </button>
            )}

            <label
              className="rag-label"
              htmlFor="rag-title"
            >
              Document title
            </label>

            <input
              id="rag-title"
              className="rag-input"
              type="text"
              placeholder="Enter document title"
              value={title}
              maxLength={255}
              onChange={(event) =>
                setTitle(event.target.value)
              }
            />

            <label
              className="rag-label"
              htmlFor="rag-description"
            >
              Description
            </label>

            <textarea
              id="rag-description"
              className="rag-textarea"
              placeholder="Describe what this document contains..."
              value={description}
              maxLength={10000}
              rows={4}
              onChange={(event) =>
                setDescription(event.target.value)
              }
            />

            {error && (
              <div className="rag-message rag-error">
                <AlertCircle size={18} />
                {error}
              </div>
            )}

            {success && (
              <div className="rag-message rag-success">
                <CheckCircle size={18} />
                {success}
              </div>
            )}

            <button
              type="submit"
              className="rag-upload-button"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2
                    size={19}
                    className="rag-spinner"
                  />
                  Uploading document...
                </>
              ) : (
                <>
                  <Upload size={19} />
                  Upload document
                </>
              )}
            </button>

          </form>

        </section>

        {/* ==================================
            PERSISTENT DOCUMENT HISTORY
        ================================== */}

        <section className="rag-card rag-uploaded-card">

          {/* DOCUMENT LIST HEADING */}

          <div className="rag-card-heading">

            <div>
              <h2>Uploaded Documents</h2>

              <p>
                All documents available to your account.
              </p>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px"
              }}
            >
              <span className="rag-count">
                {uploadedDocuments.length}
              </span>

              <button
                type="button"
                className="rag-remove-file"
                onClick={() => void loadDocuments()}
                disabled={documentsLoading || deleteLoading}
                title="Refresh document list"
                aria-label="Refresh document list"
              >
                {documentsLoading ? (
                  <Loader2
                    size={17}
                    className="rag-spinner"
                  />
                ) : (
                  <RefreshCw size={17} />
                )}
              </button>
            </div>

          </div>

          {/* ==================================
              BULK DELETE TOOLBAR
          ================================== */}

          {manageableDocuments.length > 0 && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "12px",
                marginBottom: "18px",
                padding: "12px",
                border: "1px solid var(--border-color, #e5e7eb)",
                borderRadius: "10px"
              }}
            >

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "9px",
                  cursor: "pointer",
                  fontSize: "14px"
                }}
              >
                <input
                  type="checkbox"
                  checked={allManageableSelected}
                  onChange={handleSelectAll}
                  disabled={deleteLoading}
                />

                <span>
                  Select All ({manageableDocuments.length} manageable)
                </span>
              </label>

              <button
                type="button"
                onClick={() => void handleDeleteSelected()}
                disabled={
                  selectedDocumentIds.length === 0 ||
                  deleteLoading
                }
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  padding: "10px 16px",
                  border: "none",
                  borderRadius: "8px",
                  background:
                    selectedDocumentIds.length > 0
                      ? "#dc2626"
                      : "#9ca3af",
                  color: "#ffffff",
                  cursor:
                    selectedDocumentIds.length > 0 && !deleteLoading
                      ? "pointer"
                      : "not-allowed",
                  opacity: deleteLoading ? 0.7 : 1
                }}
              >
                {deleteLoading ? (
                  <>
                    <Loader2
                      size={17}
                      className="rag-spinner"
                    />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={17} />
                    Delete Selected ({selectedDocumentIds.length})
                  </>
                )}
              </button>

            </div>
          )}

          {/* DELETE FEEDBACK */}

          {deleteError && (
            <div className="rag-message rag-error">
              <AlertCircle size={18} />
              {deleteError}
            </div>
          )}

          {deleteSuccess && (
            <div className="rag-message rag-success">
              <CheckCircle size={18} />
              {deleteSuccess}
            </div>
          )}

          {/* DOCUMENT LOADING */}

          {documentsLoading && uploadedDocuments.length === 0 && (
            <div className="rag-empty">
              <Loader2
                size={36}
                className="rag-spinner"
              />

              <h3>Loading documents...</h3>

              <p>
                Retrieving your uploaded documents.
              </p>
            </div>
          )}

          {/* DOCUMENT LOADING ERROR */}

          {documentsError && (
            <div className="rag-message rag-error">
              <AlertCircle size={18} />
              {documentsError}
            </div>
          )}

          {/* EMPTY DOCUMENT LIST */}

          {!documentsLoading &&
            !documentsError &&
            uploadedDocuments.length === 0 && (
              <div className="rag-empty">
                <File size={42} />

                <h3>No documents found</h3>

                <p>
                  Upload your first company document to get started.
                </p>
              </div>
            )}

          {/* ==================================
              DOCUMENT ITEMS
          ================================== */}

          {uploadedDocuments.length > 0 && (
            <div className="rag-document-list">

              {uploadedDocuments.map((document) => (
                <div
                  className="rag-document-item"
                  key={document.id}
                >

                  {/* DOCUMENT CHECKBOX */}

                  {document.canManage === true && (
                    <input
                      type="checkbox"
                      checked={selectedDocumentIds.includes(document.id)}
                      onChange={() =>
                        handleDocumentSelection(document.id)
                      }
                      disabled={deleteLoading}
                      aria-label={`Select ${document.title} for deletion`}
                      style={{
                        width: "17px",
                        height: "17px",
                        flexShrink: 0,
                        cursor: deleteLoading ? "not-allowed" : "pointer"
                      }}
                    />
                  )}

                  {/* DOCUMENT ICON */}

                  <div className="rag-document-icon">
                    <FileText size={22} />
                  </div>

                  {/* DOCUMENT DETAILS */}

                  <div className="rag-document-details">

                    <strong>
                      {document.title}
                    </strong>

                    <span>
                      {document.originalFileName}
                    </span>

                    <small>
                      {formatFileSize(
                        document.fileSizeBytes
                      )}
                    </small>

                  </div>

                  {/* DOCUMENT STATUS */}

                  <span className="rag-status">
                    {getDocumentStatus(document)}
                  </span>

                </div>
              ))}

            </div>
          )}

        </section>

      </div>

    </div>
  );
};

// ==========================================
// PERMISSION WRAPPER
// ==========================================

const RAGDocuments = () => {
  const {
    loading: permissionsLoading,
    hasPermission
  } = usePermissions();

  if (permissionsLoading) {
    return (
      <div className="rag-page">
        Checking permissions...
      </div>
    );
  }

  if (!hasPermission("RAG:QUERY")) {
    return <Navigate to="/dashboard" replace />;
  }

  return <RAGDocumentsContent />;
};

export default RAGDocuments;
