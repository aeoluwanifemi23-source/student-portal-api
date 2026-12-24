exports.notFound = (req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
};

// Express 5 forwards errors from async handlers here automatically,
// so controllers don't need their own try/catch blocks.
exports.errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message;

  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyPattern || {})[0] || 'record';
    message = `A student with that ${field} already exists`;
  } else if (err.type === 'entity.parse.failed') {
    message = 'Request body is not valid JSON';
  }

  if (status >= 500) {
    // Log the details, but never send them to the client.
    console.error(err);
    message = 'Something went wrong';
  }

  res.status(status).json({ success: false, message });
};
