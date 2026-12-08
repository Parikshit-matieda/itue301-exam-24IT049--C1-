import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function DoctorPanel() {
  const { role, user } = useAuth();

  // Role restriction: only doctors may see the panel.
  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  return (
    <section className="page">
      <header className="page__head">
        <p className="eyebrow">Doctor tools</p>
        <h1>Doctor panel</h1>
        <p className="muted">Signed in as {user?.name ?? 'doctor'}.</p>
      </header>

      <div className="card placeholder">
        <h2>Status updates</h2>
        <p>
          Move today&apos;s appointments through booked → checked-in → in-consultation →
          completed.
        </p>
        <p className="muted">This panel is a placeholder for the queue view.</p>
      </div>
    </section>
  );
}
