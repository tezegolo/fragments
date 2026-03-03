// src/routes/api/get.js
const { createSuccessResponse, createErrorResponse } = require('../../response');
const {Fragment} = require('../../model/fragment');
const logger = require('../../logger');

// src/routes/api/get.js
module.exports = async (req, res) => {
  try {
    // Robust way to get the subject/ID string
    const ownerId = typeof req.user.sub === 'function' ? req.user.sub() : req.user.sub;

    logger.info({ ownerId }, 'GET fragments ownerId');

    // Make sure we actually have a string before proceeding
    if (typeof ownerId !== 'string') {
       throw new Error(`ownerId must be a string, got ${typeof ownerId}`);
    }

    const fragments = await Fragment.byUser(
      ownerId,
      req.query.expand === '1'
    );

    res.status(200).json(createSuccessResponse({ fragments }));
  } catch (err) {
    logger.error({ err }, 'Error in GET /fragments');
    res.status(500).json(
      createErrorResponse(500, err.message || 'Could not retrieve fragments')
    );
  }
};
