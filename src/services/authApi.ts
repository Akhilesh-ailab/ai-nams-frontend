import { api } from "@/services/api";
import type { User, UserRole } from "@/types/auth";

interface TokenResponse {
  access_token: string;
  token_type: string;
}

// The user as the backend sends it (snake_case names).
interface UserOut {
  id: number;
  full_name: string;
  hospital_name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
}

const toUser = (user: UserOut): User => ({
  id: String(user.id),
  fullName: user.full_name,
  hospitalName: user.hospital_name,
  email: user.email,
  role: user.role,
});

export async function loginWithPassword(
  email: string,
  password: string,
): Promise<{ user: User; token: string }> {
  const tokens = await api.post<TokenResponse>(
    "/auth/login",
    { email: email.trim(), password },
    { auth: false },
  );

  const profile = await api.get<UserOut>("/auth/me", { token: tokens.access_token });

  return { user: toUser(profile), token: tokens.access_token };
}

export interface RegisterPayload {
  fullName: string;
  hospitalName: string;
  email: string;
  password: string;
  role: UserRole;
}

export async function registerAccount(data: RegisterPayload): Promise<User> {
  const created = await api.post<UserOut>(
    "/users/register",
    {
      full_name: data.fullName.trim(),
      hospital_name: data.hospitalName.trim(),
      email: data.email.trim(),
      password: data.password,
      role: data.role,
    },
    { auth: false },
  );

  return toUser(created);
}