import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { Doctor } from '../src/models/Doctor.js';
import { User } from '../src/models/User.js';
import { Appointment } from '../src/models/Appointment.js';
import { calculatePayableFee } from '../src/utils/fee.js';

const DOCTORS = [
  {
    name: 'Dr. Arjun Mehta',
    specialization: 'Cardiology',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Neha Rao',
    specialization: 'Dermatology',
    consultationFee: 600,
    isAvailable: true,
  },
  {
    name: 'Dr. Vikram Shah',
    specialization: 'Orthopaedics',
    consultationFee: 1200,
    isAvailable: false,
  },
];

function atUtcMidnight(daysFromToday) {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + daysFromToday);
  return date;
}

async function seed() {
  await connectDatabase();

  await Promise.all([
    Appointment.deleteMany({}),
    Doctor.deleteMany({}),
    User.deleteMany({}),
  ]);

  const doctors = await Doctor.insertMany(DOCTORS);

  // Two patient accounts (useful for the 403 "not your appointment" test) and
  // two doctor accounts (each doctor only ever sees their own queue).
  const patient = await User.create({
    name: 'Priya Sharma',
    email: 'patient@medislot.test',
    passwordHash: await User.hashPassword('Patient@123'),
    role: 'patient',
  });

  await User.create({
    name: 'Rohan Iyer',
    email: 'patient2@medislot.test',
    passwordHash: await User.hashPassword('Patient2@123'),
    role: 'patient',
  });

  await User.create({
    name: 'Dr. Arjun Mehta',
    email: 'dr.arjun@medislot.test',
    passwordHash: await User.hashPassword('Doctor@123'),
    role: 'doctor',
    doctorId: doctors[0]._id,
  });

  await User.create({
    name: 'Dr. Neha Rao',
    email: 'dr.neha@medislot.test',
    passwordHash: await User.hashPassword('Doctor2@123'),
    role: 'doctor',
    doctorId: doctors[1]._id,
  });

  const seedAppointments = [
    { doctor: doctors[0], day: 2, timeSlot: '10:30-11:00', visitType: 'in-person', status: 'booked' },
    { doctor: doctors[1], day: 0, timeSlot: '09:30-10:00', visitType: 'video', status: 'checked-in' },
    { doctor: doctors[0], day: 0, timeSlot: '11:00-11:30', visitType: 'video', status: 'in-consultation' },
    { doctor: doctors[1], day: -6, timeSlot: '12:00-12:30', visitType: 'in-person', status: 'completed' },
    { doctor: doctors[2], day: -12, timeSlot: '09:00-09:30', visitType: 'in-person', status: 'cancelled' },
  ];

  let appointmentCount = 0;
  for (const [index, item] of seedAppointments.entries()) {
    await Appointment.create({
      appointmentNo: `MS${Date.now()}${String(index).padStart(2, '0')}${String(appointmentCount++)}`,
      patientId: patient._id,
      doctorId: item.doctor._id,
      date: atUtcMidnight(item.day),
      timeSlot: item.timeSlot,
      visitType: item.visitType,
      status: item.status,
      fee: calculatePayableFee(item.doctor.consultationFee, item.visitType),
    });
  }

  console.log(
    `[seed] ${doctors.length} doctors, ${await User.countDocuments()} users, ` +
      `${seedAppointments.length} appointments`
  );
  console.log('[seed] patient@medislot.test / Patient@123          (Priya Sharma)');
  console.log('[seed] patient2@medislot.test / Patient2@123        (Rohan Iyer)');
  console.log('[seed] dr.arjun@medislot.test / Doctor@123           (Dr. Arjun Mehta)');
  console.log('[seed] dr.neha@medislot.test / Doctor2@123           (Dr. Neha Rao)');

  await disconnectDatabase();
}

seed().catch(async (error) => {
  console.error('[seed] failed:', error);
  await disconnectDatabase();
  process.exit(1);
});
