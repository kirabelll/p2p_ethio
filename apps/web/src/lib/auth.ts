"use client";

import { useStore } from "@tanstack/react-store";
import { Store } from "@tanstack/store";

export interface AuthUser {
  id: string;
  email: string;
  is_active: boolean;
  is_superuser: boolean;
  is_verified: boolean;
  kyc_session_id?: string | null;
  full_name?: string | null;
  document_type?: string | null;
}

export type KycDocumentType = "national_id" | "passport" | "drivers_license";

export interface KycSession {
  id: string;
  provider: "didit" | "sandbox" | string;
  status: "Not Started" | "In Progress" | "In Review" | "Approved" | "Declined" | string;
  verification_url: string;
  email?: string | null;
  full_name?: string | null;
  document_type?: string | null;
  document_number_last4?: string | null;
  country_code: string;
}

export interface SandboxKycSubmit {
  email: string;
  full_name: string;
  document_type: KycDocumentType;
  document_number: string;
  country_code: string;
  liveness_passed: boolean;
}

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  isHydrated: boolean;
  isLoading: boolean;
}

const TOKEN_STORAGE_KEY = "p2p_ethio_access_token";

const getServerUrl = () =>
  (process.env.NEXT_PUBLIC_SERVER_URL ?? "http://localhost:8000").replace(/\/$/, "");

export const authStore = new Store<AuthState>({
  token: null,
  user: null,
  isHydrated: false,
  isLoading: false,
});

function formatAuthError(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;
  const detail = (payload as { detail?: unknown }).detail;

  if (typeof detail === "string") {
    switch (detail) {
      case "LOGIN_BAD_CREDENTIALS":
        return "Invalid email or password. Please try again.";
      case "LOGIN_USER_NOT_VERIFIED":
        return "Your account is not verified yet.";
      case "REGISTER_USER_ALREADY_EXISTS":
        return "An account with this email already exists.";
      case "REGISTER_INVALID_PASSWORD":
        return "Password does not meet security requirements.";
      case "KYC_SESSION_NOT_FOUND":
        return "Identity verification session was not found.";
      case "KYC_NOT_APPROVED":
        return "Please complete and pass identity verification before creating an account.";
      case "KYC_SESSION_ALREADY_USED":
        return "This identity verification session has already been used for another account.";
      case "KYC_EMAIL_MISMATCH":
        return "Registration email must match the email verified during KYC.";
      default:
        return detail;
    }
  }

  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0] as { msg?: string };
    if (first?.msg) return first.msg;
  }

  if (detail && typeof detail === "object" && "reason" in detail) {
    const reason = (detail as { reason?: unknown }).reason;
    if (typeof reason === "string") return reason;
  }

  return fallback;
}

export async function fetchCurrentUser(token: string): Promise<AuthUser> {
  const response = await fetch(`${getServerUrl()}/auth/me`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error("Session expired");
  }

  return (await response.json()) as AuthUser;
}

export async function hydrateAuth(): Promise<void> {
  if (typeof window === "undefined") return;
  const storedToken = window.localStorage.getItem(TOKEN_STORAGE_KEY);

  if (!storedToken) {
    authStore.setState((prev) => ({ ...prev, isHydrated: true }));
    return;
  }

  authStore.setState((prev) => ({ ...prev, isLoading: true }));
  try {
    const user = await fetchCurrentUser(storedToken);
    authStore.setState(() => ({
      token: storedToken,
      user,
      isHydrated: true,
      isLoading: false,
    }));
  } catch {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    authStore.setState(() => ({
      token: null,
      user: null,
      isHydrated: true,
      isLoading: false,
    }));
  }
}

export async function loginWithEmail(email: string, password: string): Promise<AuthUser> {
  const body = new URLSearchParams();
  body.set("username", email.trim());
  body.set("password", password);

  const response = await fetch(`${getServerUrl()}/auth/jwt/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });

  if (!response.ok) {
    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch {
      // ignore non-json error body
    }
    throw new Error(formatAuthError(payload, "Unable to sign in. Please check your credentials."));
  }

  const data = (await response.json()) as { access_token: string };
  const user = await fetchCurrentUser(data.access_token);

  if (typeof window !== "undefined") {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, data.access_token);
  }

  authStore.setState(() => ({
    token: data.access_token,
    user,
    isHydrated: true,
    isLoading: false,
  }));

  return user;
}

export async function createKycSession(callbackUrl?: string): Promise<KycSession> {
  const response = await fetch(`${getServerUrl()}/api/kyc/sessions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(callbackUrl ? { callback_url: callbackUrl } : {}),
  });

  if (!response.ok) {
    throw new Error("Could not start identity verification session.");
  }

  return (await response.json()) as KycSession;
}

export async function getKycSession(sessionId: string): Promise<KycSession> {
  const response = await fetch(`${getServerUrl()}/api/kyc/sessions/${sessionId}`);
  if (!response.ok) {
    throw new Error("Identity verification session not found.");
  }
  return (await response.json()) as KycSession;
}

export async function completeSandboxKyc(
  sessionId: string,
  payload: SandboxKycSubmit,
): Promise<KycSession> {
  const response = await fetch(`${getServerUrl()}/api/kyc/sessions/${sessionId}/complete`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      // ignore
    }
    throw new Error(formatAuthError(body, "Identity verification failed."));
  }

  return (await response.json()) as KycSession;
}

export async function registerWithEmail(
  email: string,
  password: string,
  verificationSessionId: string,
): Promise<AuthUser> {
  const response = await fetch(`${getServerUrl()}/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: email.trim(),
      password,
      verification_session_id: verificationSessionId,
    }),
  });

  if (!response.ok) {
    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch {
      // ignore non-json error body
    }
    throw new Error(formatAuthError(payload, "Unable to create account. Please try again."));
  }

  // Automatically sign in after successful registration for a seamless onboarding flow.
  return loginWithEmail(email, password);
}

export function logout(): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
  authStore.setState(() => ({
    token: null,
    user: null,
    isHydrated: true,
    isLoading: false,
  }));
}

export function useAuth() {
  return useStore(authStore, (state) => state);
}
