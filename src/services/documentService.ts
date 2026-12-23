import api from "./api";

export interface DocumentResponse {
  id: string;
  fileName: string;
  fileSize: number;
  uploadedAt: string;
  status?: string;
}

export const getDocuments = async (): Promise<DocumentResponse[]> => {
  const response = await api.get("/api/v1/documents");
  return response.data;
};

export const uploadDocument = async (
  file: File,
  onProgress?: (progress: number) => void,
): Promise<DocumentResponse> => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await api.post("/api/v1/documents/upload", formData, {
    onUploadProgress: (progressEvent) => {
      if (progressEvent.total) {
        const percentage = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total,
        );

        onProgress?.(percentage);
      }
    },
  });

  return response.data;
};

export const deleteDocument = async (documentId: string): Promise<void> => {
  await api.delete(`/api/v1/documents/${documentId}`);
};

export const generateEmbeddings = async (
  documentId: string,
): Promise<{ message: string }> => {
  const response = await api.post(
    `/api/v1/documents/${documentId}/generate-embeddings`,
  );

  return response.data;
};
