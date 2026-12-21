const express = require('express');
const { body } = require('express-validator');
const Resource = require('../models/Resource.model');
const Booking = require('../models/Booking.model');
const handleValidation = require('../middleware/expressValidator');

const router = express.Router();

const createRules = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('type')
    .isIn(['lab', 'hall', 'room'])
    .withMessage('Type must be lab, hall, or room'),
  body('capacity')
    .isInt({ min: 1 })
    .withMessage('Capacity must be a whole number of at least 1'),
  body('location').trim().notEmpty().withMessage('Location is required'),
];

const updateRules = [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('type')
    .optional()
    .isIn(['lab', 'hall', 'room'])
    .withMessage('Type must be lab, hall, or room'),
  body('capacity')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Capacity must be a whole number of at least 1'),
  body('location')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Location cannot be empty'),
];

// GET /api/resources — list all resources
router.get('/', async (req, res, next) => {
  try {
    const resources = await Resource.find().sort({ name: 1 });
    return res.json(resources);
  } catch (err) {
    return next(err);
  }
});

// GET /api/resources/:id — get one resource
router.get('/:id', async (req, res, next) => {
  try {
    const resource = await Resource.findById(req.params.id);
    if (!resource) {
      return res.status(404).json({ error: 'Resource not found' });
    }
    return res.json(resource);
  } catch (err) {
    return next(err);
  }
});

// POST /api/resources — create a resource
router.post('/', createRules, handleValidation, async (req, res, next) => {
  try {
    const { name, type, capacity, location } = req.body;
    const resource = await Resource.create({
      name,
      type,
      capacity: Number(capacity),
      location,
    });
    return res.status(201).json(resource);
  } catch (err) {
    return next(err);
  }
});

// PUT /api/resources/:id — update a resource
router.put('/:id', updateRules, handleValidation, async (req, res, next) => {
  try {
    const updates = {};
    if (req.body.name !== undefined) updates.name = req.body.name;
    if (req.body.type !== undefined) updates.type = req.body.type;
    if (req.body.capacity !== undefined) updates.capacity = Number(req.body.capacity);
    if (req.body.location !== undefined) updates.location = req.body.location;

    const resource = await Resource.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!resource) {
      return res.status(404).json({ error: 'Resource not found' });
    }
    return res.json(resource);
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/resources/:id — block deletion if active bookings exist
router.delete('/:id', async (req, res, next) => {
  try {
    const resource = await Resource.findById(req.params.id);
    if (!resource) {
      return res.status(404).json({ error: 'Resource not found' });
    }

    const hasActiveBooking = await Booking.exists({
      resource: resource._id,
      status: 'active',
    });
    if (hasActiveBooking) {
      return res.status(409).json({
        error: 'Cannot delete resource with active bookings. Cancel them first.',
      });
    }

    await resource.deleteOne();
    return res.json({ message: 'Resource deleted' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
