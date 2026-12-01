export type UserRole =
  | "essential_narcotics_officer"
  | "essential_nursing_narcotics_official"
  | "narcotics_pharmacist"
  | "end_user_doctor_consultant"
  | "end_user_nursing_officials";

export interface User {
  id: string;
  fullName: string;
  hospitalName: string;
  email: string;
  role: UserRole;
}

export interface StoredUser extends User {
  password: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  users: StoredUser[];
}