import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function NavBar() {
  const { token, user, role, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  return (
    <header className="nav">
      <Link className="nav__brand" to={token ? '/book' : '/'}>
        <span className="nav__logo" aria-hidden="true">+</span>
        MediSlot
      </Link>

      <nav className="nav__links">
        {token ? (
          <>
            <Link className="nav__link" to="/book">Book appointment</Link>
            <Link className="nav__link" to="/my-appointments">My appointments</Link>
            {role === 'doctor' && (
              <Link className="nav__link" to="/doctor">Doctor panel</Link>
            )}
          </>
        ) : (
          <Link className="nav__link" to="/">Sign in</Link>
        )}
      </nav>

      {token && (
        <div className="nav__user">
          <span className="nav__name">{user?.name ?? 'Patient'}</span>
          <span className="nav__role">{role}</span>
          <button type="button" className="btn btn--small" onClick={handleLogout}>
            Log out
          </button>
        </div>
      )}
    </header>
  );
}
