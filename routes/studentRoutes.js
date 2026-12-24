const express = require('express');
const { rateLimit } = require('express-rate-limit');
const {
  createStudent,
  login,
  getStudent,
  updateStudent,
  deleteStudent,
} = require('../controllers/studentController');
const { requireAuth, requireSelf } = require('../middleware/auth');

const router = express.Router();

// Slows down password guessing.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts. Try again in 15 minutes.' },
});

router.post('/', createStudent);
router.post('/login', loginLimiter, login);

router
  .route('/:id')
  .all(requireAuth, requireSelf)
  .get(getStudent)
  .put(updateStudent)
  .delete(deleteStudent);

module.exports = router;
