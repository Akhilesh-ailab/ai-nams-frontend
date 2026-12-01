import { useSelector } from "react-redux";
import type { RootState } from "@/redux/store";
import { getAccessLevel, type AccessLevel, type AppModule } from "@/constants/permissions";

export function usePermission(module: AppModule) {
  const role = useSelector((state: RootState) => state.auth.user?.role);
  const access: AccessLevel = getAccessLevel(role, module);

  return {
    role,
    access,
    canAccess: access !== "none",
    isReadOnly: access === "view",
    canManage: access === "manage" || access === "supervise" || access === "full",
    canSupervise: access === "supervise" || access === "full",
    isFullAdmin: access === "full",
  };
}