import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { AuthState, User, UserRole } from "@/types/auth";

export type { UserRole, User, AuthState };

// The old demo kept every account, including plain-text passwords, in the
// browser. Accounts now live on the server, so remove that leftover data.
localStorage.removeItem("ai-nams-users");

const loadUser = (): User | null => {
  try {
    const storedUser = localStorage.getItem("ai-nams-user");
    return storedUser ? (JSON.parse(storedUser) as User) : null;
  } catch {
    return null;
  }
};

const storedToken = localStorage.getItem("ai-nams-token");
const storedUser = loadUser();

const initialState: AuthState = {
  user: storedUser,
  token: storedToken,
  isAuthenticated: !!storedToken && !!storedUser,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    login: (
      state,
      action: PayloadAction<{
        user: User;
        token: string;
      }>,
    ) => {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.isAuthenticated = true;

      localStorage.setItem("ai-nams-user", JSON.stringify(action.payload.user));
      localStorage.setItem("ai-nams-token", action.payload.token);
    },

    logout: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;

      localStorage.removeItem("ai-nams-user");
      localStorage.removeItem("ai-nams-token");
    },
  },
});

export const { login, logout } = authSlice.actions;

export default authSlice.reducer;