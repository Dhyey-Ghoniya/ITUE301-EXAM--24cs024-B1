import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AppointmentCard from '../components/AppointmentCard';
import Toast from '../components/Toast';
import {
  IconCalendar,
  IconClock,
  IconVideo,
  IconCheckCircle,
  IconAlertCircle,
  IconFilter,
} from '../components/Icons';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function AnimatedCounter({ value }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let frame;
    const duration = 350;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      setDisplay(Math.round(progress * value));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <span>{display}</span>;
}

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');
  const [pendingCancelNo, setPendingCancelNo] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [toast, setToast] = useState(null);

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/v1/appointments/my`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      if (!res.ok) {
        setError('Unable to load your appointments. Please try again.');
        return;
      }

      const data = await res.json();
      setAppointments(data.appointments || data);
    } catch {
      setError('Unable to load your appointments. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const confirmCancel = async () => {
    if (!pendingCancelNo) return;
    const target = appointments.find((appt) => appt.appointmentNo === pendingCancelNo);
    if (!target) {
      setPendingCancelNo(null);
      return;
    }

    setCancelling(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/v1/appointments/${target._id}/cancel`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        const msg = data.message || 'Unable to cancel appointment.';
        setError(msg);
        setToast({ type: 'error', message: msg });
        return;
      }

      const updated = data.appointment || data;
      setAppointments((prev) =>
        prev.map((appt) => (appt._id === updated._id ? { ...appt, ...updated } : appt))
      );
      setToast({
        type: 'success',
        message: `Appointment ${updated.appointmentNo} cancelled.`,
      });
    } catch {
      setError('Unable to connect to the server.');
      setToast({ type: 'error', message: 'Unable to connect to the server.' });
    } finally {
      setCancelling(false);
      setPendingCancelNo(null);
    }
  };

  const filteredAppointments = appointments.filter(
    (appt) =>
      (statusFilter === 'All' || appt.status === statusFilter) &&
      (visitTypeFilter === 'All' || appt.visitType === visitTypeFilter)
  );

  const activeCount = appointments.filter((a) =>
    ['booked', 'checked-in', 'in-consultation'].includes(a.status)
  ).length;
  const videoCount = appointments.filter((a) => a.visitType === 'video').length;
  const completedCount = appointments.filter((a) => a.status === 'completed').length;
  const hasActiveFilters = statusFilter !== 'All' || visitTypeFilter !== 'All';

  return (
    <div className="container page-enter">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">
            <IconClock size={14} /> Patient Workspace
          </span>
          <h1 className="page-title">My Appointments</h1>
          <p className="page-subtitle">
            Monitor upcoming clinic visits, filter by status or visit type, and cancel bookings.
          </p>
        </div>
        <Link to="/book" className="btn">
          + Book Appointment
        </Link>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Bookings</div>
            <div className="stat-value">
              <AnimatedCounter value={appointments.length} />
            </div>
          </div>
          <span className="stat-icon" style={{ backgroundColor: '#eff6ff', color: '#2563eb' }}>
            <IconCalendar size={19} />
          </span>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Active Visits</div>
            <div className="stat-value">
              <AnimatedCounter value={activeCount} />
            </div>
          </div>
          <span className="stat-icon" style={{ backgroundColor: '#f0fdfa', color: '#0f766e' }}>
            <IconClock size={19} />
          </span>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Video Visits</div>
            <div className="stat-value">
              <AnimatedCounter value={videoCount} />
            </div>
          </div>
          <span className="stat-icon" style={{ backgroundColor: '#e0f2fe', color: '#0284c7' }}>
            <IconVideo size={19} />
          </span>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Completed</div>
            <div className="stat-value">
              <AnimatedCounter value={completedCount} />
            </div>
          </div>
          <span className="stat-icon" style={{ backgroundColor: '#f0fdf4', color: '#16a34a' }}>
            <IconCheckCircle size={19} />
          </span>
        </div>
      </div>

      <div className="filters-bar">
        <div className="form-group">
          <label htmlFor="statusFilter">
            <IconFilter size={13} /> Status
          </label>
          <select
            id="statusFilter"
            className="form-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All</option>
            <option value="booked">booked</option>
            <option value="checked-in">checked-in</option>
            <option value="in-consultation">in-consultation</option>
            <option value="completed">completed</option>
            <option value="cancelled">cancelled</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="visitTypeFilter">
            <IconFilter size={13} /> Visit Type
          </label>
          <select
            id="visitTypeFilter"
            className="form-control"
            value={visitTypeFilter}
            onChange={(e) => setVisitTypeFilter(e.target.value)}
          >
            <option value="All">All</option>
            <option value="in-person">in-person</option>
            <option value="video">video</option>
          </select>
        </div>

        <div className="filter-meta">
          <span className="filter-count">
            Showing {filteredAppointments.length} of {appointments.length}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setStatusFilter('All');
                setVisitTypeFilter('All');
              }}
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span className="alert-content">
            <IconAlertCircle size={18} />
            <span>{error}</span>
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={fetchAppointments}>
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div>
          <p className="sr-only" aria-live="polite">
            Loading appointments...
          </p>
          {[1, 2, 3].map((item) => (
            <div key={item} className="skeleton-card">
              <div className="skeleton-line" style={{ width: '32%', marginBottom: '0.85rem' }} />
              <div className="skeleton-line" style={{ width: '85%' }} />
            </div>
          ))}
        </div>
      ) : filteredAppointments.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <IconCalendar size={24} />
          </div>
          <h2 className="empty-title">No appointments found</h2>
          <p className="empty-desc">
            {hasActiveFilters
              ? 'No bookings match your current filters. Try resetting or changing your selection.'
              : 'You have not booked any clinic or video consultations yet.'}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setStatusFilter('All');
                setVisitTypeFilter('All');
              }}
            >
              Clear Filters
            </button>
          ) : (
            <Link to="/book" className="btn">
              Book Your First Appointment
            </Link>
          )}
        </div>
      ) : (
        <div className="appointment-grid">
          {filteredAppointments.map((appt) => (
            <AppointmentCard
              key={appt._id || appt.appointmentNo}
              appointmentNo={appt.appointmentNo}
              doctorName={appt.doctorId?.name || 'Doctor'}
              date={appt.date}
              timeSlot={appt.timeSlot}
              visitType={appt.visitType}
              status={appt.status}
              fee={appt.fee}
              onCancel={(appointmentNo) => setPendingCancelNo(appointmentNo)}
            />
          ))}
        </div>
      )}

      {pendingCancelNo && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="cancel-title">
          <div className="modal-dialog">
            <h2 id="cancel-title" className="modal-title">
              Cancel Appointment?
            </h2>
            <p className="modal-body">
              Are you sure you want to cancel appointment <strong>{pendingCancelNo}</strong>? Once
              cancelled, this slot becomes available to other patients.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setPendingCancelNo(null)}
                disabled={cancelling}
              >
                Keep Appointment
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={confirmCancel}
                disabled={cancelling}
              >
                {cancelling ? 'Cancelling...' : 'Confirm Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
