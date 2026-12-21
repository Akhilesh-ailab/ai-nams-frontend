import { ROUTES } from "@/constants/routes";

const API_BASE_URL: string =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "http://127.0.0.1:8000";

const TOKEN_KEY = "ai-nams-token";
const USER_KEY = "ai-nams-user";

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | boolean | null | undefined>;
  /** Use this token instead of the saved one (needed right after login). */
  token?: string | null;
  /** Set to false for calls that must not send a token (login, register). */
  auth?: boolean;
  signal?: AbortSignal;
}

type ShortOptions = Omit<RequestOptions, "method" | "body">;

function extractMessage(payload: unknown, fallback: string): string {
  if (typeof payload !== "object" || payload === null) return fallback;

  const detail = (payload as { detail?: unknown }).detail;
  if (typeof detail === "string") return detail;

  // FastAPI sends a list of problems for fields that fail validation.
  if (Array.isArray(detail)) {
    const messages = detail
      .map((item): string | null => {
        if (typeof item !== "object" || item === null) return null;
        const { loc, msg } = item as { loc?: unknown; msg?: unknown };
        if (typeof msg !== "string") return null;
        const field = Array.isArray(loc) ? loc.filter((part) => part !== "body").join(".") : "";
        return field ? `${field}: ${msg}` : msg;
      })
      .filter((message): message is string => message !== null);

    if (messages.length > 0) return messages.join(" ");
  }

  return fallback;
}

function extractCode(payload: unknown): string | undefined {
  if (typeof payload !== "object" || payload === null) return undefined;
  const code = (payload as { code?: unknown }).code;
  return typeof code === "string" ? code : undefined;
}

function handleSessionExpired(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);

  const onAuthPage =
    window.location.pathname.startsWith(ROUTES.LOGIN) ||
    window.location.pathname.startsWith(ROUTES.REGISTER);

  if (!onAuthPage) {
    window.location.assign(ROUTES.LOGIN);
  }
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, query, token, auth = true, signal } = options;

  const url = new URL(path, API_BASE_URL);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth) {
    const bearer = token ?? localStorage.getItem(TOKEN_KEY);
    if (bearer) headers.Authorization = `Bearer ${bearer}`;
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(
      0,
      "Cannot reach the server. Check your connection and that the backend is running.",
    );
  }

  const payload: unknown = response.status === 204 ? null : await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && auth) {
      handleSessionExpired();
      throw new ApiError(401, "Your session has expired. Please sign in again.", "session_expired");
    }
    throw new ApiError(
      response.status,
      extractMessage(payload, `Request failed (${response.status}).`),
      extractCode(payload),
    );
  }

  return payload as T;
}

export const api = {
  get: <T>(path: string, options?: ShortOptions) => request<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body?: unknown, options?: ShortOptions) =>
    request<T>(path, { ...options, method: "POST", body }),
  patch: <T>(path: string, body?: unknown, options?: ShortOptions) =>
    request<T>(path, { ...options, method: "PATCH", body }),
};