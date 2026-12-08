import { EventEmitter } from 'node:events';

/**
 * Task 5 — application-level event bus for appointment lifecycle events.
 * The HTTP handler emits and moves on; listeners run afterwards, so reminder
 * work (SMS/email in a real hospital system) never slows down the response.
 */
export const appointmentEvents = new EventEmitter();

export const REMINDER_DELAY_MS = 2000;

/**
 * Registers the 'appointment-booked' listener: a 2-second reminder that the
 * patient's slot is confirmed. `setTimeout(...).unref()` keeps the timer from
 * holding the process open during shutdown.
 */
export function registerAppointmentListeners() {
  appointmentEvents.on('appointment-booked', (appointment) => {
    // eslint-disable-next-line no-console
    console.log(
      `[events] appointment-booked ${appointment.appointmentNo} (${appointment.doctorName}, ` +
        `${appointment.date} ${appointment.timeSlot}, patient ${appointment.patientId}) — ` +
        `reminder scheduled in ${REMINDER_DELAY_MS}ms`
    );

    setTimeout(() => {
      // eslint-disable-next-line no-console
      console.log(
        `[reminder] slot confirmed for ${appointment.appointmentNo}: ` +
          `reminder sent to patient ${appointment.patientId} for ${appointment.date} ${appointment.timeSlot}.`
      );
    }, REMINDER_DELAY_MS).unref();
  });

  return appointmentEvents;
}

export default appointmentEvents;
