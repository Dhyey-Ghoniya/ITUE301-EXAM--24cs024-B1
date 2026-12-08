import { IconCalendar, IconClock, IconStethoscope, IconVideo, IconBuilding } from './Icons';

const STATUS_COLORS = {
  booked: {
    backgroundColor: '#eff6ff',
    color: '#1d4ed8',
    borderColor: '#bfdbfe',
    accent: '#2563eb',
  },
  'checked-in': {
    backgroundColor: '#f0fdfa',
    color: '#0f766e',
    borderColor: '#99f6e4',
    accent: '#0d9488',
  },
  'in-consultation': {
    backgroundColor: '#fff7ed',
    color: '#c2410c',
    borderColor: '#fed7aa',
    accent: '#ea580c',
  },
  completed: {
    backgroundColor: '#f0fdf4',
    color: '#15803d',
    borderColor: '#bbf7d0',
    accent: '#16a34a',
  },
  cancelled: {
    backgroundColor: '#f1f5f9',
    color: '#475569',
    borderColor: '#cbd5e1',
    accent: '#64748b',
  },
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
  const statusTheme = STATUS_COLORS[status] || STATUS_COLORS.cancelled;

  return (
    <article
      className="appointment-card"
      style={{ '--card-accent': statusTheme.accent }}
    >
      <div className="appointment-main">
        <div className="appointment-header">
          <span className="appointment-no">{appointmentNo}</span>
          <span
            className="status-pill"
            style={{
              backgroundColor: statusTheme.backgroundColor,
              color: statusTheme.color,
              borderColor: statusTheme.borderColor,
            }}
          >
            <span className="status-dot" style={{ backgroundColor: statusTheme.accent }} />
            {status}
          </span>
          {visitType === 'video' && (
            <span className="video-tag">
              <IconVideo size={13} />
              VIDEO
            </span>
          )}
        </div>

        <div className="appointment-details-grid">
          <div className="detail-item">
            <span className="detail-label">
              <IconStethoscope size={13} /> Doctor
            </span>
            <span className="detail-value">{doctorName}</span>
          </div>

          <div className="detail-item">
            <span className="detail-label">
              <IconCalendar size={13} /> Date
            </span>
            <span className="detail-value tabular">{formatDate(date)}</span>
          </div>

          <div className="detail-item">
            <span className="detail-label">
              <IconClock size={13} /> Time Slot
            </span>
            <span className="detail-value tabular">{timeSlot}</span>
          </div>

          <div className="detail-item">
            <span className="detail-label">
              {visitType === 'video' ? <IconVideo size={13} /> : <IconBuilding size={13} />} Visit Type
            </span>
            <span className="detail-value">{visitType}</span>
          </div>

          <div className="detail-item">
            <span className="detail-label">Consultation Fee</span>
            <span className="detail-value fee-tabular">₹{fee}</span>
          </div>
        </div>
      </div>

      {status === 'booked' && (
        <div className="appointment-actions">
          <button
            type="button"
            className="btn btn-danger-outline btn-sm"
            onClick={() => onCancel(appointmentNo)}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}
