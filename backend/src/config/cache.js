import NodeCache from 'node-cache';

/**
 * Task 5 — in-process cache for the public doctor directory.
 * 60 s TTL: the directory rarely changes, but a doctor toggling availability
 * must not stay hidden from patients for longer than a minute.
 */
export const CACHE_KEYS = Object.freeze({ DOCTORS_ALL: 'doctors:all' });

export const CACHE_TTL_SECONDS = 60;

export const doctorsCache = new NodeCache({
  stdTTL: CACHE_TTL_SECONDS,
  checkperiod: 30,
  useClones: false,
});

/** Called by any write that changes the directory. */
export function invalidateDoctorsCache() {
  return doctorsCache.del(CACHE_KEYS.DOCTORS_ALL);
}

export default doctorsCache;
