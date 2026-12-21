// Displays booking status ("active" or "cancelled") as a small pill
function StatusBadge({ status }) {
  const isCancelled = status === 'cancelled';
  return (
    <span className={`badge ${isCancelled ? 'badge-cancelled' : 'badge-active'}`}>
      {status}
    </span>
  );
}

export default StatusBadge;
