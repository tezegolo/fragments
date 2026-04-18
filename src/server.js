// src/server.js
require('dotenv').config();

const stoppable = require('stoppable');
const logger = require('./logger');
const app = require('./app');
const port = parseInt(process.env.PORT || '8080', 10);
const server = stoppable(
  app.listen(port,'0.0.0.0', () => {
    logger.info(`Server started on port ${port}`);
  })
);

module.exports = server;
