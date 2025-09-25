// src/data.worker.js
import { generateCustomer, TOTAL_RECORDS } from './datagenerator.js';

let TOTAL = TOTAL_RECORDS;
let lastMatches = null; // array of numeric ids (JS Array) or null -> means "all"

self.onmessage = async (e) => {
  try {
    const msg = e.data;
    if (!msg || !msg.type) return;

    if (msg.type === 'init') {
      TOTAL = msg.totalRecords || TOTAL_RECORDS;
      // do nothing expensive on init
      self.postMessage({ type: 'ready', total: TOTAL });
    }

    if (msg.type === 'search') {
      const q = (msg.query || '').trim();
      if (!q) {
        lastMatches = null; // means "all"
        self.postMessage({ type: 'resultAll', total: TOTAL });
        return;
      }

      const qLower = q.toLowerCase();
      const CHUNK = 50_000; // chunk size to avoid blocking too long
      const matches = [];
      for (let start = 1; start <= TOTAL; start += CHUNK) {
        const end = Math.min(start + CHUNK - 1, TOTAL);
        for (let id = start; id <= end; id++) {
          const c = generateCustomer(id);
          if (
            c.name.toLowerCase().includes(qLower) ||
            c.email.toLowerCase().includes(qLower) ||
            c.phone.includes(q)
          ) {
            matches.push(id);
          }
        }
        // progress update
        self.postMessage({ type: 'progress', processed: end, found: matches.length });
        await new Promise(r => setTimeout(r, 0)); // yield to event loop
      }

      lastMatches = matches; // keep in worker memory
      // convert to Uint32Array for transfer
      const out = new Uint32Array(matches.length);
      for (let i = 0; i < matches.length; i++) out[i] = matches[i];
      self.postMessage({ type: 'result', ids: out.buffer }, [out.buffer]);
    }

    if (msg.type === 'sort') {
      const { key, direction = 'asc' } = msg;
      // If no matches currently, treat as full set
      let idsArr = lastMatches ? lastMatches.slice() : null;

      if (!idsArr) {
        // create ids for entire range (but as array)
        idsArr = new Array(TOTAL);
        for (let i = 0; i < TOTAL; i++) idsArr[i] = i + 1;
      }

      // sort in chunks to avoid guard timeouts (still heavy for 1M)
      // We'll do a straightforward sort but must be aware it can be slow on 1M
      const compareFn = (aId, bId) => {
        const a = generateCustomer(aId);
        const b = generateCustomer(bId);
        let aVal = a[key];
        let bVal = b[key];

        // numeric date/score handling
        if (key === 'lastMessageAt' || key === 'score') {
          aVal = Number(aVal);
          bVal = Number(bVal);
        } else {
          aVal = String(aVal).toLowerCase();
          bVal = String(bVal).toLowerCase();
        }

        if (aVal < bVal) return direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return direction === 'asc' ? 1 : -1;
        return 0;
      };

      // perform sort (may take some time for very large arrays)
      // Post a "sorting" progress message first
      self.postMessage({ type: 'sorting', note: `Sorting ${idsArr.length} items by ${key} ${direction}` });

      idsArr.sort(compareFn);

      lastMatches = idsArr;
      const out = new Uint32Array(idsArr.length);
      for (let i = 0; i < idsArr.length; i++) out[i] = idsArr[i];
      self.postMessage({ type: 'result', ids: out.buffer }, [out.buffer]);
    }
  } catch (err) {
    self.postMessage({ type: 'error', error: String(err) });
  }
};