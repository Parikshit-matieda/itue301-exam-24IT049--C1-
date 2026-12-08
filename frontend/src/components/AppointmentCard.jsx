import { formatCurrency, formatDate } from '../utils/format.js';

/**
 * Status -> pill colours. Every pill is one of the five scenario colours:
 * blue = booked, teal = checked-in, orange = in-consultation,
 * green = completed, grey = cancelled.
 */
export const STATUS_COLOURS = {
  booked: { background: '#e7f0fe', color: '#1a4fa0', border: '#c3d7f9' },
  'checked-in': { background: '#e0f5f1', color: '#0f766e', border: '#b7e6dc' },
  'in-consultation': { background: '#fdf0e3', color: '#b45309', border: '#f6d5b1' },
  completed: { background: '#e6f6e9', color: '#15803d', border: '#bfe6c8' },
  cancelled: { background: '#eef0f3', color: '#52606d', border: '#d6dbe2' },
};

const FALLBACK_PILL = STATUS_COLOURS.cancelled;

/**
 * Purely presentational: it receives data and an onCancel callback and
 * never performs an API call itself.
 */
export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const pillStyle = STATUS_COLOURS[status] ?? FALLBACK_PILL;
  const isBooked = status === 'booked';

  return (
    <article className="appointment-card">
      <header className="appointment-card__head">
        <div>
          <p className="appointment-card__no">{appointmentNo}</p>
          <h3 className="appointment-card__doctor">{doctorName}</h3>
        </div>
        <span className="status-pill" style={pillStyle}>
          {status}
        </span>
      </header>

      <dl className="appointment-card__meta">
        <div>
          <dt>Date</dt>
          <dd>{formatDate(date)}</dd>
        </div>
        <div>
          <dt>Time slot</dt>
          <dd>{timeSlot}</dd>
        </div>
        <div>
          <dt>Visit type</dt>
          <dd className="appointment-card__visit">
            {visitType}
            {visitType === 'video' && <span className="video-tag">VIDEO</span>}
          </dd>
        </div>
        <div>
          <dt>Fee</dt>
          <dd>{formatCurrency(fee)}</dd>
        </div>
      </dl>

      {isBooked && (
        <div className="appointment-card__actions">
          <button
            type="button"
            className="btn btn--danger-ghost"
            onClick={() => onCancel?.(appointmentNo)}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}
