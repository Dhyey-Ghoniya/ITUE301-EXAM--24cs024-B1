import { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  IconActivity,
  IconCalendar,
  IconClock,
  IconStethoscope,
  IconLogOut,
  IconChevronDown,
  IconMenu,
  IconX,
} from './Icons';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    setMenuOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/');
  };

  const initials = (user?.name || 'M')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="navbar-shell">
      <nav className="navbar" aria-label="Primary navigation">
        <Link
          to={token ? (role === 'doctor' ? '/doctor' : '/my-appointments') : '/'}
          className="navbar-brand"
        >
          <span className="brand-mark">
            <IconActivity size={18} />
          </span>
          <span className="brand-text">
            MediSlot <span className="brand-tag">Clinic</span>
          </span>
        </Link>

        {token ? (
          <>
            <div className="navbar-links desktop-only">
              {role !== 'doctor' && (
                <>
                  <Link to="/book" className={`nav-link ${pathname === '/book' ? 'active' : ''}`}>
                    <IconCalendar size={15} />
                    <span>Book Appointment</span>
                  </Link>
                  <Link
                    to="/my-appointments"
                    className={`nav-link ${pathname === '/my-appointments' ? 'active' : ''}`}
                  >
                    <IconClock size={15} />
                    <span>My Appointments</span>
                  </Link>
                </>
              )}
              {role === 'doctor' && (
                <Link
                  to="/doctor"
                  className={`nav-link ${pathname === '/doctor' ? 'active' : ''}`}
                >
                  <IconStethoscope size={15} />
                  <span>Doctor Panel</span>
                </Link>
              )}
            </div>

            <div className="navbar-actions">
              <div className="user-dropdown" ref={dropdownRef}>
                <button
                  type="button"
                  className="user-trigger"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                >
                  <span className="avatar-circle">{initials}</span>
                  <span className="user-trigger-meta desktop-only">
                    <span className="user-trigger-name">{user?.name}</span>
                    <span className="role-chip">{role}</span>
                  </span>
                  <IconChevronDown size={14} />
                </button>

                {menuOpen && (
                  <div className="dropdown-panel" role="menu">
                    <div className="dropdown-header">
                      <p className="dropdown-name">{user?.name}</p>
                      <p className="dropdown-email">{user?.email}</p>
                    </div>
                    <div className="dropdown-divider" />
                    {role !== 'doctor' && (
                      <>
                        <Link to="/book" className="dropdown-item">
                          <IconCalendar size={15} />
                          <span>Book Appointment</span>
                        </Link>
                        <Link to="/my-appointments" className="dropdown-item">
                          <IconClock size={15} />
                          <span>My Appointments</span>
                        </Link>
                      </>
                    )}
                    {role === 'doctor' && (
                      <Link to="/doctor" className="dropdown-item">
                        <IconStethoscope size={15} />
                        <span>Doctor Panel</span>
                      </Link>
                    )}
                    <div className="dropdown-divider" />
                    <button
                      type="button"
                      className="dropdown-item dropdown-item-danger"
                      onClick={handleLogout}
                    >
                      <IconLogOut size={15} />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                className="mobile-menu-btn"
                onClick={() => setMobileOpen((prev) => !prev)}
                aria-label="Toggle navigation menu"
              >
                {mobileOpen ? <IconX size={20} /> : <IconMenu size={20} />}
              </button>
            </div>
          </>
        ) : (
          <div className="navbar-links">
            <Link to="/" className={`nav-link ${pathname === '/' ? 'active' : ''}`}>
              Sign In
            </Link>
          </div>
        )}
      </nav>

      {token && mobileOpen && (
        <div className="mobile-drawer">
          {role !== 'doctor' && (
            <>
              <Link to="/book" className={`mobile-link ${pathname === '/book' ? 'active' : ''}`}>
                <IconCalendar size={16} />
                <span>Book Appointment</span>
              </Link>
              <Link
                to="/my-appointments"
                className={`mobile-link ${pathname === '/my-appointments' ? 'active' : ''}`}
              >
                <IconClock size={16} />
                <span>My Appointments</span>
              </Link>
            </>
          )}
          {role === 'doctor' && (
            <Link to="/doctor" className={`mobile-link ${pathname === '/doctor' ? 'active' : ''}`}>
              <IconStethoscope size={16} />
              <span>Doctor Panel</span>
            </Link>
          )}
          <button type="button" className="mobile-link mobile-logout" onClick={handleLogout}>
            <IconLogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      )}
    </header>
  );
}
