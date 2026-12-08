import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Toast from '../components/Toast';
import {
  IconStethoscope,
  IconCheckCircle,
  IconAlertCircle,
  IconActivity,
  IconVideo,
  IconBuilding,
  IconChevronDown,
  IconCalendar,
} from '../components/Icons';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const VISIT_STAGES = ['booked', 'checked-in', 'in-consultation', 'completed'];

const NEXT_STATUS_MAP = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

const STATUS_BADGE_COLORS = {
  booked: { backgroundColor: '#eff6ff', color: '#1d4ed8', borderColor: '#bfdbfe' },
  'checked-in': { backgroundColor: '#f0fdfa', color: '#0f766e', borderColor: '#99f6e4' },
  'in-consultation': { backgroundColor: '#fff7ed', color: '#c2410c', borderColor: '#fed7aa' },
  completed: { backgroundColor: '#f0fdf4', color: '#15803d', borderColor: '#bbf7d0' },
  cancelled: { backgroundColor: '#f1f5f9', color: '#475569', borderColor: '#cbd5e1' },
};

function formatDate(dateValue) {
  if (!dateValue) return '';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return String(dateValue);
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const year = parsed.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export default function DoctorPanel() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [colleaguesOpen, setColleaguesOpen] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const [appointmentId, setAppointmentId] = useState('');
  const [nextStatus, setNextStatus] = useState('checked-in');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    let active = true;

    const loadDashboard = async () => {
      try {
        const [docRes, apptRes] = await Promise.all([
          fetch(`${API_URL}/api/v1/doctors`),
          fetch(`${API_URL}/api/v1/appointments/doctor`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (apptRes.status === 401) {
          logout();
          navigate('/');
          return;
        }

        const docData = await docRes.json();
        const apptData = await apptRes.json();

        if (!docRes.ok) {
          if (active) setError(docData.message || 'Failed to load doctor profile.');
        } else if (active) {
          setDoctors(docData.doctors || docData);
        }

        if (apptRes.ok && active) {
          setAppointments(apptData.appointments || []);
        }
      } catch {
        if (active) setError('Unable to load doctor workspace data.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDashboard();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const myDoctor = doctors.find(
    (d) => d.name?.trim().toLowerCase() === user?.name?.trim().toLowerCase()
  );
  const colleagues = doctors.filter((d) => d._id !== myDoctor?._id);

  const toggleMyAvailability = async (doctor) => {
    if (!doctor || toggling) return;
    setToggling(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/v1/doctors/${doctor._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isAvailable: !doctor.isAvailable }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        const msg = data.message || 'Failed to update availability.';
        setError(msg);
        setToast({ type: 'error', message: msg });
        return;
      }

      const updated = data.doctor || data;
      setDoctors((prev) => prev.map((d) => (d._id === updated._id ? updated : d)));
      setToast({
        type: 'success',
        message: `Your availability is now ${updated.isAvailable ? 'Available' : 'Unavailable'}.`,
      });
    } catch {
      setError('Unable to connect to the server.');
      setToast({ type: 'error', message: 'Unable to connect to the server.' });
    } finally {
      setToggling(false);
    }
  };

  const handleSelectAppointment = (appt) => {
    setAppointmentId(appt._id);
    if (NEXT_STATUS_MAP[appt.status]) {
      setNextStatus(NEXT_STATUS_MAP[appt.status]);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setError('');

    if (!appointmentId.trim()) {
      setError('Please select or enter an Appointment ID.');
      return;
    }

    setUpdatingStatus(true);
    try {
      const res = await fetch(`${API_URL}/api/v1/appointments/${appointmentId.trim()}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        const msg = data.message || 'Failed to update appointment status.';
        setError(msg);
        setToast({ type: 'error', message: msg });
        return;
      }

      const updated = data.appointment || data;
      setAppointments((prev) =>
        prev.map((a) => (a._id === updated._id ? { ...a, status: updated.status } : a))
      );
      setToast({
        type: 'success',
        message: `Appointment ${updated.appointmentNo} updated to "${updated.status}".`,
      });
      if (NEXT_STATUS_MAP[updated.status]) {
        setNextStatus(NEXT_STATUS_MAP[updated.status]);
      } else {
        setAppointmentId('');
      }
    } catch {
      setError('Unable to connect to the server.');
      setToast({ type: 'error', message: 'Unable to connect to the server.' });
    } finally {
      setUpdatingStatus(false);
    }
  };

  const initials = (myDoctor?.name || user?.name || 'DR')
    .replace(/^Dr\.\s*/i, '')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const videoFee = myDoctor ? Math.round(myDoctor.consultationFee * 0.8) : 0;

  return (
    <div className="container page-enter">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">
            <IconStethoscope size={14} /> Doctor Workspace
          </span>
          <h1 className="page-title">
            Welcome, {myDoctor?.name || user?.name || 'Doctor'}
          </h1>
          <p className="page-subtitle">
            Manage your consultation availability and move active patient visits through each stage.
          </p>
        </div>
      </div>

      <div className="stats-grid stats-grid-3">
        <div className="stat-card">
          <div>
            <div className="stat-label">Your Duty Status</div>
            <div
              className="stat-value"
              style={{
                fontSize: '1.35rem',
                color: myDoctor?.isAvailable ? '#15803d' : '#b91c1c',
              }}
            >
              {loading ? '—' : myDoctor?.isAvailable ? 'Available' : 'Unavailable'}
            </div>
          </div>
          <span
            className="stat-icon"
            style={{
              backgroundColor: myDoctor?.isAvailable ? '#f0fdf4' : '#fef2f2',
              color: myDoctor?.isAvailable ? '#16a34a' : '#dc2626',
            }}
          >
            <IconCheckCircle size={19} />
          </span>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">In-Person / Video Fee</div>
            <div className="stat-value" style={{ fontSize: '1.35rem' }}>
              {loading || !myDoctor ? '—' : `₹${myDoctor.consultationFee} / ₹${videoFee}`}
            </div>
          </div>
          <span className="stat-icon" style={{ backgroundColor: '#eff6ff', color: '#2563eb' }}>
            <IconBuilding size={19} />
          </span>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Department</div>
            <div className="stat-value" style={{ fontSize: '1.25rem' }}>
              {loading ? '—' : myDoctor?.specialization || role}
            </div>
          </div>
          <span className="stat-icon" style={{ backgroundColor: '#f0fdfa', color: '#0f766e' }}>
            <IconActivity size={19} />
          </span>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span className="alert-content">
            <IconAlertCircle size={18} />
            <span>{error}</span>
          </span>
        </div>
      )}

      <div className="doctor-grid" style={{ marginBottom: '1.5rem' }}>
        <section className="surface-card">
          <h2 className="section-heading">My Consultation Availability</h2>
          <p className="section-caption">
            Control whether patients can book new slots with you right now.
          </p>

          {loading ? (
            <div className="skeleton-card" style={{ border: 'none', padding: '0.5rem 0' }}>
              <div className="skeleton-line" style={{ width: '75%', marginBottom: '0.85rem' }} />
              <div className="skeleton-line" style={{ width: '100%', height: '64px' }} />
            </div>
          ) : myDoctor ? (
            <>
              <div className="doctor-profile-box">
                <div className="doctor-profile-head">
                  <span className="summary-avatar" style={{ width: '50px', height: '50px' }}>
                    {initials}
                  </span>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text)' }}>
                      {myDoctor.name}
                    </div>
                    <div style={{ fontSize: '0.86rem', color: 'var(--muted)' }}>
                      {myDoctor.specialization}
                    </div>
                  </div>
                </div>

                <div className="doctor-fee-pills">
                  <span className="fee-mini-pill">
                    <IconBuilding size={13} /> In-Person: ₹{myDoctor.consultationFee}
                  </span>
                  <span className="fee-mini-pill">
                    <IconVideo size={13} /> Video: ₹{videoFee}
                  </span>
                </div>
              </div>

              <div className="duty-toggle-card">
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.94rem', color: 'var(--text)' }}>
                    Accepting New Bookings
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--muted)', marginTop: '0.15rem' }}>
                    {myDoctor.isAvailable
                      ? 'Patients can currently book appointments with you.'
                      : 'Booking is paused; your profile appears unavailable.'}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <span
                    className={`availability-pill ${
                      myDoctor.isAvailable ? 'availability-yes' : 'availability-no'
                    }`}
                  >
                    {myDoctor.isAvailable ? 'Available' : 'Unavailable'}
                  </span>
                  <button
                    type="button"
                    className={`switch-btn ${myDoctor.isAvailable ? 'on' : ''}`}
                    onClick={() => toggleMyAvailability(myDoctor)}
                    disabled={toggling}
                    aria-label="Toggle my availability"
                    aria-pressed={myDoctor.isAvailable}
                  >
                    <span className="switch-knob" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="empty-state" style={{ padding: '1.5rem' }}>
              <p className="empty-desc" style={{ marginBottom: 0 }}>
                No matching doctor profile found for {user?.name}.
              </p>
            </div>
          )}

          {colleagues.length > 0 && (
            <div className="collapsible-box" style={{ marginTop: '1.25rem' }}>
              <button
                type="button"
                className="collapsible-trigger"
                onClick={() => setColleaguesOpen((prev) => !prev)}
                aria-expanded={colleaguesOpen}
              >
                <span>Clinic Colleagues On Duty ({colleagues.length})</span>
                <IconChevronDown size={15} />
              </button>
              {colleaguesOpen && (
                <div className="collapsible-content">
                  <div className="colleagues-list">
                    {colleagues.map((doc) => (
                      <div key={doc._id} className="colleague-row">
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--text)' }}>{doc.name}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                            {doc.specialization}
                          </div>
                        </div>
                        <span
                          className={`availability-pill ${
                            doc.isAvailable ? 'availability-yes' : 'availability-no'
                          }`}
                        >
                          {doc.isAvailable ? 'Available' : 'Unavailable'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        <section className="surface-card">
          <h2 className="section-heading">Patient Visit Progression</h2>
          <p className="section-caption">
            Select a patient appointment below or enter its ID to advance the visit status.
          </p>

          <div className="workflow-stepper" aria-label="Visit workflow stages">
            {VISIT_STAGES.map((stage) => (
              <div
                key={stage}
                className={`workflow-step ${nextStatus === stage ? 'active' : ''}`}
              >
                {stage}
              </div>
            ))}
          </div>

          <form onSubmit={handleStatusUpdate}>
            <div className="form-group">
              <label htmlFor="appointmentId">Appointment ID</label>
              <input
                id="appointmentId"
                type="text"
                className="form-control"
                value={appointmentId}
                onChange={(e) => setAppointmentId(e.target.value)}
                placeholder="Enter Appointment ID"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="nextStatus">Target Status</label>
              <select
                id="nextStatus"
                className="form-control"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
              >
                <option value="checked-in">checked-in</option>
                <option value="in-consultation">in-consultation</option>
                <option value="completed">completed</option>
              </select>
            </div>

            <button type="submit" className="btn btn-full" disabled={updatingStatus}>
              {updatingStatus ? 'Updating Status...' : 'Update Visit Status'}
            </button>
          </form>
        </section>
      </div>

      <section className="surface-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.5rem',
            marginBottom: '0.85rem',
          }}
        >
          <div>
            <h2 className="section-heading">My Patient Appointments</h2>
            <p className="section-caption" style={{ marginBottom: 0 }}>
              Click &quot;Select&quot; on any active booking to load its ID into the visit progression panel.
            </p>
          </div>
          <span className="filter-count">{appointments.length} total</span>
        </div>

        {loading ? (
          <div className="skeleton-card" style={{ border: 'none', padding: '0.5rem 0' }}>
            <div className="skeleton-line" style={{ width: '90%', marginBottom: '0.75rem' }} />
            <div className="skeleton-line" style={{ width: '75%' }} />
          </div>
        ) : appointments.length === 0 ? (
          <div className="empty-state" style={{ padding: '2rem 1rem' }}>
            <div className="empty-icon">
              <IconCalendar size={22} />
            </div>
            <h3 className="empty-title">No patient appointments yet</h3>
            <p className="empty-desc" style={{ marginBottom: 0 }}>
              Bookings made with {myDoctor?.name || 'you'} will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Appointment</th>
                  <th>Patient</th>
                  <th>Date &amp; Slot</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((appt) => {
                  const badgeStyle =
                    STATUS_BADGE_COLORS[appt.status] || STATUS_BADGE_COLORS.cancelled;
                  const canAdvance = Boolean(NEXT_STATUS_MAP[appt.status]);
                  const isSelected = appointmentId === appt._id;

                  return (
                    <tr
                      key={appt._id}
                      className={isSelected ? 'selected-appt-row' : ''}
                    >
                      <td>
                        <div className="appointment-no" style={{ display: 'inline-block' }}>
                          {appt.appointmentNo}
                        </div>
                        <div
                          style={{
                            fontSize: '0.72rem',
                            color: 'var(--muted)',
                            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                            marginTop: '0.22rem',
                          }}
                        >
                          {appt._id}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>
                          {appt.patientId?.name || 'Patient'}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                          {appt.patientId?.phone || ''}
                        </div>
                      </td>
                      <td className="tabular">
                        <div style={{ fontWeight: 600 }}>{formatDate(appt.date)}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                          {appt.timeSlot}
                        </div>
                      </td>
                      <td>
                        {appt.visitType === 'video' ? (
                          <span className="video-tag">
                            <IconVideo size={12} /> VIDEO
                          </span>
                        ) : (
                          <span>in-person</span>
                        )}
                      </td>
                      <td>
                        <span className="status-pill" style={badgeStyle}>
                          {appt.status}
                        </span>
                      </td>
                      <td>
                        {canAdvance ? (
                          <button
                            type="button"
                            className={`btn btn-sm ${isSelected ? '' : 'btn-secondary'}`}
                            onClick={() => handleSelectAppointment(appt)}
                          >
                            {isSelected ? 'Selected' : 'Select'}
                          </button>
                        ) : (
                          <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                            {appt.status === 'completed' ? 'Done' : 'Closed'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
