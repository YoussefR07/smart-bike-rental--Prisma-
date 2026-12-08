const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();
app.use(cors());
app.use(express.json());
app.use((req, res, next) => {
  if (req.body === undefined) req.body = {};
  if (Array.isArray(req.body)) return res.status(400).json({ error: 'Body must be a JSON object' });
  next();
});
app.use('/api', routes);
app.use(errorHandler);   // must stay last

module.exports = app;
