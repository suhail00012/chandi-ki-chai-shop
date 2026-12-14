/**
 * Local admin credentials.
 *
 * Koi default password nahi hai. Owner pehli baar apna account banata hai aur
 * browser mein sirf salted SHA-256 digest save hota hai — plain password kabhi
 * store nahi hota.
 */

const ACCOUNT_KEY = 'ckc-shop-admin-account-v1';
const SESSION_KEY = 'ckc-shop-admin-session-v1';
const SESSION_TTL = 12 * 60 * 60 * 1000;

export interface AdminAccount {
  identifier: string;
  salt: string;
  hash: string;
  createdAt: string;
  updatedAt: string;
}

interface AdminSession {
  identifier: string;
  at: number;
}

const hasStorage = (): boolean => {
  try {
    return typeof window !== 'undefined' && Boolean(window.localStorage);
  } catch {
    return false;
  }
};

const normalizeIdentifier = (value: string): string => value.trim().toLowerCase();

const readAccount = (): AdminAccount | null => {
  if (!hasStorage()) return null;
  try {
    const raw = window.localStorage.getItem(ACCOUNT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AdminAccount> | null;
    if (
      !parsed ||
      typeof parsed.identifier !== 'string' ||
      typeof parsed.salt !== 'string' ||
      typeof parsed.hash !== 'string' ||
      !parsed.identifier ||
      !parsed.salt ||
      !parsed.hash
    ) {
      return null;
    }
    return {
      identifier: parsed.identifier,
      salt: parsed.salt,
      hash: parsed.hash,
      createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : new Date().toISOString(),
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
};

const writeAccount = (account: AdminAccount): void => {
  if (!hasStorage()) return;
  window.localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
};

const readSession = (): AdminSession | null => {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AdminSession> | null;
    if (!parsed || typeof parsed.identifier !== 'string' || typeof parsed.at !== 'number') return null;
    if (Date.now() - parsed.at > SESSION_TTL) {
      window.sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
    return { identifier: parsed.identifier, at: parsed.at };
  } catch {
    return null;
  }
};

const startSession = (identifier: string): void => {
  try {
    if (typeof window === 'undefined') return;
    window.sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ identifier, at: Date.now() } satisfies AdminSession),
    );
  } catch {
    /* session storage may be unavailable */
  }
};

/* ------------------------------------------------------------------ */
/*  SHA-256 — Web Crypto with a dependency-free fallback               */
/* ------------------------------------------------------------------ */

const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

const rotr = (value: number, amount: number): number =>
  ((value >>> amount) | (value << (32 - amount))) >>> 0;

const toHex = (bytes: Uint8Array): string =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

const utf8Bytes = (value: string): Uint8Array => {
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(value);
  const encoded = encodeURIComponent(value);
  const bytes: number[] = [];
  for (let index = 0; index < encoded.length; index += 1) {
    if (encoded[index] === '%') {
      bytes.push(Number.parseInt(encoded.slice(index + 1, index + 3), 16));
      index += 2;
    } else {
      bytes.push(encoded.charCodeAt(index));
    }
  }
  return new Uint8Array(bytes);
};

