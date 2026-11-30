export type PolicyResult = { ok: true } | { ok: false; reason: string };

/**
 * A password is strong when it:
 *  - is at least 12 characters long
 *  - contains at least one digit and one uppercase letter
 *  - does not contain the username (case-insensitive)
 */
export function checkPassword(username: string, password: string): PolicyResult {
  if (password.length < 12) {
    return { ok: false, reason: "too-short" };
  }
  if (!/[0-9]/.test(password)) {
    return { ok: false, reason: "no-digit" };
  }
  if (!/[A-Z]/.test(password)) {
    return { ok: false, reason: "no-uppercase" };
  }
  if (username.length > 0 && password.toLowerCase().includes(username.toLowerCase())) {
    return { ok: false, reason: "contains-username" };
  }
  return { ok: true };
}
