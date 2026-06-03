const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8081";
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
  recipientEmails: string[];
  subject: string;
  message?: string | null;
  status: "Sending" | "Sent" | "Failed" | "Scheduled";
  createdAt: string;
  sentAt?: string | null;
  failedAt?: string | null;
  errorMessage?: string | null;
};

export type SendEmailPayload = {
  recipientEmails: string[];
  subject: string;
  message: string;
};

// Validation error type for structured error display
export type ValidationError = {
  field: string;
  messages: string[];
};

// Custom error class that holds validation errors
export class ApiValidationError extends Error {
  public validationErrors: ValidationError[] = [];

  constructor(validationErrors: ValidationError[] = [], message: string = "Validation failed") {
    super(message);
    this.validationErrors = validationErrors;
    this.name = "ApiValidationError";
  }

  // Get all error messages as a flat list
  getAllMessages(): string[] {
    return this.validationErrors.flatMap((err) => err.messages);
  }
}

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
    const error = await readErrorMessage(response);
    throw error;
  }

  return response.json() as Promise<T>;
}

async function readErrorMessage(response: Response): Promise<Error> {
  try {
    const payload = await response.json();

    // Handle validation errors (ASP.NET Core format)
    if (payload?.errors && typeof payload.errors === "object") {
      const validationErrors: ValidationError[] = Object.entries(payload.errors).map(
        ([field, messages]) => ({
          field,
          messages: Array.isArray(messages) ? messages : [String(messages)],
        })
      );
      return new ApiValidationError(validationErrors, "Please fix the errors below");
    }

    // Handle single message responses
    if (typeof payload?.detail === "string") return new Error(payload.detail);
    if (typeof payload?.title === "string") return new Error(payload.title);

    // Fallback
    return new Error(payload?.message || "Request failed");
  } catch (err) {
    if (err instanceof Error && err.message !== "Request failed") {
      return err;
    }
    return new Error(`Request failed with status ${response.status}.`);
  }
}

export type TemplateMetadata = {
  id: string;
  name: string;
  description?: string;
};

export function getTemplates() {
  return authorizedRequest<TemplateMetadata[]>("/api/templates");
}

export function getTemplateSchema(templateId: string) {
  return authorizedRequest<TemplateSchemaResponse>(
    `/api/templates/${templateId}/schema`
  );
}

export function scheduleEmail(payload: {
  templateId: string;
  fieldValues: Record<string, string>;
  recipientEmails: string[];
  scheduledAt: string;
}) {
  return authorizedRequest("/api/emails/scheduled", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}


export type TemplateSchemaResponse = {
  templateId: string;
  name: string;
  description?: string;
  fields: TemplateField[];
  schedulingOffsetDays?: number;
  schedulingTargetField?: string;
};


export type TemplateField = {
  name: string;
  label: string;
  type: "text" | "date" | "email";
  required: boolean;
  validation?: TemplateFieldValidation | null;
};

export type TemplateFieldValidation = {
  minLength?: number;
  maxLength?: number;
};