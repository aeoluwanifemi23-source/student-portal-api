const express = require('express');
const helmet = require('helmet');
const studentRoutes = require('./routes/studentRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

// The app is separate from server.js so tests can load it without
// opening a port or connecting to the real database.
const app = express();

app.use(helmet());
app.use(express.json({ limit: '10kb' }));

app.get('/', (req, res) => {
  res.send('Student Portal API is running');
});

app.use('/api/students', studentRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
