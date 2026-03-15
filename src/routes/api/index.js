// src/routes/api/index.js
const express = require('express');
const contentType = require('content-type');
const path = require('path');
const { Fragment } = require('../../model/fragment');
const { createSuccessResponse, createErrorResponse } = require('../../response');
const logger = require('../../logger');
const router = express.Router();
//const passport = require('passport');

//const authenticate = () => passport.authenticate(['bearer', 'http'], { session: false });

const rawBody = () =>
  express.raw({
    inflate: true,
    limit: '5mb',
    type: (req) => {
      try {
        const { type } = contentType.parse(req);
        return Fragment.isSupportedType(type);
      } catch {
        return false;
      }
    },
  });

router.get('/fragments', require('./get'));

router.post('/fragments', rawBody(), async (req, res) => {
  if (!Buffer.isBuffer(req.body)) {
    logger.warn(
      { contentType: req.headers['content-type'] },
      'Unsupported or invalid Content-Type for fragment creation'
    );
    return res
      .status(415)
      .json(createErrorResponse(415, 'unsupported media type'));
  }

  const ownerId = req.user?.sub || req.user?.id || req.user;

  try {
    logger.debug(
      {
        ownerId,
        contentType: req.headers['content-type'],
        size: req.body.length,
      },
      'Creating new fragment'
    );

    const fragment = new Fragment({
      ownerId,
      type: req.headers['content-type'],
      size: req.body.length,
    });

    await fragment.save();
    await fragment.setData(req.body);

    const baseUrl =
      process.env.API_URL || `${req.protocol}://${req.headers.host}`;
    const location = new URL(`/v1/fragments/${fragment.id}`, baseUrl).toString();
    res.setHeader('Location', location);

    logger.info(
      {
        id: fragment.id,
        ownerId: fragment.ownerId,
        type: fragment.type,
        size: fragment.size,
      },
      'Fragment created'
    );

    return res.status(201).json(
      createSuccessResponse({
        fragment: {
          id: fragment.id,
          ownerId: fragment.ownerId,
          created: fragment.created,
          updated: fragment.updated,
          type: fragment.type,
          size: fragment.size,
        },
      })
    );
  } catch (err) {
    logger.error({ err }, 'Error creating fragment');
    return res
      .status(500)
      .json(createErrorResponse(500, 'internal server error'));
  }
});

router.get('/fragments/:id', async (req, res) => {
  const ownerId = req.user?.sub || req.user?.id || req.user;
  const fullId = req.params.id || '';
  const { name: id, ext } = path.parse(fullId);

  try {
    const fragment = await Fragment.byId(ownerId, id);
    let data = await fragment.getData();
    let contentType = fragment.type;

    if (ext) {
      const extensionMap = {
        '.html': 'text/html',
        '.txt': 'text/plain',
        '.md': 'text/markdown',
      };

      const targetType = extensionMap[ext.toLowerCase()];

      if (!targetType || !fragment.formats.includes(targetType)) {
        logger.warn({ id, ext }, 'Unsupported conversion requested');
        return res.status(415).json(createErrorResponse(415, 'unsupported conversion'));
      }

      data = await fragment.convertTo(ext);
      contentType = targetType;
    }

    res.setHeader('Content-Type', contentType);
    logger.info({ id, ownerId, contentType }, 'Returning fragment data');
    return res.status(200).send(data);
  } catch (err) {
    logger.warn({ err, ownerId, id: fullId }, 'Fragment not found');
    return res.status(404).json(createErrorResponse(404, 'fragment not found'));
  }
});


module.exports = router;
