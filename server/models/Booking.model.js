const mongoose = require('mongoose');

const BookingSchema = new mongoose.Schema({
  resource: { type: mongoose.Schema.Types.ObjectId, ref: 'Resource', required: true },
  title: { type: String, required: true, trim: true },
  bookedBy: { type: String, required: true, trim: true },
  date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  startTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
  endTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
  status: { type: String, enum: ['active', 'cancelled'], default: 'active' },
}, { timestamps: true });

// Index for fast resource+date queries
BookingSchema.index({ resource: 1, date: 1 });
// Index for quick active-bookings check per resource
BookingSchema.index({ resource: 1, status: 1 });

// Helper: convert "HH:mm" to minutes since midnight for comparison
function toMinutes(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

// Check overlap between two intervals [startA, endA) and [startB, endB)
// Back-to-back bookings (e.g. 09:00-10:00 and 10:00-11:00) do NOT overlap
function overlaps(startA, endA, startB, endB) {
  return toMinutes(startA) < toMinutes(endB) && toMinutes(endA) > toMinutes(startB);
}

// Static method to find overlapping active bookings for a resource on a date
// Returns array of matching booking documents
BookingSchema.statics.findOverlapping = async function(resourceId, date, newStart, newEnd, excludeId) {
  const query = {
    resource: resourceId,
    date: date,
    status: 'active',
  };
  if (excludeId) {
    query._id = { $ne: excludeId };
  }
  const existing = await this.find(query);
  return existing.filter((booking) =>
    overlaps(newStart, newEnd, booking.startTime, booking.endTime)
  );
};

const Booking = mongoose.model('Booking', BookingSchema);
Booking.toMinutes = toMinutes;
Booking.overlaps = overlaps;

module.exports = Booking;
