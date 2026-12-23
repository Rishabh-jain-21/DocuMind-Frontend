import api from "./api";

export interface AskQuestionRequest {
  documentId: string;
  question: string;
}

export interface AskQuestionResponse {
  answer: string;
}

export const askQuestion = async (
  request: AskQuestionRequest,
): Promise<AskQuestionResponse> => {
  const response = await api.post("/api/v1/questions", request);

  return response.data;
};
