const express = require('express');
const { body } = require('express-validator');
const Booking = require('../models/Booking.model');
const Resource = require('../models/Resource.model');
const handleValidation = require('../middleware/expressValidator');

const router = express.Router();

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

// Local today as "YYYY-MM-DD" to match the frontend format
function getTodayString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const createRules = [
  body('resource').notEmpty().withMessage('Resource is required'),
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('bookedBy').trim().notEmpty().withMessage('Booked by is required'),
  body('date')
    .matches(DATE_REGEX)
    .withMessage('Date must be in YYYY-MM-DD format'),
  body('startTime')
    .matches(TIME_REGEX)
    .withMessage('Start time must be in HH:mm format'),
  body('endTime')
    .matches(TIME_REGEX)
    .withMessage('End time must be in HH:mm format'),
];

const updateRules = [
  body('resource').optional().notEmpty().withMessage('Resource cannot be empty'),
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
  body('bookedBy')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Booked by cannot be empty'),
  body('date')
    .optional()
    .matches(DATE_REGEX)
    .withMessage('Date must be in YYYY-MM-DD format'),
  body('startTime')
    .optional()
    .matches(TIME_REGEX)
    .withMessage('Start time must be in HH:mm format'),
  body('endTime')
    .optional()
    .matches(TIME_REGEX)
    .withMessage('End time must be in HH:mm format'),
];

// GET /api/bookings — list bookings with optional ?resource=&date= filters
router.get('/', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.resource) filter.resource = req.query.resource;
    if (req.query.date) filter.date = req.query.date;

    const bookings = await Booking.find(filter)
      .populate('resource', 'name type capacity location')
      .sort({ date: 1, startTime: 1 });

    return res.json(bookings);
  } catch (err) {
    return next(err);
  }
});

// GET /api/bookings/:id — get one booking
router.get('/:id', async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id).populate(
      'resource',
      'name type capacity location'
    );
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    return res.json(booking);
  } catch (err) {
    return next(err);
  }
});

// POST /api/bookings — create a booking after checking time validity and clashes
router.post('/', createRules, handleValidation, async (req, res, next) => {
  try {
    const { resource, title, bookedBy, date, startTime, endTime } = req.body;

    if (date < getTodayString()) {
      return res.status(400).json({ error: 'Date cannot be in the past' });
    }

    if (Booking.toMinutes(endTime) <= Booking.toMinutes(startTime)) {
      return res.status(400).json({ error: 'End time must be after start time' });
    }

    const existingResource = await Resource.findById(resource);
    if (!existingResource) {
      return res.status(404).json({ error: 'Resource not found' });
    }

    const clashes = await Booking.findOverlapping(
      resource,
      date,
      startTime,
      endTime
    );
    if (clashes.length > 0) {
      const clash = clashes[0];
      return res.status(409).json({
        error: `Time slot clashes with "${clash.title}" (${clash.startTime}-${clash.endTime})`,
      });
    }

    const booking = await Booking.create({
      resource,
      title,
      bookedBy,
      date,
      startTime,
      endTime,
      status: 'active',
    });

    await booking.populate('resource', 'name type capacity location');
    return res.status(201).json(booking);
  } catch (err) {
    return next(err);
  }
});

// PUT /api/bookings/:id — update an active booking (excludes itself from clash check)
router.put('/:id', updateRules, handleValidation, async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    if (booking.status === 'cancelled') {
      return res.status(400).json({ error: 'Cannot edit a cancelled booking' });
    }

    const nextResource = req.body.resource ?? String(booking.resource);
    const nextTitle = req.body.title ?? booking.title;
    const nextBookedBy = req.body.bookedBy ?? booking.bookedBy;
    const nextDate = req.body.date ?? booking.date;
    const nextStartTime = req.body.startTime ?? booking.startTime;
    const nextEndTime = req.body.endTime ?? booking.endTime;

    if (nextDate < getTodayString()) {
      return res.status(400).json({ error: 'Date cannot be in the past' });
    }

    if (Booking.toMinutes(nextEndTime) <= Booking.toMinutes(nextStartTime)) {
      return res.status(400).json({ error: 'End time must be after start time' });
    }

    const existingResource = await Resource.findById(nextResource);
    if (!existingResource) {
      return res.status(404).json({ error: 'Resource not found' });
    }

    const clashes = await Booking.findOverlapping(
      nextResource,
      nextDate,
      nextStartTime,
      nextEndTime,
      booking._id
    );
    if (clashes.length > 0) {
      const clash = clashes[0];
      return res.status(409).json({
        error: `Time slot clashes with "${clash.title}" (${clash.startTime}-${clash.endTime})`,
      });
    }

    booking.resource = nextResource;
    booking.title = nextTitle;
    booking.bookedBy = nextBookedBy;
    booking.date = nextDate;
    booking.startTime = nextStartTime;
    booking.endTime = nextEndTime;
    await booking.save();

    await booking.populate('resource', 'name type capacity location');
    return res.json(booking);
  } catch (err) {
    return next(err);
  }
});

// PUT /api/bookings/:id/cancel — mark an active booking as cancelled
router.put('/:id/cancel', async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    if (booking.status === 'cancelled') {
      return res.status(400).json({ error: 'Booking is already cancelled' });
    }

    booking.status = 'cancelled';
    await booking.save();

    await booking.populate('resource', 'name type capacity location');
    return res.json(booking);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
