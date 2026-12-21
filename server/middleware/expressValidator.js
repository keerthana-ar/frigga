// Simple global express-validator middleware: parse and check that
// the request body contains a JSON object.
const { validationResult } = require('express-validator');

async function expressValidator(req, res, next) {
  if (!req.body || typeof req.body !== 'object') {
    return res.status(400).json({ error: 'Request body must be a JSON object' });
  }
  next();
}

module.exports = expressValidator;
