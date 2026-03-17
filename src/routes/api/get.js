const { createSuccessResponse, createErrorResponse } = require('../../response');
const { Fragment } = require('../../model/fragment');
const logger = require('../../logger');

module.exports = async (req, res) => {
  try {
    // 1. Extract the raw ownerId
    const rawOwnerId = typeof req.user.sub === 'function' ? req.user.sub() : (req.user.sub || req.user.id || req.user);
    
    // 2. Clean it to remove literal <sub> tags (fixes the test environment bug)
    const ownerId = String(rawOwnerId).replace(/<\/?sub>/g, '');

    logger.info({ ownerId }, 'GET fragments ownerId');

    // 3. Pass the expansion flag to the model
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
