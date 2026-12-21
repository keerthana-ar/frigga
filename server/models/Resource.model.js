const mongoose = require('mongoose');

const ResourceSchema = new mongoose.Schema({
  name: { type: String, required: true },
  type: { type: String, enum: ['lab', 'hall', 'room'], required: true },
  capacity: { type: Number, required: true, min: 1 },
  location: { type: String, required: true },
}, { timestamps: true });

module.exports = mongoose.model('Resource', ResourceSchema);
