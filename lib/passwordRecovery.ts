// Public recovery messages must never identify an account or reveal credentials.
export const PASSWORD_RESET_CONFIRMATION =
  "If an eligible account exists for this email address, a password reset link will be sent.";
export const PASSWORD_RESET_REQUEST_FAILED =
  "Unable to complete your request. Please try again.";
export const PASSWORD_RESET_FAILED =
  "Unable to reset your password. Please try again or request a new reset link.";

// Only a numeric status is retained: never pass an Axios error (including its
// request configuration, passwords or challenge credential) to the UI/cache.
export class PasswordRecoveryError extends Error {
  constructor(public readonly status?: number) {
    super(PASSWORD_RESET_REQUEST_FAILED);
    this.name = "PasswordRecoveryError";
  }
}

export function passwordResetRequestErrorMessage(error: unknown): string {
  if (error instanceof PasswordRecoveryError && error.status === 429) {
    return "Too many requests. Please wait and try again.";
  }
  return PASSWORD_RESET_REQUEST_FAILED;
}

// Compatibility with the pre-SEC-09G-B backend during the staged rollout:
// do not distinguish old account-not-found / ineligible responses in the UI.
export function isLegacyIneligibleRecovery(error: unknown): boolean {
  return error instanceof PasswordRecoveryError && (error.status === 403 || error.status === 404);
}

// Return only a single non-empty credential. Strip all token query entries
// (including duplicates) while preserving the path, other parameters and hash.
export function extractPasswordResetToken(href: string): { token: string | null; cleanPath: string } | null {
  const url = new URL(href);
  const tokens = url.searchParams.getAll("token");
  if (tokens.length === 0) return null;
  url.searchParams.delete("token");
  const token = tokens.length === 1 && tokens[0].trim() && tokens[0].length <= 4096 ? tokens[0] : null;
  return { token, cleanPath: url.pathname + url.search + url.hash };
}
