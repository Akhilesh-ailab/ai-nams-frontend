import type { UserRole } from "@/types/auth";

export const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: "essential_narcotics_officer", label: "Essential Narcotics Officer" },
  { value: "essential_nursing_narcotics_official", label: "Essential Nursing Narcotics Official" },
  { value: "narcotics_pharmacist", label: "Narcotics Pharmacist" },
  { value: "end_user_doctor_consultant", label: "End-User Doctor/Consultant" },
  { value: "end_user_nursing_officials", label: "End-User Nursing Officials" },
];