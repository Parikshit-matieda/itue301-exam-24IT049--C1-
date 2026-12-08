import mongoose from 'mongoose';
import { Appointment } from '../models/Appointment.js';
import { Doctor } from '../models/Doctor.js';
import { NEXT_STATUS } from '../constants/booking.js';
import { calculatePayableFee } from '../utils/fee.js';
import { generateAppointmentNo } from '../utils/appointmentNo.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';
import { appointmentEvents } from '../events/appointmentEvents.js';

const DOCTOR_FIELDS = 'name specialization consultationFee';

function toDoctorDate(dateOnly) {
  return new Date(`${dateOnly}T00:00:00.000Z`);
}

/**
 * POST /api/v1/appointments  (patient)
 * body: { doctorId, date, timeSlot, visitType }
 * The fee is always computed here from the doctor record.
 */
export const createAppointment = asyncHandler(async (req, res) => {
  const { doctorId, date, timeSlot, visitType } = req.body;

  if (!mongoose.isValidObjectId(doctorId)) {
    throw httpError(400, 'doctorId must be a valid doctor id.');
  }

  const doctor = await Doctor.findById(doctorId);
  if (!doctor) throw httpError(404, 'Doctor not found.');
  if (!doctor.isAvailable) {
    throw httpError(400, 'This doctor is not accepting new appointments.');
  }

  const appointmentDate = toDoctorDate(date);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  if (appointmentDate < today) throw httpError(400, 'date cannot be in the past.');

  const clash = await Appointment.exists({
    doctorId: doctor._id,
    date: appointmentDate,
    timeSlot,
    status: { $ne: 'cancelled' },
  });
  if (clash) {
    throw httpError(409, 'That slot is already taken. Please pick another time slot.');
  }

  const appointment = await Appointment.create({
    appointmentNo: generateAppointmentNo(),
    patientId: req.user.id,
    doctorId: doctor._id,
    date: appointmentDate,
    timeSlot,
    visitType,
    status: 'booked',
    fee: calculatePayableFee(doctor.consultationFee, visitType),
  });

  const populated = await appointment.populate('doctorId', DOCTOR_FIELDS);

  // Task 5: fire-and-forget event; the 2-second reminder runs in a listener,
  // so the patient's response is never delayed by it.
  appointmentEvents.emit('appointment-booked', {
    appointmentNo: appointment.appointmentNo,
    patientId: String(appointment.patientId),
    doctorName: doctor.name,
    date,
    timeSlot,
  });

  res.status(201).json({ success: true, appointment: populated });
});

/**
 * GET /api/v1/appointments/my  (patient)
 * Newest first, doctor details inlined for the card.
 */
export const listMyAppointments = asyncHandler(async (req, res) => {
  const appointments = await Appointment.find({ patientId: req.user.id })
    .populate('doctorId', DOCTOR_FIELDS)
    .sort({ date: -1, createdAt: -1 })
    .lean();

  res.status(200).json({ success: true, count: appointments.length, appointments });
});

/**
 * GET /api/v1/appointments  (doctor)
 * The signed-in doctor's queue; optional ?status= and ?date= filters.
 */
export const listDoctorAppointments = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ _id: req.doctorId });
  if (!doctor) throw httpError(404, 'No doctor profile is linked to this account.');

  const query = { doctorId: doctor._id };
  if (req.query.status) query.status = req.query.status;
  if (req.query.date) query.date = toDoctorDate(req.query.date);

  const appointments = await Appointment.find(query)
    .populate('patientId', 'name email')
    .sort({ date: 1, timeSlot: 1 })
    .lean();

  res.status(200).json({ success: true, count: appointments.length, appointments });
});

/**
 * PATCH /api/v1/appointments/:id/cancel  (patient, owner only)
 * Only a `booked` appointment can be cancelled.
 */
export const cancelAppointment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw httpError(400, ':id is not a valid appointment id.');

  const appointment = await Appointment.findById(id);
  if (!appointment) throw httpError(404, 'Appointment not found.');

  if (String(appointment.patientId) !== String(req.user.id)) {
    throw httpError(403, 'You can only cancel your own appointments.');
  }
  if (appointment.status !== 'booked') {
    throw httpError(400, `Only a booked appointment can be cancelled (current: ${appointment.status}).`);
  }

  appointment.status = 'cancelled';
  await appointment.save();

  const populated = await appointment.populate('doctorId', DOCTOR_FIELDS);
  res.status(200).json({ success: true, appointment: populated });
});

/**
 * PATCH /api/v1/appointments/:id/status  (doctor, own queue only)
 * body: { status } — must be the next status in the chain.
 */
export const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body ?? {};

  if (!mongoose.isValidObjectId(id)) throw httpError(400, ':id is not a valid appointment id.');
  if (!status) throw httpError(400, 'status is required.');

  const appointment = await Appointment.findById(id);
  if (!appointment) throw httpError(404, 'Appointment not found.');

  if (String(appointment.doctorId) !== String(req.doctorId)) {
    throw httpError(403, 'This appointment belongs to another doctor.');
  }

  const expectedNext = NEXT_STATUS[appointment.status];
  if (!expectedNext) {
    throw httpError(400, `A ${appointment.status} appointment cannot change status.`);
  }
  if (status !== expectedNext) {
    throw httpError(
      400,
      `Status can only move forward: ${appointment.status} -> ${expectedNext}.`
    );
  }

  appointment.status = status;
  await appointment.save();

  const populated = await appointment.populate('patientId', 'name email');
  res.status(200).json({ success: true, appointment: populated });
});
