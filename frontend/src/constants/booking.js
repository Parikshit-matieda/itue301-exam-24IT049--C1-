export const TIME_SLOTS = [
  '09:00-09:30',
  '09:30-10:00',
  '10:00-10:30',
  '10:30-11:00',
  '11:00-11:30',
  '11:30-12:00',
  '12:00-12:30',
  '12:30-13:00',
];

export const VISIT_TYPES = ['in-person', 'video'];

export const APPOINTMENT_STATUSES = [
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
];

// Mirrors backend/src/constants/booking.js: the only legal forward step.
export const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};
