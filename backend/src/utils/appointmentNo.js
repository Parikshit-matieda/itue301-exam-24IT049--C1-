/**
 * Appointment numbers look like MS1720000001: MS + an epoch-based 10+ digit
 * number with a small random suffix to keep concurrent bookings distinct.
 */
export function generateAppointmentNo() {
  const stamp = String(Date.now()).slice(-9);
  const suffix = String(Math.floor(Math.random() * 90) + 10);
  return `MS${stamp}${suffix}`;
}

export default generateAppointmentNo;
