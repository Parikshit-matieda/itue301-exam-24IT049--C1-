import mongoose from 'mongoose';
import { APPOINTMENT_STATUSES, TIME_SLOTS, VISIT_TYPES } from '../constants/booking.js';

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: {
      type: String,
      required: [true, 'Appointment number is required.'],
      unique: true,
      match: [/^MS[0-9]{10,}$/, 'Appointment number must look like MS1720000001.'],
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Patient is required.'],
      index: true,
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: [true, 'Doctor is required.'],
    },
    date: {
      type: Date,
      required: [true, 'Appointment date is required.'],
    },
    timeSlot: {
      type: String,
      required: [true, 'Time slot is required.'],
      enum: { values: TIME_SLOTS, message: 'Time slot is not one of the hospital slots.' },
    },
    visitType: {
      type: String,
      required: [true, 'Visit type is required.'],
      enum: { values: VISIT_TYPES, message: 'Visit type must be in-person or video.' },
    },
    status: {
      type: String,
      required: true,
      enum: { values: APPOINTMENT_STATUSES, message: 'Unknown appointment status.' },
      default: 'booked',
    },
    // Always computed on the server from the doctor's fee.
    fee: {
      type: Number,
      required: [true, 'Fee is required.'],
      min: [0, 'Fee cannot be negative.'],
    },
  },
  { timestamps: true }
);

// One doctor cannot hold two appointments in the same slot on the same day.
appointmentSchema.index({ doctorId: 1, date: 1, timeSlot: 1 });
// Patient history, newest first.
appointmentSchema.index({ patientId: 1, date: -1 });

export const Appointment = mongoose.model('Appointment', appointmentSchema);
