import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { Doctor } from '../src/models/Doctor.js';
import { Appointment } from '../src/models/Appointment.js';

let pass = 0;
let fail = 0;

function report(label, expected, got) {
  if (expected === got) {
    pass += 1;
    console.log(`PASS  ${label}`);
  } else {
    fail += 1;
    console.log(`FAIL  ${label} :: expected "${expected}" got "${got}"`);
  }
}

async function expectInvalid(label, doc, expectedField) {
  const error = doc.validateSync();
  if (!error) {
    report(label, `validation error on ${expectedField}`, 'no error');
    return;
  }
  const paths = Object.keys(error.errors).sort().join(',');
  report(label, expectedField, paths);
}

await connectDatabase();

console.log('== indexes actually created in MongoDB ==');
for (const model of [User, Doctor, Appointment]) {
  const indexes = await model.collection.indexes();
  console.log(`  ${model.collection.collectionName}:`);
  for (const index of indexes) {
    console.log(`    ${JSON.stringify(index.key)} unique=${index.unique === true}`);
  }
}

console.log('== User validation ==');
await expectInvalid(
  'User rejects a malformed email',
  new User({ name: 'Test', email: 'not-an-email', passwordHash: 'x' }),
  'email'
);
await expectInvalid(
  'User requires a name',
  new User({ email: 'a@b.co', passwordHash: 'x' }),
  'name'
);
await expectInvalid(
  'User rejects an unknown role',
  new User({ name: 'Test', email: 'a@b.co', passwordHash: 'x', role: 'admin' }),
  'role'
);
const validUser = new User({ name: 'Test', email: 'a@b.co', passwordHash: 'x' });
report('User defaults role to patient', 'patient', validUser.role);
report(
  'User never serialises passwordHash',
  'undefined',
  String(validUser.toJSON().passwordHash)
);

console.log('== Doctor validation ==');
await expectInvalid(
  'Doctor rejects an unknown specialization',
  new Doctor({ name: 'Dr X', specialization: 'Astrology', consultationFee: 500 }),
  'specialization'
);
await expectInvalid(
  'Doctor rejects a negative fee',
  new Doctor({ name: 'Dr X', specialization: 'Cardiology', consultationFee: -50 }),
  'consultationFee'
);
await expectInvalid(
  'Doctor requires a name',
  new Doctor({ specialization: 'Cardiology', consultationFee: 500 }),
  'name'
);

console.log('== Appointment validation ==');
await expectInvalid(
  'Appointment rejects an off-pattern time slot',
  new Appointment({
    appointmentNo: 'MS1720000001',
    patientId: '6b17c18b26de208f07e07c1a',
    doctorId: '6b17c18b26de208f07e07c1b',
    date: new Date(),
    timeSlot: '14:00-14:30',
    visitType: 'video',
    fee: 100,
  }),
  'timeSlot'
);
await expectInvalid(
  'Appointment rejects an unknown visit type',
  new Appointment({
    appointmentNo: 'MS1720000001',
    patientId: '6b17c18b26de208f07e07c1a',
    doctorId: '6b17c18b26de208f07e07c1b',
    date: new Date(),
    timeSlot: '09:00-09:30',
    visitType: 'telepathy',
    fee: 100,
  }),
  'visitType'
);
await expectInvalid(
  'Appointment rejects an unknown status',
  new Appointment({
    appointmentNo: 'MS1720000001',
    patientId: '6b17c18b26de208f07e07c1a',
    doctorId: '6b17c18b26de208f07e07c1b',
    date: new Date(),
    timeSlot: '09:00-09:30',
    visitType: 'video',
    status: 'rescheduled',
    fee: 100,
  }),
  'status'
);
await expectInvalid(
  'Appointment rejects a malformed appointment number',
  new Appointment({
    appointmentNo: 'APT-1',
    patientId: '6b17c18b26de208f07e07c1a',
    doctorId: '6b17c18b26de208f07e07c1b',
    date: new Date(),
    timeSlot: '09:00-09:30',
    visitType: 'video',
    fee: 100,
  }),
  'appointmentNo'
);
await expectInvalid(
  'Appointment requires a doctor',
  new Appointment({
    appointmentNo: 'MS1720000001',
    date: new Date(),
    timeSlot: '09:00-09:30',
    visitType: 'video',
    fee: 100,
  }),
  'doctorId,patientId'
);

console.log(`\nPASS=${pass} FAIL=${fail}`);
await disconnectDatabase();
