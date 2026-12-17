/** Normalises a US phone number to E.164, or null if it is not one. */
export function parsePhone(input: string): string | null {
  const digits = input.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  return /^[2-9]\d{2}[2-9]\d{6}$/.test(digits) ? `+1${digits}` : null;
}

/** "+14695550123" -> "(469) 555-0123" */
export function formatPhone(e164: string): string {
  const d = e164.slice(-10);
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

/** Enough to tell two people apart without showing the whole number. */
export function maskPhone(e164: string): string {
  return `•••-•••-${e164.slice(-4)}`;
}
