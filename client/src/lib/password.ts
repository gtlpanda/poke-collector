export function validatePassword(pw: string): string | null {
  if (pw.length < 8 || pw.length > 72) return "Password must be 8-72 characters";
  if (!/[A-Z]/.test(pw)) return "Password must include an uppercase letter";
  if (!/[a-z]/.test(pw)) return "Password must include a lowercase letter";
  if (!/[0-9]/.test(pw)) return "Password must include a number";
  return null;
}
