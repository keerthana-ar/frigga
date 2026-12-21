const mongoose = require('mongoose');

const BookingSchema = new mongoose.Schema({
  resource: { type: mongoose.Schema.Types.ObjectId, ref: 'Resource', required: true },
  title: { type: String, required: true },
  bookedBy: { type: String, required: true },
  date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  startTime: { type: String, required: true, match: /^\d{2}:\d{2}$/ },
  endTime: { type: String, required: true, match: /^\d{2}:\d{2}$/ },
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

// Check overlap between two intervals
function overlaps(startA, endA, startB, endB) {
  // Start times and end times are "HH:mm" strings
  return toMinutes(startA) < toMinutes(endB) && toMinutes(endA) > toMinutes(startB);
}

// Static method to find overlapping active bookings for a resource on a date
// Returns array of matching booking documents
BookingSchema.statics.findOverlapping = function(resourceId, date, newStart, newEnd, excludeId) {
  const query = {
    resource: resourceId,
    date: date,
    status: 'active',
  };
  if (excludeId) {
    query._id = { $ne: excludeId };
  }
  return this.find(query);
};

module.exports = mongoose.model('Booking', BookingSchema);
