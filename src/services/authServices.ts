import api from "./api";
import { setAccessToken } from "../services/tokenService";

export interface AuthRequest {
  email: string;
  password: string;
}

export const register = async (data: AuthRequest) => {
  const response = await api.post("/api/v1/auth/register", data);
  return response.data;
};

export const login = async (data: AuthRequest) => {
  const response = await api.post("/api/v1/auth/login", data);
  return response.data;
};
