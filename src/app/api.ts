const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "https://localhost:7209";
const TOKEN_KEY = "mailo_access_token";
const OAUTH_STATE_KEY = "mailo_google_oauth_state";

export type UserProfileDto = {
  id: string;
  email: string;
  displayName?: string | null;
  pictureUrl?: string | null;
};

export type AuthResponse = {
  accessToken: string;
  expiresAt: string;
  user: UserProfileDto;
};

export type EmailAttemptDto = {
  id: string;
  recipientEmail: string;
  subject: string;
  message?: string | null;
  status: "Sending" | "Sent" | "Failed";
  createdAt: string;
  sentAt?: string | null;
  failedAt?: string | null;
  errorMessage?: string | null;
};

export type SendEmailPayload = {
  recipientEmail: string;
  subject: string;
  message: string;
};

type LoginUrlResponse = {
  authorizationUrl: string;
  state: string;
};

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function storeToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(OAUTH_STATE_KEY);
}

export async function startGoogleLogin() {
  const response = await request<LoginUrlResponse>("/api/auth/google/login");
  sessionStorage.setItem(OAUTH_STATE_KEY, response.state);
  window.location.assign(response.authorizationUrl);
}

export async function completeGoogleLogin(code: string, state: string) {
  const expectedState = sessionStorage.getItem(OAUTH_STATE_KEY);
  if (!expectedState || expectedState !== state) {
    throw new Error("Google sign-in state did not match. Please try again.");
  }

  const response = await request<AuthResponse>("/api/auth/google/callback", {
    method: "POST",
    body: JSON.stringify({ code, state }),
  });

  storeToken(response.accessToken);
  sessionStorage.removeItem(OAUTH_STATE_KEY);
  return response;
}

export function getProfile() {
  return authorizedRequest<UserProfileDto>("/api/profile");
}

export function getEmailHistory() {
  return authorizedRequest<EmailAttemptDto[]>("/api/emails/history");
}

export function sendEmail(payload: SendEmailPayload) {
  return authorizedRequest<EmailAttemptDto>("/api/emails/send", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

async function authorizedRequest<T>(path: string, init: RequestInit = {}) {
  const token = getStoredToken();
  if (!token) {
    throw new Error("You are not signed in.");
  }

  return request<T>(path, {
    ...init,
    headers: {
      ...init.headers,
      Authorization: `Bearer ${token}`,
    },
  });
}

async function request<T>(path: string, init: RequestInit = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init.headers,
    },
  });

  if (!response.ok) {
    const message = await readErrorMessage(response);
    throw new Error(message || `Request failed with status ${response.status}.`);
  }

  return response.json() as Promise<T>;
}

async function readErrorMessage(response: Response) {
  try {
    const payload = await response.json();
    if (typeof payload?.detail === "string") return payload.detail;
    if (typeof payload?.title === "string") return payload.title;
    if (payload?.errors) return Object.values(payload.errors).flat().join(" ");
  } catch {
    return "";
  }

  return "";
}
