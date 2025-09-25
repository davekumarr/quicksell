// src/dataGenerator.js
export const TOTAL_RECORDS = 1_000_000;

// Small pools (you can extend these)
const FIRST_NAMES = ['John','Jane','Michael','Sarah','David','Emily','Robert','Lisa','James','Mary','Amit','Neha','Arjun','Priya'];
const LAST_NAMES  = ['Smith','Johnson','Williams','Brown','Jones','Garcia','Miller','Davis','Rodriguez','Martinez','Kumar','Sharma','Patel','Singh'];
const DOMAINS     = ['gmail.com','yahoo.com','hotmail.com','outlook.com','company.com'];
const ADDED_BY    = ['Kartikey Mishra','Admin User','Sales Team','Support Team','Marketing Team'];

function rnd(seed, offset = 0) {
  // single-call deterministic pseudo-random based on seed+offset
  let x = (seed + offset) | 0;
  x = Math.imul(x ^ (x >>> 15), x | 1);
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
}

export function generateCustomer(id) {
  // id is expected to be >= 1
  const first = FIRST_NAMES[Math.floor(rnd(id, 1) * FIRST_NAMES.length)];
  const last  = LAST_NAMES[Math.floor(rnd(id, 2) * LAST_NAMES.length)];
  const domain = DOMAINS[Math.floor(rnd(id, 3) * DOMAINS.length)];
  const name = `${first} ${last}`;

  // email: include id modulo for variety and avoid collisions
  const email = `${first.toLowerCase()}.${last.toLowerCase()}${id % 1000}@${domain}`;

  // phone: deterministic 10-digit local number with +91 country code
  const base = Math.floor(600000000 + Math.floor(rnd(id, 4) * 400000000)); // 9 digits -> pad to 10
  const phone = '+91' + String(base).padStart(9, '0');

  // score 0-99
  const score = Math.floor(rnd(id, 5) * 100);

  // lastMessageAt: within last 30 days
  const msAgo = Math.floor(rnd(id, 6) * 30 * 24 * 60 * 60 * 1000);
  const lastMessageAt = Date.now() - msAgo;

  const addedBy = ADDED_BY[Math.floor(rnd(id, 7) * ADDED_BY.length)];

  const avatar = (first[0] || '?') + (last[0] || '?');

  return {
    id,
    name,
    phone,
    email,
    score,
    lastMessageAt, // timestamp (number)
    addedBy,
    avatar
  };
}
