import { Navigate, Route, Routes } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { toast } from "react-toastify";
import ProtectedRoute from "./components/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import { useAppDispatch, useAppSelector } from "./store/hooks";
import { logout } from "./store/slices/authSlice";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  getDocuments,
  uploadDocument,
  generateEmbeddings,
  deleteDocument,
  type DocumentResponse,
} from "./services/documentService";
import { askQuestion } from "./services/questionService";
import axios from "axios";
import ReactMarkdown from "react-markdown";

function DashboardPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");

  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [embeddingMessage, setEmbeddingMessage] = useState("");

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteMessage, setDeleteMessage] = useState("");

  const [selectedDocumentId, setSelectedDocumentId] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [asking, setAsking] = useState(false);
  const [questionError, setQuestionError] = useState("");

  const [questionsAsked, setQuestionsAsked] = useState(0);

  const [searchTerm, setSearchTerm] = useState("");
  const [documentToDelete, setDocumentToDelete] =
    useState<DocumentResponse | null>(null);

  const filteredDocuments = documents.filter((document) =>
    document.fileName.toLowerCase().includes(searchTerm.toLowerCase().trim()),
  );

  const [uploadProgress, setUploadProgress] = useState(0);

  const [uploadedFileSizes, setUploadedFileSizes] = useState<
    Record<string, number>
  >({});

  const handleAskQuestion = async () => {
    if (!selectedDocumentId) {
      setQuestionError("Please select a document.");
      return;
    }

    if (!question.trim()) {
      setQuestionError("Please enter a question.");
      return;
    }

    try {
      setAsking(true);
      setQuestionError("");
      setAnswer("");

      const result = await askQuestion({
        documentId: selectedDocumentId,
        question: question.trim(),
      });

      setAnswer(result.answer);
      setQuestionsAsked((previous) => previous + 1);
      toast.success("Answer generated successfully!");
    } catch {
      setQuestionError("Failed to get an answer.");
      toast.error("Failed to get an answer.");
    } finally {
      setAsking(false);
    }
  };

  const handleDeleteDocument = async (documentId: string) => {
    try {
      setDeletingId(documentId);
      setDeleteMessage("");

      await deleteDocument(documentId);

      setDocuments((previous) =>
        previous.filter((document) => document.id !== documentId),
      );

      setDocumentToDelete(null); // Close the modal

      toast.success("Document deleted successfully!");
    } catch {
      toast.error("Failed to delete document.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleGenerateEmbeddings = async (documentId: string) => {
    try {
      setGeneratingId(documentId);
      setEmbeddingMessage("");

      const result = await generateEmbeddings(documentId);
      toast.success(result?.message || "Embeddings generated successfully!");
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        toast.info(
          error.response.data.message ||
            "Embeddings have already been generated.",
        );
      } else {
        toast.error("Failed to generate embeddings.");
      }
    } finally {
      setGeneratingId(null);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setUploadMessage("Please select a PDF file.");
      return;
    }

    if (selectedFile.type !== "application/pdf") {
      setUploadMessage("Only PDF files are allowed.");
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setUploadMessage("File size must be less than 5 MB.");
      return;
    }

    try {
      setUploading(true);
      setUploadProgress(0);
      setUploadMessage("");

      await uploadDocument(selectedFile, (progress) => {
        setUploadProgress(progress);
      });

      setUploadedFileSizes((previous) => ({
        ...previous,
        [selectedFile.name]: selectedFile.size,
      }));

      toast.success("PDF uploaded successfully!");
      setSelectedFile(null);

      const data = await getDocuments();
      setDocuments(data);
    } catch {
      toast.error("Failed to upload PDF.");
    } finally {
      setUploading(false);
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleLogout = () => {
    dispatch(logout());
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    const fetchDocuments = async () => {
      try {
        const data = await getDocuments();
        setDocuments(data);
      } catch {
        setError("Failed to load documents.");
      } finally {
        setLoading(false);
      }
    };

    fetchDocuments();
  }, []);

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) {
      return `${bytes} Bytes`;
    }

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(2)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="dashboard-container">
      {/* Header */}
      <header className="dashboard-header">
        <div className="brand">
          <div className="brand-logo">D</div>
          <div>
            <h1>DocuMind</h1>
            <p>Document Intelligence Platform</p>
          </div>
        </div>

        <div className="header-user">
          <div className="user-avatar">
            {user?.email?.charAt(0).toUpperCase() ?? "U"}
          </div>

          <div className="user-details">
            <span className="user-label">Signed in as</span>
            <span className="user-email">{user?.email ?? "User"}</span>
          </div>

          <button className="logout-button" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      {/* Welcome */}
      <section className="welcome-section">
        <h2>Welcome back 👋</h2>
        <p>Upload your documents and get intelligent answers from them.</p>
      </section>

      {/* Dashboard Statistics */}
      <div className="stats-container">
        <div className="stat-card">
          <div className="stat-icon">📄</div>
          <div className="stat-info">
            <h3>Total Documents</h3>
            <p>{documents.length}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">🤖</div>
          <div className="stat-info">
            <h3>Questions Asked</h3>
            <p>{questionsAsked}</p>
          </div>
        </div>
      </div>

      {/* Upload Section */}
      <section className="dashboard-card">
        <div className="section-heading">
          <div>
            <h2>Upload Document</h2>
            <p>Add a PDF to your knowledge workspace.</p>
          </div>
          <span className="section-icon">↑</span>
        </div>

        <div className="upload-area">
          <div className="upload-icon">📄</div>
          <p className="upload-title">Choose a PDF document</p>
          <p className="upload-subtitle">PDF files only · Max size 5 MB</p>

          <input
            type="file"
            accept=".pdf,application/pdf"
            id="pdf-upload"
            className="file-input"
            onChange={(event) =>
              setSelectedFile(event.target.files?.[0] ?? null)
            }
          />
          {selectedFile && (
            <div className="selected-file-card">
              <div className="selected-file-icon">📄</div>

              <div className="selected-file-details">
                <div className="selected-file-name">{selectedFile.name}</div>

                <div className="selected-file-meta">
                  PDF Document · {formatFileSize(selectedFile.size)}
                </div>
              </div>

              <button
                type="button"
                className="remove-selected-file"
                onClick={() => setSelectedFile(null)}
                title="Remove selected file"
              >
                ✕
              </button>
            </div>
          )}
          <label htmlFor="pdf-upload" className="file-select-button">
            Browse Files
          </label>

          {/* {selectedFile && (
            <p className="selected-file">Selected: {selectedFile.name}</p>
          )} */}
          {uploading && (
            <div className="upload-progress-container">
              <div className="upload-progress-info">
                <span>Uploading PDF...</span>
                <span>{uploadProgress}%</span>
              </div>

              <div className="upload-progress-track">
                <div
                  className="upload-progress-fill"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}
          <button
            className="primary-button upload-button"
            onClick={handleUpload}
            disabled={uploading || !selectedFile}
          >
            {uploading ? "Uploading..." : "Upload PDF"}
          </button>
        </div>

        {uploadMessage && <p className="feedback-message">{uploadMessage}</p>}
      </section>

      {/* Documents Section */}
      <section className="dashboard-card">
        <div className="section-heading">
          <div>
            <h2>Your Documents</h2>
            <p>Manage your uploaded files and embeddings.</p>
          </div>

          <span className="document-count">
            {searchTerm.trim()
              ? `${filteredDocuments.length} of ${documents.length} documents`
              : `${documents.length} ${
                  documents.length === 1 ? "document" : "documents"
                }`}
          </span>
        </div>

        {loading && <p className="empty-state">Loading documents...</p>}
        <div className="document-search">
          <span className="search-icon">⌕</span>

          <input
            type="text"
            placeholder="Search your documents..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />

          {searchTerm && (
            <button
              className="clear-search-button"
              onClick={() => setSearchTerm("")}
              type="button"
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
        </div>
        {error && <p className="error-message">{error}</p>}

        {!loading &&
          !error &&
          documents.length > 0 &&
          filteredDocuments.length === 0 && (
            <div className="empty-state">
              <div className="empty-icon">🔍</div>
              <p>No matching documents found</p>
              <span>No files match "{searchTerm}". Try another filename.</span>
            </div>
          )}

        {!loading && !error && documents.length > 0 && (
          <div className="document-list">
            {filteredDocuments.map((document) => (
              <div className="document-item" key={document.id}>
                <div className="document-info">
                  <div className="document-icon">PDF</div>

                  <div className="document-details">
                    <span className="document-name">{document.fileName}</span>
                    <span className="document-subtitle">PDF Document</span>
                  </div>
                </div>

                <div className="document-actions">
                  <button
                    className="secondary-button"
                    onClick={() => handleGenerateEmbeddings(document.id)}
                    disabled={generatingId === document.id}
                  >
                    {generatingId === document.id
                      ? "Generating..."
                      : "Generate Embeddings"}
                  </button>

                  <button
                    className="delete-button"
                    onClick={() => setDocumentToDelete(document)}
                    disabled={deletingId === document.id}
                  >
                    {deletingId === document.id ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {deleteMessage && <p className="feedback-message">{deleteMessage}</p>}

        {embeddingMessage && (
          <p className="feedback-message">{embeddingMessage}</p>
        )}
      </section>

      {/* Ask DocuMind */}
      <section className="dashboard-card ai-card">
        <div className="section-heading">
          <div>
            <h2>Ask DocuMind</h2>
            <p>Ask questions and get AI-powered answers from your documents.</p>
          </div>

          <div className="ai-badge">AI POWERED</div>
        </div>

        <div className="question-form">
          <div className="form-group">
            <label htmlFor="document-select">Select Document</label>

            <select
              id="document-select"
              className="form-control"
              value={selectedDocumentId}
              onChange={(event) => setSelectedDocumentId(event.target.value)}
            >
              <option value="">Choose a document...</option>

              {filteredDocuments.map((document) => (
                <option key={document.id} value={document.id}>
                  {document.fileName}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="question-input">Your Question</label>

            <textarea
              id="question-input"
              className="form-control question-textarea"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Ask something about your document..."
              rows={4}
            />
          </div>

          <button
            className="primary-button ask-button"
            onClick={handleAskQuestion}
            disabled={asking}
          >
            {asking ? "Thinking..." : "✦ Ask DocuMind"}
          </button>
        </div>

        {asking && (
          <div className="ai-loading">
            <span className="loading-spinner"></span>
            <p>DocuMind is analyzing your document...</p>
          </div>
        )}

        {questionError && <p className="error-message">{questionError}</p>}

        {answer && (
          <div className="answer-container">
            <div className="answer-header">
              <div className="answer-icon">✦</div>
              <div>
                <h3>AI Answer</h3>
                <p>Generated from your selected document</p>
              </div>
              <button
                className="copy-answer-button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(answer);
                    toast.success("Answer copied to clipboard!");
                  } catch {
                    toast.error("Failed to copy answer.");
                  }
                }}
              >
                📋 Copy Answer
              </button>
            </div>

            <div className="answer-content">
              <ReactMarkdown>{answer}</ReactMarkdown>
            </div>
          </div>
        )}
      </section>
      {documentToDelete && (
        <div className="modal-overlay">
          <div className="delete-modal">
            <div className="modal-icon">!</div>

            <h2>Delete Document?</h2>

            <p>
              Are you sure you want to delete{" "}
              <strong>{documentToDelete.fileName}</strong>? This action cannot
              be undone.
            </p>

            <div className="modal-actions">
              <button
                className="cancel-button"
                onClick={() => setDocumentToDelete(null)}
                disabled={deletingId !== null}
              >
                Cancel
              </button>

              <button
                className="confirm-delete-button"
                onClick={() => handleDeleteDocument(documentToDelete.id)}
                disabled={deletingId === documentToDelete.id}
              >
                {deletingId === documentToDelete.id
                  ? "Deleting..."
                  : "Delete Document"}
              </button>
            </div>
          </div>
        </div>
      )}
      <ToastContainer position="top-right" autoClose={3000} theme="dark" />
    </div>
  );
}
function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />

      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;
