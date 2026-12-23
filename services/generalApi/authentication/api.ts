import { getUserTimezone } from "@/utilities/utilities";
import axiosInstance from "../../axiosInstance";
import axios from "axios";
import { PASSWORD_RESET_REUSE, PasswordRecoveryError } from "@/lib/passwordRecovery";

export const registerUser = async (formData: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
  timeZone: string;
  turnstileToken?: string;
}) => {
  const response = await axiosInstance.post("/users/auth/signup", formData, {
    headers: {
      "Content-Type": "application/json",
    },
  });
  return response.data;
};

export const verifyUserOtp = async (formData: {
  email: string;
  otp: string;
}) => {
  const response = await axios.post(
    "/api/auth/session/verify",
    formData,
    {
      headers: {
        "Content-Type": "application/json",
      },
    }
  );
  return response.data;
};

export const resendUserOtp = async (formData: { email: string }) => {
  const response = await axiosInstance.post(
    "/users/auth/resend-verification-otp",
    formData,
    {
      headers: {
        "Content-Type": "application/json",
      },
    }
  );
  return response.data;
};

export const loginUser = async (formData: {
  email: string;
  password: string;
  stayLoggedIn: boolean;
  timeZone: string;
  turnstileToken?: string;
}) => {
  const response = await axios.post("/api/auth/session/login", formData, {
    headers: {
      "Content-Type": "application/json",
    },
  });
  return response.data;
};

// Password recovery is public; do not attach access tokens or trigger the
// authenticated client's session refresh/redirect interceptors on its errors.
const passwordRecoveryApi = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  headers: { "Content-Type": "application/json" },
});

async function postPasswordRecovery(path: string, payload: object): Promise<void> {
  try {
    await passwordRecoveryApi.post(path, payload);
    // Do not retain or expose the downstream body, even on legacy backends.
  } catch (error: unknown) {
    const response = axios.isAxiosError(error) ? error.response : undefined;
    // Only the reset-completion endpoint may return this exact fixed error.
    // Never propagate the body or the original request/error object.
    const reason = path === "/users/auth/reset-password" &&
      response?.status === 409 && response.data?.message === PASSWORD_RESET_REUSE
      ? "current-password-reuse" : undefined;
    throw new PasswordRecoveryError(response?.status, reason);
  }
}

export const requestPasswordResetLink = async (formData: { email: string; turnstileToken?: string }) =>
  postPasswordRecovery("/users/auth/reset-password-request", formData);

export const resetPassword = async (formData: {
  token: string;
  newPassword: string;
  confirmNewPassword: string;
}) => postPasswordRecovery("/users/auth/reset-password", formData);

// Keep Google OAuth on the exact same backend as Zabbot's other STAGING APIs.
// Separate build-time Google URLs can accidentally point at a different deployment.
const beginGoogleOAuth = (action: "login" | "register") => {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!baseUrl) {
    throw new Error("Zabbot API URL is not configured");
  }
  const url = new URL(`${baseUrl.replace(/\/$/, "")}/users/auth/google/${action}`);
  url.searchParams.set("timezone", getUserTimezone());
  window.location.assign(url.toString());
};

export const initiateGoogleRegister = (turnstileToken?: string) => {
  if (process.env.NEXT_PUBLIC_GOOGLE_REGISTRATION_PROTECTION_ENABLED !== "true") {
    return beginGoogleOAuth("register");
  }
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!baseUrl || !turnstileToken) throw new Error("Security verification unavailable");
  const url = new URL(`${baseUrl.replace(/\/$/, "")}/users/auth/google/register`);
  // Top-level POST allows the backend to set its first-party OAuth binding cookie.
  // The Turnstile credential must never appear in the URL.
  const form = document.createElement("form");
  form.method = "POST";
  form.action = url.toString();
  form.style.display = "none";
  for (const [name, value] of Object.entries({ timezone: getUserTimezone(), turnstileToken })) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.appendChild(input);
  }
  document.body.appendChild(form);
  try { form.submit(); } finally { form.remove(); }
};

export const initiateGoogleLogin = () => beginGoogleOAuth("login");

export const handleGoogleAuthCallback = () => {
  const urlParams = new URLSearchParams(window.location.search);
  const user = urlParams.get("user");

  if (user) {
    try {
      return JSON.parse(decodeURIComponent(user));
    } catch (error) {
      console.error("Error parsing user data:", error);
      return null;
    }
  }

  return null;
};