const sha256Fallback = (value: string): string => {
  const message = utf8Bytes(value);
  const bitLength = message.length * 8;
  const paddedLength = ((message.length + 9 + 63) >> 6) << 6;
  const buffer = new Uint8Array(paddedLength);
  buffer.set(message);
  buffer[message.length] = 0x80;

  const view = new DataView(buffer.buffer);
  view.setUint32(paddedLength - 8, Math.floor(bitLength / 0x100000000));
  view.setUint32(paddedLength - 4, bitLength >>> 0);

  const state = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];
  const words = new Uint32Array(64);

  for (let offset = 0; offset < paddedLength; offset += 64) {
    for (let index = 0; index < 16; index += 1) {
      words[index] = view.getUint32(offset + index * 4);
    }
    for (let index = 16; index < 64; index += 1) {
      const w15 = words[index - 15];
      const w2 = words[index - 2];
      const sigma0 = rotr(w15, 7) ^ rotr(w15, 18) ^ (w15 >>> 3);
      const sigma1 = rotr(w2, 17) ^ rotr(w2, 19) ^ (w2 >>> 10);
      words[index] = (words[index - 16] + sigma0 + words[index - 7] + sigma1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = state;

    for (let index = 0; index < 64; index += 1) {
      const sum1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const choose = (e & f) ^ (~e & g);
      const temp1 = (h + sum1 + choose + SHA256_K[index] + words[index]) >>> 0;
      const sum0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const majority = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (sum0 + majority) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    state[0] = (state[0] + a) >>> 0;
    state[1] = (state[1] + b) >>> 0;
    state[2] = (state[2] + c) >>> 0;
    state[3] = (state[3] + d) >>> 0;
    state[4] = (state[4] + e) >>> 0;
    state[5] = (state[5] + f) >>> 0;
    state[6] = (state[6] + g) >>> 0;
    state[7] = (state[7] + h) >>> 0;
  }

  return state.map((word) => word.toString(16).padStart(8, '0')).join('');
};

const sha256 = async (value: string): Promise<string> => {
  const subtle = globalThis.crypto?.subtle;
  if (subtle) {
    try {
      const digest = await subtle.digest('SHA-256', utf8Bytes(value) as unknown as BufferSource);
      return toHex(new Uint8Array(digest));
    } catch {
      /* fall through to the JS implementation */
    }
  }
  return sha256Fallback(value);
};

const randomSalt = (): string => {
  const bytes = new Uint8Array(16);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }
  return toHex(bytes);
};

const digestPassword = (salt: string, password: string): Promise<string> =>
  sha256(`${salt}:${password}`);

/* ------------------------------------------------------------------ */
/*  Public API                                                         */
/* ------------------------------------------------------------------ */

export const hasAdminAccount = (): boolean => readAccount() !== null;

export const getAdminIdentifier = (): string | null => readAccount()?.identifier ?? null;

export const isAdminLoggedIn = (): boolean => {
  const session = readSession();
  const account = readAccount();
  return Boolean(session && account && session.identifier === account.identifier);
};

export const createAdminAccount = async (identifier: string, password: string): Promise<void> => {
  if (readAccount()) throw new Error('Is device par admin account pehle se hai.');
  const normalized = normalizeIdentifier(identifier);
  if (normalized.length < 3) throw new Error('Email ya username kam se kam 3 letters ka ho.');
  if (password.length < 6) throw new Error('Password kam se kam 6 characters ka ho.');

  const salt = randomSalt();
  const hash = await digestPassword(salt, password);
  const now = new Date().toISOString();
  writeAccount({ identifier: normalized, salt, hash, createdAt: now, updatedAt: now });
  startSession(normalized);
};

export const loginAdmin = async (identifier: string, password: string): Promise<boolean> => {
  const account = readAccount();
  if (!account) return false;
  if (normalizeIdentifier(identifier) !== account.identifier) return false;
  const hash = await digestPassword(account.salt, password);
  if (hash !== account.hash) return false;
  startSession(account.identifier);
  return true;
};

export const changeAdminPassword = async (currentPassword: string, newPassword: string): Promise<void> => {
  const session = readSession();
  const account = readAccount();
  if (!session || !account || session.identifier !== account.identifier) {
    throw new Error('Session expire ho gaya. Dobara login karein.');
  }
  if (newPassword.length < 6) throw new Error('Naya password kam se kam 6 characters ka ho.');
  const currentHash = await digestPassword(account.salt, currentPassword);
  if (currentHash !== account.hash) throw new Error('Purana password sahi nahi hai.');

  const salt = randomSalt();
  const hash = await digestPassword(salt, newPassword);
  writeAccount({ ...account, salt, hash, updatedAt: new Date().toISOString() });
};

export const logoutAdmin = (): void => {
  try {
    if (typeof window !== 'undefined') window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
};

/** Diagnostics only. */
export const hashForTest = (value: string): Promise<string> => sha256(value);
