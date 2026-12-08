import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { STATUS_COLOURS } from '../components/AppointmentCard.jsx';
import { NEXT_STATUS } from '../constants/booking.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatCurrency, formatDate } from '../utils/format.js';

const LOAD_ERROR = 'Unable to load your queue. Please try again.';

export default function DoctorPanel() {
  const { role, user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState('');

  const isDoctor = role === 'doctor';

  // GET /api/v1/appointments (doctor) -> the signed-in doctor's own queue,
  // populated with each patient's name and email.
  useEffect(() => {
    if (!isDoctor) return undefined;
    let active = true;

    async function loadQueue() {
      setLoading(true);
      setError('');

      try {
        const data = await apiRequest('/api/v1/appointments', { token });
        if (!active) return;
        setAppointments(Array.isArray(data?.appointments) ? data.appointments : []);
      } catch (err) {
        if (!active) return;
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError(
          err.status === 403 || err.status === 404
            ? 'This account is not linked to a doctor profile.'
            : LOAD_ERROR
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadQueue();
    return () => {
      active = false;
    };
  }, [isDoctor, token, logout, navigate]);

  // PATCH /api/v1/appointments/:id/status — the server rejects anything that is
  // not the next status in the chain, so the button only offers that one.
  async function handleAdvance(appointment) {
    const next = NEXT_STATUS[appointment.status];
    if (!next || busyId) return;

    setBusyId(appointment._id);
    setNotice('');

    try {
      const data = await apiRequest(`/api/v1/appointments/${appointment._id}/status`, {
        method: 'PATCH',
        token,
        body: { status: next },
      });

      const updated = data?.appointment;
      if (updated) {
        setAppointments((previous) =>
          previous.map((item) => (item._id === updated._id ? { ...item, ...updated } : item))
        );
      }
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setNotice(err.message || 'Could not update this appointment.');
    } finally {
      setBusyId(null);
    }
  }

  // Role restriction: only doctors may see the panel.
  if (!isDoctor) {
    return <Navigate to="/my-appointments" replace />;
  }

  return (
    <section className="page">
      <header className="page__head">
        <p className="eyebrow">Doctor tools</p>
        <h1>Patient queue</h1>
        <p className="muted">
          Signed in as {user?.name ?? 'doctor'} — every appointment booked with you, soonest
          first. Move each patient through booked → checked-in → in-consultation → completed.
        </p>
      </header>

      {notice && <p className="alert alert--error">{notice}</p>}

      {loading && <p className="state state--loading">Loading your queue…</p>}

      {!loading && error && <p className="alert alert--error">{error}</p>}

      {!loading && !error && appointments.length === 0 && (
        <p className="state">No patients have booked with you yet.</p>
      )}

      {!loading && !error && appointments.length > 0 && (
        <>
          <div className="filters">
            <p className="filters__count" style={{ marginLeft: 0 }}>
              Showing {appointments.length} appointment
              {appointments.length === 1 ? '' : 's'}
            </p>
          </div>

          <div className="appointment-list">
            {appointments.map((appointment) => {
              const next = NEXT_STATUS[appointment.status];
              const pill = STATUS_COLOURS[appointment.status] ?? STATUS_COLOURS.cancelled;

              return (
                <article key={appointment._id} className="appointment-card">
                  <header className="appointment-card__head">
                    <div>
                      <p className="appointment-card__no">{appointment.appointmentNo}</p>
                      <h3 className="appointment-card__doctor">
                        {appointment.patientId?.name ?? 'Patient'}
                      </h3>
                      {appointment.patientId?.email && (
                        <p className="muted">{appointment.patientId.email}</p>
                      )}
                    </div>
                    <span className="status-pill" style={pill}>
                      {appointment.status}
                    </span>
                  </header>

                  <dl className="appointment-card__meta">
                    <div>
                      <dt>Date</dt>
                      <dd>{formatDate(appointment.date)}</dd>
                    </div>
                    <div>
                      <dt>Time slot</dt>
                      <dd>{appointment.timeSlot}</dd>
                    </div>
                    <div>
                      <dt>Visit type</dt>
                      <dd className="appointment-card__visit">
                        {appointment.visitType}
                        {appointment.visitType === 'video' && (
                          <span className="video-tag">VIDEO</span>
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt>Fee</dt>
                      <dd>{formatCurrency(appointment.fee)}</dd>
                    </div>
                  </dl>

                  {next && (
                    <div className="appointment-card__actions">
                      <button
                        type="button"
                        className="btn btn--primary btn--small"
                        disabled={busyId === appointment._id}
                        onClick={() => handleAdvance(appointment)}
                      >
                        {busyId === appointment._id ? 'Updating…' : `Mark ${next}`}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
