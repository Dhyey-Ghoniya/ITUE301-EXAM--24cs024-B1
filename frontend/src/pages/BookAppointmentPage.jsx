import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Toast from '../components/Toast';
import {
  IconCalendar,
  IconStethoscope,
  IconClock,
  IconVideo,
  IconBuilding,
  IconAlertCircle,
  IconCheckCircle,
} from '../components/Icons';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const ALLOWED_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState(ALLOWED_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');
  const [error, setError] = useState('');
  const [bookedAppointmentNo, setBookedAppointmentNo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  const todayStr = new Date().toISOString().split('T')[0];

  useEffect(() => {
    let active = true;
    const fetchDoctors = async () => {
      try {
        const res = await fetch(`${API_URL}/api/v1/doctors`);
        const data = await res.json();
        if (!res.ok) {
          if (active) setError(data.message || 'Failed to load doctors.');
          return;
        }
        const list = data.doctors || data;
        if (active) {
          setDoctors(list);
          if (list.length > 0) {
            const firstAvailable = list.find((d) => d.isAvailable) || list[0];
            setDoctorId(firstAvailable._id);
          }
        }
      } catch {
        if (active) setError('Unable to fetch doctors from server.');
      } finally {
        if (active) setLoadingDoctors(false);
      }
    };

    fetchDoctors();
    return () => {
      active = false;
    };
  }, []);

  // Derive payable fee during render (never stored in separate state)
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : null;

  const doctorInitials = (selectedDoctor?.name || 'DR')
    .replace(/^Dr\.\s*/i, '')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedAppointmentNo('');

    if (!doctorId) {
      setError('Please select a doctor.');
      return;
    }
    if (!date) {
      setError('Please select an appointment date.');
      return;
    }
    if (date < todayStr) {
      setError('Appointment date cannot be in the past.');
      return;
    }
    if (!ALLOWED_SLOTS.includes(timeSlot)) {
      setError('Invalid time slot selected.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/api/v1/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ doctorId, date, timeSlot, visitType }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        const msg = data.message || 'Failed to book appointment.';
        setError(msg);
        setToast({ type: 'error', message: msg });
        return;
      }

      const created = data.appointment || data;
      setBookedAppointmentNo(created.appointmentNo);
      setToast({
        type: 'success',
        message: `Confirmed ${created.appointmentNo} for ${timeSlot}.`,
      });
    } catch {
      setError('Unable to connect to the server.');
      setToast({ type: 'error', message: 'Unable to connect to the server.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container page-enter">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">
            <IconCalendar size={14} /> Schedule Consultation
          </span>
          <h1 className="page-title">Book an Appointment</h1>
          <p className="page-subtitle">
            Select a specialist, choose an available morning time slot, and confirm your visit mode.
          </p>
        </div>
        <Link to="/my-appointments" className="btn btn-secondary">
          View My Appointments
        </Link>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span className="alert-content">
            <IconAlertCircle size={18} />
            <span>{error}</span>
          </span>
        </div>
      )}

      {bookedAppointmentNo && (
        <div className="alert alert-success" role="status">
          <span className="alert-content">
            <IconCheckCircle size={18} />
            <span>
              Appointment confirmed! Reference Number: <strong>{bookedAppointmentNo}</strong>
            </span>
          </span>
          <Link to="/my-appointments" className="btn btn-sm">
            View My Appointments
          </Link>
        </div>
      )}

      {loadingDoctors ? (
        <div className="booking-grid">
          <div className="surface-card">
            <div className="skeleton-line" style={{ width: '40%', marginBottom: '1rem' }} />
            <div className="skeleton-line" style={{ width: '100%', height: '72px', marginBottom: '1rem' }} />
            <div className="skeleton-line" style={{ width: '100%', height: '72px' }} />
          </div>
          <div className="surface-card">
            <div className="skeleton-line" style={{ width: '55%', marginBottom: '1rem' }} />
            <div className="skeleton-line" style={{ width: '100%', height: '120px' }} />
          </div>
        </div>
      ) : (
        <div className="booking-grid">
          <form className="surface-card" onSubmit={handleSubmit}>
            <h2 className="section-heading">1. Choose Specialist</h2>
            <p className="section-caption">
              Live doctor availability fetched from the clinic directory.
            </p>

            <div className="doctor-selector-grid">
              {doctors.map((doc) => {
                const isSelected = doc._id === doctorId;
                return (
                  <button
                    key={doc._id}
                    type="button"
                    className={`doctor-option ${isSelected ? 'selected' : ''}`}
                    onClick={() => setDoctorId(doc._id)}
                    aria-pressed={isSelected}
                  >
                    <div className="doctor-option-top">
                      <div>
                        <div className="doctor-option-name">{doc.name}</div>
                        <div className="doctor-option-spec">{doc.specialization}</div>
                      </div>
                      <span
                        className={`availability-pill ${
                          doc.isAvailable ? 'availability-yes' : 'availability-no'
                        }`}
                      >
                        {doc.isAvailable ? 'Available' : 'Unavailable'}
                      </span>
                    </div>
                    <div className="doctor-option-bottom">
                      <span style={{ color: 'var(--muted)' }}>Base Fee</span>
                      <span className="doctor-option-fee">₹{doc.consultationFee}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="form-group">
              <label htmlFor="doctor">Selected Doctor (Dropdown)</label>
              <select
                id="doctor"
                className="form-control"
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                required
              >
                {doctors.map((doc) => (
                  <option key={doc._id} value={doc._id}>
                    {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                    {!doc.isAvailable ? ' [Unavailable]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="date">2. Select Date</label>
              <input
                id="date"
                type="date"
                className="form-control"
                min={todayStr}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="timeSlot">3. Select Morning Time Slot</label>
              <div className="slot-grid" role="group" aria-label="Time slots">
                {ALLOWED_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    className={`slot-pill ${timeSlot === slot ? 'selected' : ''}`}
                    onClick={() => setTimeSlot(slot)}
                    aria-pressed={timeSlot === slot}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '1.35rem' }}>
              <label htmlFor="visitType">4. Choose Visit Type</label>
              <div className="visit-type-grid">
                <button
                  type="button"
                  className={`visit-card ${visitType === 'in-person' ? 'selected' : ''}`}
                  onClick={() => setVisitType('in-person')}
                  aria-pressed={visitType === 'in-person'}
                >
                  <div className="visit-card-head">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                      <IconBuilding size={16} /> in-person
                    </span>
                  </div>
                  <div className="visit-card-desc">Standard face-to-face clinic consultation.</div>
                </button>

                <button
                  type="button"
                  className={`visit-card ${visitType === 'video' ? 'selected' : ''}`}
                  onClick={() => setVisitType('video')}
                  aria-pressed={visitType === 'video'}
                >
                  <div className="visit-card-head">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                      <IconVideo size={16} /> video
                    </span>
                    <span className="visit-discount-tag">SAVE 20%</span>
                  </div>
                  <div className="visit-card-desc">Remote telehealth call at 80% of base fee.</div>
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-full" disabled={submitting}>
              {submitting ? 'Reserving Slot...' : 'Confirm & Book Appointment'}
            </button>
          </form>

          <aside className="summary-card">
            <h2 className="section-heading" style={{ marginBottom: '0.85rem' }}>
              Consultation Summary
            </h2>

            {selectedDoctor && (
              <div className="summary-doctor-banner">
                <span className="summary-avatar">{doctorInitials}</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{selectedDoctor.name}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                    {selectedDoctor.specialization}
                  </div>
                </div>
              </div>
            )}

            <div className="summary-row">
              <span className="summary-label">
                <IconStethoscope size={14} /> Availability
              </span>
              <span className="summary-value">
                {selectedDoctor
                  ? selectedDoctor.isAvailable
                    ? 'Accepting Bookings'
                    : 'Unavailable'
                  : '—'}
              </span>
            </div>

            <div className="summary-row">
              <span className="summary-label">
                <IconCalendar size={14} /> Date
              </span>
              <span className="summary-value tabular">{date || 'Not selected'}</span>
            </div>

            <div className="summary-row">
              <span className="summary-label">
                <IconClock size={14} /> Time Slot
              </span>
              <span className="summary-value tabular">{timeSlot}</span>
            </div>

            <div className="summary-row">
              <span className="summary-label">Visit Type</span>
              <span className="summary-value">{visitType}</span>
            </div>

            {payableFee !== null && (
              <>
                <div className="fee-box">
                  <span className="fee-label">Payable fee:</span>
                  <span className="fee-amount">₹{payableFee}</span>
                </div>
                {visitType === 'video' && (
                  <p className="fee-note">
                    20% video discount applied (Base fee: ₹{selectedDoctor.consultationFee}).
                  </p>
                )}
              </>
            )}
          </aside>
        </div>
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
