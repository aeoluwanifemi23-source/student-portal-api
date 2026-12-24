const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name is too long'],
    },
    regNumber: {
      type: String,
      required: [true, 'Registration number is required'],
      unique: true,
      trim: true,
      maxlength: [30, 'Registration number is too long'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    // Only the bcrypt hash is stored. select: false keeps it out of queries
    // unless it is asked for by name.
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true }
);

studentSchema.methods.setPassword = async function setPassword(password) {
  this.passwordHash = await bcrypt.hash(password, 10);
};

studentSchema.methods.checkPassword = function checkPassword(password) {
  return bcrypt.compare(password, this.passwordHash);
};

// Never include the hash in a response.
studentSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Student', studentSchema);
