const express = require('express');
const cors = require('./middleware/cors');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(cors);
app.use(express.json());

// Mount API routes
app.use('/api/resources', require('./routes/resourceRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));

// Return JSON 404 for unknown endpoints
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Central error handling must be last
app.use(errorHandler);

module.exports = app;
