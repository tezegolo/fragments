// src/routes/api/get.js
const { createSuccessResponse, createErrorResponse } = require('../../response');
const {Fragment} = require('../../model/fragment');
const logger = require('../../logger');

module.exports = async (req, res) => {
  try {
    const ownerId = req.user.sub;

    logger.info({ ownerId }, 'GET fragments ownerId');

    const fragments = await Fragment.byUser(
      ownerId,
      req.query.expand === '1'
    );

    res.status(200).json(createSuccessResponse({ fragments }));
  } catch (err) {
    logger.error({ err }, 'Error in GET /fragments');
    res.status(500).json(
      createErrorResponse(500, 'Could not retrieve fragments')
    );
  }
};
