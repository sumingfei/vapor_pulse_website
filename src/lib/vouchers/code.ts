/** No 0/O, 1/I/L or U, so a code can be read aloud and typed at the counter. */
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";
export const OFFER_CODE_LENGTH = 10;

export function newOfferCode(): string {
  let code = "";
  while (code.length < OFFER_CODE_LENGTH) {
    const [byte] = crypto.getRandomValues(new Uint8Array(1));
    // Reject the uneven tail so every character is equally likely.
    if (byte < 240) code += ALPHABET[byte % ALPHABET.length];
  }
  return code;
}

/** Accepts a scanned offer URL or a typed code, with or without a dash. */
export function parseOfferCode(input: string): string | null {
  const raw = input.match(/\/offer\/([^/?#\s]+)/)?.[1] ?? input;
  const code = raw.toUpperCase().replace(/[\s-]/g, "");
  return code.length === OFFER_CODE_LENGTH && [...code].every((c) => ALPHABET.includes(c))
    ? code
    : null;
}

/** "ABCDE23456" -> "ABCDE-23456" */
export function formatOfferCode(code: string): string {
  return `${code.slice(0, 5)}-${code.slice(5)}`;
}
