// src/routes/index.js
const { createSuccessResponse} = require('../response');
const { hostname } = require('os');
const { authenticate } = require('../auth');
const express = require('express');
const { version } = require('../../package.json');
//const author = require('../../package.json');
const router = express.Router();

// 1. API routes
router.use(`/v1`, authenticate(), require('./api'));

// 2. Health check route (Modified for Hurl compatibility)
router.get('/', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.status(200).json(
    createSuccessResponse({
      // TODO: make sure these are changed for your name and repo
      author: 'Tony Ezegolo',
      githubUrl: 'https://github.com/tezegolo/fragments',
      version,
      // Include the hostname in the response
      hostname: hostname(),
    })
  )
});

module.exports = router;
