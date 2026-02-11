// src/routes/index.js
const { authenticate } = require('../auth');
const express = require('express');
const { createSuccessResponse} = require('../response');
const { version, author } = require('../../package.json');
const router = express.Router();
router.use(`/v1`, authenticate(), require('./api'));

router.get('/', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.status(200).json(
createSuccessResponse({
    description: 'fragments service running normally',
    author,
    githubUrl: 'https://github.com/tezegolo/fragments',
    version,
    timestamp: new Date().toISOString(),
  })
);
});

module.exports = router;
