import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  cancelBooking,
  getBookings,
  getErrorMessage,
  getResources,
} from '../services/api.js';
import StatusBadge from '../components/StatusBadge.jsx';

// Page 2: Filterable bookings table with status badges and Cancel action
function BookingsPage() {
  const location = useLocation();
  const [resources, setResources] = useState([]);
  const [bookings, setBookings] = useState([]);

  const [resourceFilter, setResourceFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [cancellingId, setCancellingId] = useState(null);
  const [successMessage, setSuccessMessage] = useState(location.state?.message || '');

  // Map resource IDs to names in case the API returns unpopulated booking.resource IDs
  const resourceNameById = useMemo(() => {
    const map = {};
    resources.forEach((res) => {
      map[res._id] = res.name;
    });
    return map;
  }, [resources]);

  // Load resources once for the filter dropdown and name lookup
  useEffect(() => {
    getResources()
      .then((data) => setResources(Array.isArray(data) ? data : []))
      .catch(() => {
        // Bookings table can still load even if the resource dropdown fails
      });
  }, []);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getBookings({
        resource: resourceFilter,
        date: dateFilter,
      });
      setBookings(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [resourceFilter, dateFilter]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  async function handleCancel(booking) {
    setCancellingId(booking._id);
    setActionError('');
    setSuccessMessage('');

    try {
      const updated = await cancelBooking(booking._id);
      setBookings((prev) =>
        prev.map((item) =>
          item._id === booking._id
            ? { ...item, ...updated, status: updated?.status || 'cancelled' }
            : item
        )
      );
      setSuccessMessage(`Booking "${booking.title}" cancelled.`);
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setCancellingId(null);
    }
  }

  function getResourceLabel(resourceField) {
    if (!resourceField) return '—';
    if (typeof resourceField === 'object') {
      return resourceField.name || resourceNameById[resourceField._id] || 'Unknown';
    }
    return resourceNameById[resourceField] || resourceField;
  }

  function clearFilters() {
    setResourceFilter('');
    setDateFilter('');
  }

  const hasFilters = Boolean(resourceFilter || dateFilter);

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <h1>Bookings</h1>
          <p className="subtitle">View, filter, and cancel campus resource bookings.</p>
        </div>
        <Link to="/bookings/new" className="btn btn-primary">
          + New Booking
        </Link>
      </div>

      {/* Filters bar */}
      <div className="panel filters">
        <label className="field">
          <span>Resource</span>
          <select
            value={resourceFilter}
            onChange={(e) => setResourceFilter(e.target.value)}
          >
            <option value="">All resources</option>
            {resources.map((res) => (
              <option key={res._id} value={res._id}>
                {res.name}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Date</span>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />
        </label>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={clearFilters}
          disabled={!hasFilters}
        >
          Clear Filters
        </button>
      </div>

      {successMessage && (
        <div className="alert alert-success" role="status">
          {successMessage}
        </div>
      )}

      {actionError && (
        <div className="alert alert-error" role="alert">
          {actionError}
        </div>
      )}

      {loading ? (
        <p className="status-text">Loading bookings...</p>
      ) : error ? (
        <div className="alert alert-error" role="alert">
          <span>Failed to load bookings: {error}</span>
          <button type="button" className="btn btn-secondary btn-small" onClick={loadBookings}>
            Retry
          </button>
        </div>
      ) : bookings.length === 0 ? (
        <p className="empty-state">
          {hasFilters
            ? 'No bookings match the selected filters.'
            : 'No bookings yet. Create your first booking to get started.'}
        </p>
      ) : (
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Resource</th>
                <th>Title</th>
                <th>Booked By</th>
                <th>Date</th>
                <th>Time</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking) => {
                const isCancelled = booking.status === 'cancelled';
                const isBusy = cancellingId === booking._id;
                return (
                  <tr key={booking._id} className={isCancelled ? 'row-cancelled' : ''}>
                    <td>{getResourceLabel(booking.resource)}</td>
                    <td>{booking.title}</td>
                    <td>{booking.bookedBy}</td>
                    <td>{booking.date}</td>
                    <td className="nowrap">
                      {booking.startTime} – {booking.endTime}
                    </td>
                    <td>
                      <StatusBadge status={booking.status} />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-danger btn-small"
                        onClick={() => handleCancel(booking)}
                        disabled={isCancelled || isBusy}
                      >
                        {isBusy ? 'Cancelling...' : isCancelled ? 'Cancelled' : 'Cancel'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default BookingsPage;
