import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createBooking, getErrorMessage, getResources } from '../services/api.js';

// Returns today's local date as "YYYY-MM-DD" to match backend format
function getTodayString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Convert "HH:mm" to total minutes for reliable time comparison
function toMinutes(timeStr) {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
}

// Page 3: Form to create a new booking with client-side validation and 409 clash handling
function NewBookingPage() {
  const navigate = useNavigate();
  const today = getTodayString();

  const [resources, setResources] = useState([]);
  const [loadingResources, setLoadingResources] = useState(true);
  const [resourceLoadError, setResourceLoadError] = useState('');

  const [form, setForm] = useState({
    resource: '',
    title: '',
    bookedBy: '',
    date: today,
    startTime: '09:00',
    endTime: '10:00',
  });

  const [validationError, setValidationError] = useState('');
  const [serverError, setServerError] = useState('');
  const [isConflict, setIsConflict] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLoadingResources(true);
    setResourceLoadError('');
    getResources()
      .then((data) => {
        setResources(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        setResourceLoadError(getErrorMessage(err));
      })
      .finally(() => {
        setLoadingResources(false);
      });
  }, []);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function validateForm() {
    if (
      !form.resource ||
      !form.title.trim() ||
      !form.bookedBy.trim() ||
      !form.date ||
      !form.startTime ||
      !form.endTime
    ) {
      return 'All fields are required.';
    }

    if (form.date < today) {
      return 'Date cannot be in the past.';
    }

    if (toMinutes(form.endTime) <= toMinutes(form.startTime)) {
      return 'End time must be after start time.';
    }

    return '';
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setValidationError('');
    setServerError('');
    setIsConflict(false);

    const clientError = validateForm();
    if (clientError) {
      setValidationError(clientError);
      return;
    }

    setSubmitting(true);
    try {
      await createBooking({
        resource: form.resource,
        title: form.title.trim(),
        bookedBy: form.bookedBy.trim(),
        date: form.date,
        startTime: form.startTime,
        endTime: form.endTime,
      });

      navigate('/bookings', {
        state: { message: 'Booking created successfully.' },
      });
    } catch (err) {
      // Highlight HTTP 409 booking clash errors clearly
      setIsConflict(err?.response?.status === 409);
      setServerError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <h1>New Booking</h1>
          <p className="subtitle">Reserve a campus resource for a specific date and time slot.</p>
        </div>
        <Link to="/bookings" className="btn btn-secondary">
          Back to Bookings
        </Link>
      </div>

      {loadingResources ? (
        <p className="status-text">Loading resources...</p>
      ) : resourceLoadError ? (
        <div className="alert alert-error" role="alert">
          Failed to load resources: {resourceLoadError}
        </div>
      ) : resources.length === 0 ? (
        <div className="empty-state">
          <p>No resources are available to book yet.</p>
          <Link to="/resources" className="btn btn-primary">
            Add a Resource
          </Link>
        </div>
      ) : (
        <form className="panel form" onSubmit={handleSubmit} noValidate>
          {validationError && (
            <div className="alert alert-error" role="alert">
              {validationError}
            </div>
          )}

          {serverError && (
            <div
              className={`alert ${isConflict ? 'alert-conflict' : 'alert-error'}`}
              role="alert"
            >
              <div>
                <strong>{isConflict ? 'Booking Conflict (409): ' : 'Error: '}</strong>
                <span>{serverError}</span>
              </div>
            </div>
          )}

          <div className="form-grid">
            <label className="field">
              <span>Resource</span>
              <select
                name="resource"
                value={form.resource}
                onChange={handleChange}
                required
              >
                <option value="">Select a resource...</option>
                {resources.map((res) => (
                  <option key={res._id} value={res._id}>
                    {res.name} ({res.type}, cap. {res.capacity})
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Title</span>
              <input
                type="text"
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="e.g. Data Structures Lab Session"
                required
              />
            </label>

            <label className="field">
              <span>Booked By</span>
              <input
                type="text"
                name="bookedBy"
                value={form.bookedBy}
                onChange={handleChange}
                placeholder="e.g. Prof. Rao"
                required
              />
            </label>

            <label className="field">
              <span>Date</span>
              <input
                type="date"
                name="date"
                min={today}
                value={form.date}
                onChange={handleChange}
                required
              />
            </label>

            <label className="field">
              <span>Start Time</span>
              <input
                type="time"
                name="startTime"
                value={form.startTime}
                onChange={handleChange}
                required
              />
            </label>

            <label className="field">
              <span>End Time</span>
              <input
                type="time"
                name="endTime"
                value={form.endTime}
                onChange={handleChange}
                required
              />
            </label>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Booking...' : 'Create Booking'}
            </button>
            <Link to="/bookings" className="btn btn-secondary">
              Cancel
            </Link>
          </div>
        </form>
      )}
    </section>
  );
}

export default NewBookingPage;
