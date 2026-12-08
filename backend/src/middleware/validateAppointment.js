import { TIME_SLOTS, VISIT_TYPES } from '../constants/booking.js';

const OBJECT_ID = /^[a-f0-9]{24}$/i;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates the booking payload before it reaches MongoDB, so a bad request
 * costs no database round trip.
 */
export function validateAppointment(req, res, next) {
  const errors = [];
  const { doctorId, date, timeSlot, visitType } = req.body ?? {};

  if (!doctorId || !OBJECT_ID.test(String(doctorId))) {
    errors.push('doctorId must be a valid 24-character doctor id.');
  }

  if (!date) {
    errors.push('date is required (YYYY-MM-DD).');
  } else if (!DATE_ONLY.test(String(date))) {
    errors.push('date must use the YYYY-MM-DD format.');
  } else {
    const parsed = new Date(`${date}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime())) {
      errors.push('date is not a real calendar date.');
    } else {
      const today = new Date();
      today.setUTCHours(0, 0, 0, 0);
      if (parsed < today) errors.push('date cannot be in the past.');
    }
  }

  if (!timeSlot) {
    errors.push('timeSlot is required.');
  } else if (!TIME_SLOTS.includes(timeSlot)) {
    errors.push(`timeSlot must be one of: ${TIME_SLOTS.join(', ')}.`);
  }

  if (!visitType) {
    errors.push('visitType is required.');
  } else if (!VISIT_TYPES.includes(visitType)) {
    errors.push(`visitType must be one of: ${VISIT_TYPES.join(', ')}.`);
  }

  if (errors.length > 0) {
    return res.status(400).json({ success: false, message: errors.join(' ') });
  }

  return next();
}

export default validateAppointment;
