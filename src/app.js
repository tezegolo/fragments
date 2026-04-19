// src/app.js
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const passport = require('passport');
const auth = require('./auth');
const { createErrorResponse, createSuccessResponse} = require('./response');
const { version, author } = require('../package.json');

const logger = require('./logger');
const pino = require('pino-http')({
  logger,
});

const app = express();

app.use(pino);

app.use(helmet());

app.use(cors());

app.use(compression());

app.use(passport.initialize());

app.use('/', require('./routes'));

// 4.1: GET /health check
app.get('/health', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.status(200).json(
    createSuccessResponse({
      author,
      version,
    })
  );
});

const isCognito = !!(process.env.AWS_COGNITO_POOL_ID && process.env.AWS_COGNITO_CLIENT_ID);
passport.use(isCognito ? 'bearer' : 'http', auth.strategy());

//app.use(express.raw({ type: 'text/plain' }));
//app.use(express.raw({ type: 'text/markdown' }));
//app.use(express.raw({ type: 'text/html' }));

// Support parsing JSON bodies
//app.use(express.json());

app.use((req, res) => {
  res.status(404).json({
    status: 'error',
    error: {
      message: 'not found',
      code: 404,
    },
  });
});

// Add error-handling middleware to deal with anything else
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || 500;
  const message = err.message || 'unable to process request';

  if (status > 499) {
    logger.error({ err }, `Error processing request`);
  }

  res.status(status).json(createErrorResponse(status, message));
});



module.exports = app; 
