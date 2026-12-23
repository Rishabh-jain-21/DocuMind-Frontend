import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { login, register, type AuthRequest } from "../../services/authServices";
import { setAccessToken, getAccessToken } from "../../services/tokenService";

interface User {
  id: string;
  email: string;
}

interface LoginResponse {
  message: string;
  token: string;
  user: User;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}

const token = getAccessToken();

const initialState: AuthState = {
  user: null,
  token,
  isAuthenticated: !!token,
  loading: false,
  error: null,
};

export const loginUser = createAsyncThunk<
  LoginResponse,
  AuthRequest,
  { rejectValue: string }
>("auth/login", async (credentials, { rejectWithValue }) => {
  try {
    const response = await login(credentials);
    return response as LoginResponse;
  } catch (error: unknown) {
    if (typeof error === "object" && error !== null && "response" in error) {
      const apiError = error as {
        response?: {
          data?: {
            message?: string;
          };
        };
      };

      return rejectWithValue(
        apiError.response?.data?.message ?? "Login failed",
      );
    }

    return rejectWithValue("Something went wrong. Please try again.");
  }
});

export const registerUser = createAsyncThunk<
  LoginResponse,
  AuthRequest,
  { rejectValue: string }
>("auth/register", async (credentials, { rejectWithValue }) => {
  try {
    const response = await register(credentials);
    return response as LoginResponse;
  } catch (error: unknown) {
    if (typeof error === "object" && error !== null && "response" in error) {
      const apiError = error as {
        response?: {
          data?: {
            message?: string;
          };
        };
      };

      return rejectWithValue(
        apiError.response?.data?.message ?? "Registration failed",
      );
    }

    return rejectWithValue("Something went wrong. Please try again.");
  }
});

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.error = null;
      setAccessToken(null);
    },
  },

  extraReducers: (builder) => {
    builder
      // Login
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
        state.error = null;
        setAccessToken(action.payload.token);
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? "Login failed";
      })

      // Register
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state) => {
        state.loading = false;
        state.error = null;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? "Registration failed";
      });
  },
});

export const { logout } = authSlice.actions;
export default authSlice.reducer;
