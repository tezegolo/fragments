// src/routes/api/index.js
const express = require('express');
const contentType = require('content-type');
const path = require('path');
const md = require('markdown-it')(); // Added for .md -> .html conversion
const { Fragment } = require('../../model/fragment');
const { createSuccessResponse, createErrorResponse } = require('../../response');
const logger = require('../../logger');
const router = express.Router();

/**
 * Helper to extract and clean the ownerId from req.user
 */
const getOwnerId = (user) => {
  const rawId = typeof user.sub === 'function' ? user.sub() : (user.sub || user.id || user);
  return String(rawId).replace(/<\/?sub>/g, '');
};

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

// 4.4: List fragments (handled in get.js)
router.get('/fragments', require('./get'));

// 4.3: Create fragment
router.post('/fragments', rawBody(), async (req, res) => {
  if (!Buffer.isBuffer(req.body)) {
    return res.status(415).json(createErrorResponse(415, 'unsupported media type'));
  }

  const ownerId = getOwnerId(req.user);

  try {
    const fragment = new Fragment({
      ownerId,
      type: req.headers['content-type'],
      size: req.body.length,
    });

    await fragment.save();
    await fragment.setData(req.body);

    const baseUrl = process.env.API_URL || `${req.protocol}://${req.headers.host}`;
    const location = new URL(`/v1/fragments/${fragment.id}`, baseUrl).toString();
    
    res.setHeader('Location', location);
    return res.status(201).json(createSuccessResponse({ fragment }));
  } catch (err) {
    logger.error({ err }, 'Error creating fragment');
    return res.status(500).json(createErrorResponse(500, 'internal server error'));
  }
});

// 4.7: GET /fragments/:id/info (Metadata)
router.get('/fragments/:id/info', async (req, res) => {
  const ownerId = getOwnerId(req.user);
  try {
    const fragment = await Fragment.byId(ownerId, req.params.id);
    return res.status(200).json(createSuccessResponse({ fragment }));
  } catch (err) {
    logger.warn({ err, ownerId, id: req.params.id }, 'Fragment metadata not found');
    return res.status(404).json(createErrorResponse(404, 'fragment not found'));
  }
});

// 4.5 & 4.8: GET /fragments/:id and /fragments/:id.ext
router.get('/fragments/:id', async (req, res) => {
  const ownerId = getOwnerId(req.user);
  const fullId = req.params.id || '';
  const { name: id, ext } = path.parse(fullId);

  try {
    const fragment = await Fragment.byId(ownerId, id);
    let data = await fragment.getData();
    let responseType = fragment.type;

    if (ext) {
      const extensionMap = {
        '.html': 'text/html',
        '.txt': 'text/plain',
        '.md': 'text/markdown',
        '.json': 'application/json',
      };

      const targetType = extensionMap[ext.toLowerCase()];
      
      // Validation: Check if conversion is supported by the fragment model
      if (!targetType || !fragment.formats.includes(targetType)) {
        return res.status(415).json(createErrorResponse(415, 'unsupported conversion'));
      }

      // Checklist Requirement: Support .md to .html conversion
      if (fragment.type === 'text/markdown' && targetType === 'text/html') {
        const html = md.render(data.toString());
        data = Buffer.from(html);
      }
      
      responseType = targetType;
    }

    res.setHeader('Content-Type', responseType);
    return res.status(200).send(data);
  } catch (err) {
    logger.warn({ err, ownerId, id: fullId }, 'Fragment not found');
    return res.status(404).json(createErrorResponse(404, 'fragment not found'));
  }
});

module.exports = router;
