import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard.jsx';
import { apiRequest } from '../api/client.js';
import { APPOINTMENT_STATUSES, VISIT_TYPES } from '../constants/booking.js';
import { useAuth } from '../context/AuthContext.jsx';

const LOAD_ERROR = 'Unable to load your appointments. Please try again.';

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Client-side filters: they only narrow the already-fetched array.
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  const [cancellingId, setCancellingId] = useState(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;

    async function loadAppointments() {
      setLoading(true);
      setError('');

      try {
        const data = await apiRequest('/api/v1/appointments/my', { token });
        if (!active) return;
        setAppointments(Array.isArray(data?.appointments) ? data.appointments : []);
      } catch (err) {
        if (!active) return;
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError(LOAD_ERROR);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAppointments();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const visibleAppointments = useMemo(
    () =>
      appointments.filter(
        (appointment) =>
          (statusFilter === 'All' || appointment.status === statusFilter) &&
          (typeFilter === 'All' || appointment.visitType === typeFilter)
      ),
    [appointments, statusFilter, typeFilter]
  );

  async function handleCancel(appointmentNo) {
    const target = appointments.find((item) => item.appointmentNo === appointmentNo);
    if (!target || cancellingId) return;

    setCancellingId(target._id);
    setNotice('');

    try {
      const data = await apiRequest(`/api/v1/appointments/${target._id}/cancel`, {
        method: 'PATCH',
        token,
      });

      const updated = data?.appointment;
      if (updated) {
        // Patch the one row in state — no full re-fetch.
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
      setNotice(err.message || 'Could not cancel this appointment.');
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <section className="page">
      <header className="page__head">
        <p className="eyebrow">Patient portal</p>
        <h1>My appointments</h1>
        <p className="muted">Everything you have booked, newest first.</p>
      </header>

      <div className="filters">
        <label className="field field--inline">
          <span>Status</span>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All</option>
            {APPOINTMENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>

        <label className="field field--inline">
          <span>Visit type</span>
          <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
            <option value="All">All</option>
            {VISIT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </label>

        <p className="filters__count">
          Showing {visibleAppointments.length} of {appointments.length}
        </p>
      </div>

      {notice && <p className="alert alert--error">{notice}</p>}

      {loading && <p className="state state--loading">Loading your appointments…</p>}

      {!loading && error && <p className="alert alert--error">{error}</p>}

      {!loading && !error && appointments.length === 0 && (
        <p className="state">No appointments yet. Book your first slot from the booking page.</p>
      )}

      {!loading && !error && appointments.length > 0 && visibleAppointments.length === 0 && (
        <p className="state">No appointments match these filters.</p>
      )}

      {!loading && !error && visibleAppointments.length > 0 && (
        <div className="appointment-list">
          {visibleAppointments.map((appointment) => (
            <AppointmentCard
              key={appointment._id}
              appointmentNo={appointment.appointmentNo}
              doctorName={appointment.doctorId?.name ?? 'Doctor'}
              date={appointment.date}
              timeSlot={appointment.timeSlot}
              visitType={appointment.visitType}
              status={appointment.status}
              fee={appointment.fee}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}
