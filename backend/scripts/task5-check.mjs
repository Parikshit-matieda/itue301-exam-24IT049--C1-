/**
 * Task 5 evidence: cache MISS/HIT on GET /doctors, cache invalidation on the
 * availability toggle, and the appointment-booked event round trip.
 * Run with the API already listening: node scripts/task5-check.mjs
 */
const BASE = process.env.API_BASE ?? 'http://127.0.0.1:5000/api/v1';
const PATIENT = { email: 'patient@medislot.test', password: 'Patient@123' };
const DOCTOR = { email: 'dr.arjun@medislot.test', password: 'Doctor@123' };

const rows = [];
function record(step, expected, actual, extra = '') {
  const ok = String(expected) === String(actual);
  rows.push(ok);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${step.padEnd(46)} expected=${expected} actual=${actual} ${extra}`);
}

async function login(creds) {
  const res = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(creds),
  });
  const body = await res.json();
  return { status: res.status, token: body.token, user: body.user };
}

async function timedGetDoctors() {
  const startedAt = process.hrtime.bigint();
  const res = await fetch(`${BASE}/doctors`);
  const body = await res.json();
  const ms = Number(process.hrtime.bigint() - startedAt) / 1e6;
  return { status: res.status, cache: res.headers.get('x-cache'), ms, doctors: body.doctors ?? [] };
}

const patient = await login(PATIENT);
record('patient login', 200, patient.status);
const doctor = await login(DOCTOR);
record('doctor login', 200, doctor.status);

// Doctor id: prefer the queue (authoritative), fall back to the name.
const queueRes = await fetch(`${BASE}/appointments`, {
  headers: { Authorization: `Bearer ${doctor.token}` },
});
const queue = await queueRes.json();
let doctorId = queue.appointments?.[0]?.doctorId;
if (!doctorId) {
  const listing = await timedGetDoctors();
  const found = listing.doctors.find((d) => /arjun/i.test(d.name));
  doctorId = found?.id ?? found?._id;
}
record('resolved the signed-in doctor id', 'yes', doctorId ? 'yes' : 'no', doctorId ?? '');

// Force a known-cold cache so the MISS/HIT measurement is reproducible:
// an availability write invalidates the entry (Task 5).
const prime = await fetch(`${BASE}/doctors/${doctorId}`, {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${doctor.token}` },
  body: JSON.stringify({ isAvailable: true }),
});
record('primed cache with an availability write', 200, prime.status);

// --- cache: MISS then HIT ---------------------------------------------------
const miss = await timedGetDoctors();
record('GET /doctors (first call)', 'MISS', miss.cache, `in ${miss.ms.toFixed(1)}ms`);
const hit = await timedGetDoctors();
record('GET /doctors (second call)', 'HIT', hit.cache, `in ${hit.ms.toFixed(1)}ms`);
record('HIT is faster than MISS', 'yes', hit.ms < miss.ms ? 'yes' : 'no',
  `(${miss.ms.toFixed(1)}ms -> ${hit.ms.toFixed(1)}ms)`);

// --- toggle is refused for the wrong role -----------------------------------
const patientToggle = await fetch(`${BASE}/doctors/${doctorId}`, {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${patient.token}` },
  body: JSON.stringify({ isAvailable: false }),
});
record('PATCH /doctors/:id as patient', 403, patientToggle.status);

// --- toggle invalidates the cache -------------------------------------------
const off = await fetch(`${BASE}/doctors/${doctorId}`, {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${doctor.token}` },
  body: JSON.stringify({ isAvailable: false }),
});
const offBody = await off.json();
record('PATCH /doctors/:id as owner doctor', 200, off.status);
record('toggle reports the invalidation', 'INVALIDATED', off.headers.get('x-cache'));
record('doctor is now unavailable', false, offBody.doctor?.isAvailable);

const afterToggle = await timedGetDoctors();
record('GET /doctors after toggle', 'MISS', afterToggle.cache, `in ${afterToggle.ms.toFixed(1)}ms`);
const listed = afterToggle.doctors.find((d) => String(d.id ?? d._id) === String(doctorId));
record('new availability visible immediately', false, listed?.isAvailable);

const backOn = await fetch(`${BASE}/doctors/${doctorId}`, {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${doctor.token}` },
  body: JSON.stringify({ isAvailable: true }),
});
record('PATCH back to available', 200, backOn.status);

// --- booking emits the event (reminder is logged 2 s later) -----------------
let booked = null;
for (let offset = 7; offset <= 16 && !booked; offset += 1) {
  const day = new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
  const startedAt = process.hrtime.bigint();
  const res = await fetch(`${BASE}/appointments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${patient.token}` },
    body: JSON.stringify({ doctorId, date: day, timeSlot: '11:00-11:30', visitType: 'in-person' }),
  });
  const ms = Number(process.hrtime.bigint() - startedAt) / 1e6;
  if (res.status === 201) booked = { body: await res.json(), ms, day };
}
record('POST /appointments', 201, booked ? 201 : 'not created');
if (booked) {
  console.log(`      appointmentNo=${booked.body.appointment.appointmentNo} date=${booked.day} ` +
    `fee=${booked.body.appointment.fee} responded in ${booked.ms.toFixed(1)}ms`);
  record('booking response not delayed by reminder', 'yes', booked.ms < 2000 ? 'yes' : 'no');
}

console.log('\n>>> waiting 2.5s for the reminder listener to log …\n');
await new Promise((resolve) => setTimeout(resolve, 2500));

// --- TTL expiry -------------------------------------------------------------
if (process.env.SKIP_TTL !== '1') {
  await timedGetDoctors();
  console.log('>>> waiting 61s for the 60s TTL to expire …');
  await new Promise((resolve) => setTimeout(resolve, 61_000));
  const expired = await timedGetDoctors();
  record('GET /doctors after 60s TTL', 'MISS', expired.cache, `in ${expired.ms.toFixed(1)}ms`);
}

const passed = rows.filter(Boolean).length;
console.log(`\nPASS=${passed} FAIL=${rows.length - passed}`);
