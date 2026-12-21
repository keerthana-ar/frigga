const { validationResult } = require('express-validator');

// Route middleware: returns 400 with the first validation message if rules fail
function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: errors.array()[0].msg });
  }
  next();
}

module.exports = handleValidation;
