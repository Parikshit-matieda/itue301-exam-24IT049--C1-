import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest } from '../api/client.js';
import { TIME_SLOTS, VISIT_TYPES } from '../constants/booking.js';
import { calculatePayableFee } from '../utils/fee.js';
import { formatCurrency, todayInputValue } from '../utils/format.js';

export default function BookAppointmentPage() {
  const { token } = useAuth();

  const [doctors, setDoctors] = useState([]);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');

  // Controlled form inputs.
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState(VISIT_TYPES[0]);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [booked, setBooked] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadDoctors() {
      try {
        const data = await apiRequest('/api/v1/doctors');
        if (!active) return;
        const list = data?.doctors ?? [];
        setDoctors(list);
        const firstAvailable = list.find((doctor) => doctor.isAvailable !== false);
        if (firstAvailable) setDoctorId(firstAvailable._id);
      } catch (err) {
        if (active) setDoctorsError(err.message);
      } finally {
        if (active) setDoctorsLoading(false);
      }
    }

    loadDoctors();
    return () => {
      active = false;
    };
  }, []);

  // Derived during render from the selected doctor + visit type — not state.
  const selectedDoctor = doctors.find((doctor) => doctor._id === doctorId) ?? null;
  const payableFee = selectedDoctor
    ? calculatePayableFee(selectedDoctor.consultationFee, visitType)
    : null;

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setFormError('');
    setBooked(null);

    try {
      const data = await apiRequest('/api/v1/appointments', {
        method: 'POST',
        token,
        body: {
          doctorId,
          date,
          timeSlot,
          visitType,
          // fee is deliberately not sent: the server computes it.
        },
      });
      setBooked(data?.appointment ?? null);
    } catch (err) {
      setFormError(err.message || 'Could not book this appointment.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="page">
      <header className="page__head">
        <p className="eyebrow">New appointment</p>
        <h1>Book an appointment</h1>
        <p className="muted">Pick a doctor, a day and a slot. Video visits are 10% cheaper.</p>
      </header>

      <div className="split">
        <form className="card form" onSubmit={handleSubmit}>
          <label className="field">
            <span>Doctor</span>
            <select
              name="doctor"
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
              disabled={doctorsLoading || doctors.length === 0}
              required
            >
              {doctorsLoading && <option value="">Loading doctors…</option>}
              {!doctorsLoading && doctors.length === 0 && (
                <option value="">No doctors available</option>
              )}
              {doctors.map((doctor) => (
                <option
                  key={doctor._id}
                  value={doctor._id}
                  disabled={doctor.isAvailable === false}
                >
                  {doctor.name} · {doctor.specialization} · ₹
                  {doctor.consultationFee}
                  {doctor.isAvailable === false ? ' (unavailable)' : ''}
                </option>
              ))}
            </select>
          </label>

          {doctorsError && (
            <p className="alert alert--error">Could not load doctors: {doctorsError}</p>
          )}

          <label className="field">
            <span>Date</span>
            <input
              type="date"
              name="date"
              value={date}
              min={todayInputValue()}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </label>

          <label className="field">
            <span>Time slot</span>
            <select
              name="timeSlot"
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
            >
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </label>

          <fieldset className="field field--group">
            <legend>Visit type</legend>
            {VISIT_TYPES.map((type) => (
              <label key={type} className="radio">
                <input
                  type="radio"
                  name="visitType"
                  value={type}
                  checked={visitType === type}
                  onChange={(e) => setVisitType(e.target.value)}
                />
                <span>{type}</span>
              </label>
            ))}
          </fieldset>

          <p className="fee-line">
            Payable fee: <strong>{payableFee === null ? '₹—' : formatCurrency(payableFee)}</strong>
          </p>

          {formError && <p className="alert alert--error">{formError}</p>}

          {booked && (
            <p className="alert alert--success">
              Appointment confirmed. Your appointment number is{' '}
              <strong>{booked.appointmentNo}</strong>.
            </p>
          )}

          <button
            type="submit"
            className="btn btn--primary"
            disabled={submitting || !doctorId || !date}
          >
            {submitting ? 'Booking…' : 'Confirm booking'}
          </button>
        </form>

        <aside className="card summary">
          <h2>Booking summary</h2>
          <dl className="summary__list">
            <div>
              <dt>Doctor</dt>
              <dd>{selectedDoctor ? selectedDoctor.name : '—'}</dd>
            </div>
            <div>
              <dt>Specialization</dt>
              <dd>{selectedDoctor ? selectedDoctor.specialization : '—'}</dd>
            </div>
            <div>
              <dt>Date</dt>
              <dd>{date || '—'}</dd>
            </div>
            <div>
              <dt>Slot</dt>
              <dd>{timeSlot}</dd>
            </div>
            <div>
              <dt>Visit type</dt>
              <dd>{visitType}</dd>
            </div>
            <div>
              <dt>Consultation fee</dt>
              <dd>
                {selectedDoctor ? formatCurrency(selectedDoctor.consultationFee) : '—'}
              </dd>
            </div>
            <div>
              <dt>Payable</dt>
              <dd>{payableFee === null ? '—' : formatCurrency(payableFee)}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </section>
  );
}
