const express = require('express');
const cors = require('./middleware/cors');
const expressValidator = require('./middleware/expressValidator');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(express.json());
app.use(cors());
app.use(expressValidator());

// Routes will be mounted here
// app.use('/api/resources', require('./routes/resourceRoutes'));
// app.use('/api/bookings', require('./routes/bookingRoutes'));

// Central error handling must be last
app.use(errorHandler);

module.exports = app;
