const jwt = require('jsonwebtoken');
const Student = require('../models/Student');
const ApiError = require('../utils/ApiError');

const signToken = (student) =>
  jwt.sign({}, process.env.JWT_SECRET, { subject: student.id, expiresIn: '1h' });

// Accept text only. Without this, a login body such as
// { "email": { "$ne": null } } would reach MongoDB as a query operator.
function requireText(body, fields) {
  for (const field of fields) {
    if (typeof body[field] !== 'string' || !body[field].trim()) {
      throw new ApiError(400, `${field} is required and must be text`);
    }
  }
}

// @desc    Create a new student account
// @route   POST /api/students
exports.createStudent = async (req, res) => {
  const body = req.body || {};
  requireText(body, ['name', 'regNumber', 'email', 'password']);
  const { name, regNumber, email, password } = body;

  // bcrypt ignores everything after 72 bytes, so don't accept longer ones.
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    throw new ApiError(400, 'Password must be between 8 and 72 characters');
  }

  const student = new Student({ name, regNumber, email });
  await student.setPassword(password);
  await student.save();

  res.status(201).json({
    success: true,
    message: 'Student account created successfully',
    token: signToken(student),
    data: student,
  });
};

// @desc    Log in and get a token
// @route   POST /api/students/login
exports.login = async (req, res) => {
  const body = req.body || {};
  requireText(body, ['email', 'password']);

  const student = await Student.findOne({ email: body.email.trim().toLowerCase() }).select(
    '+passwordHash'
  );
  // Same message either way, so nobody can test which emails have accounts.
  if (!student || !(await student.checkPassword(body.password))) {
    throw new ApiError(401, 'Incorrect email or password');
  }

  res.json({ success: true, token: signToken(student), data: student });
};

// @desc    Get your own details
// @route   GET /api/students/:id
exports.getStudent = async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) throw new ApiError(404, 'Student not found');

  res.json({ success: true, data: student });
};

// @desc    Update your profile. ONLY name and regNumber are allowed.
// @route   PUT /api/students/:id
exports.updateStudent = async (req, res) => {
  const body = req.body || {};
  if (body.email !== undefined) {
    throw new ApiError(
      403,
      'Email address cannot be updated. Only name and registration number can be changed.'
    );
  }

  const fields = ['name', 'regNumber'].filter((field) => body[field] !== undefined);
  if (fields.length === 0) {
    throw new ApiError(400, 'Provide at least a name or registration number to update');
  }
  requireText(body, fields);

  const student = await Student.findById(req.params.id);
  if (!student) throw new ApiError(404, 'Student not found');
  for (const field of fields) student[field] = body[field];
  await student.save({ validateModifiedOnly: true });

  res.json({
    success: true,
    message: 'Student profile updated successfully',
    data: student,
  });
};

// @desc    Delete your account
// @route   DELETE /api/students/:id
exports.deleteStudent = async (req, res) => {
  const student = await Student.findByIdAndDelete(req.params.id);
  if (!student) throw new ApiError(404, 'Student not found');

  res.json({ success: true, message: 'Student account deleted successfully' });
};
