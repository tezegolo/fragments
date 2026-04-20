// src/routes/api/index.js
const express = require('express');
const contentType = require('content-type');
const path = require('path');
const md = require('markdown-it')(); // Added for .md -> .html conversion
const { Fragment } = require('../../model/fragment');
const { createSuccessResponse, createErrorResponse } = require('../../response');
const logger = require('../../logger');
const router = express.Router();
//const hash = require('../../hash');

/**
 * Helper to extract and clean the ownerId from req.user
 */
const getOwnerId = (user) => {
  //const rawId = typeof user.sub === 'function' ? user.sub() : (user.sub || user.id || user);
  const id = typeof user === 'string' ? user : (user.sub || user.id || user);
  return String(id).replace(/<\/?sub>/g, '');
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

  //const ownerId = getOwnerId(req.user);
  const ownerId = getOwnerId(req.user);

  try {
    // 1. Clean the content-type (remove charsets like ; charset=utf-8)
    const { type } = contentType.parse(req); 

    const fragment = new Fragment({
      ownerId,
      type: type, // Use the cleaned type here!
      size: req.body.length,
    });

    console.log("DEBUG: entering handler", req.method, req.url);
    console.log("BODY:", req.body);
    console.log("TYPE:", typeof req.body);
    //await fragment.save();
    try {
      await fragment.setData(req.body);
        } catch (err) {
           console.error("ERROR:", err);
          throw err;
        }


    const baseUrl = process.env.API_URL || `${req.protocol}://${req.headers.host}`;
    const location = new URL(`/v1/fragments/${fragment.id}`, baseUrl).toString();
    
    res.setHeader('Location', location);
    // Use your createSuccessResponse helper
    return res.status(201).json(createSuccessResponse({ fragment }));
  } catch (err) {
    console.error('DEBUG: POST /v1/fragments failed:', err);
    // This will send the ACTUAL error message back to Hurl so you can read it
    return res.status(500).json({
      status: 'error',
      debug_message: err.message,
      debug_stack: err.stack
    });
  }
});

// GET /fragments/:id/info (Metadata)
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

// GET /fragments/:id and /fragments/:id.ext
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
        '.png': 'image/png',     
        '.jpg': 'image/jpeg',    
        '.jpeg': 'image/jpeg',  
        '.webp': 'image/webp',   
        '.avif': 'image/avif', 
        '.gif': 'image/gif',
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

// PUT /fragments/:id
router.put('/fragments/:id', rawBody(), async (req, res) => {
  const ownerId = getOwnerId(req.user);
  const { name: id } = path.parse(req.params.id);
  console.log(`Updating fragment ${req.params.id} for owner ${ownerId}`);


  try {
    // 1. Fetch the existing fragment
    const fragment = await Fragment.byId(ownerId, id);

    // 2. Check if the incoming Content-Type matches the existing type
    // Note: The spec usually says you cannot change the Type during a PUT
    const { type } = contentType.parse(req);
    if (type !== fragment.type) {
      return res.status(400).json(createErrorResponse(400, 'Content-Type cannot be changed'));
    }

    // 3. Update the data and metadata
    await fragment.setData(req.body); // This should update .size and .updated internally
    
    return res.status(200).json(createSuccessResponse({ fragment }));
  } catch (err) {
    logger.warn({ err, ownerId, id }, 'Update failed');
    return res.status(404).json(createErrorResponse(404, 'fragment not found'));
  }
});

router.delete('/fragments/:id', async (req, res) => {
  const ownerId = getOwnerId(req.user);
  const { name: id } = path.parse(req.params.id);

  try {
    await Fragment.delete(ownerId, id);
    return res.status(200).json(createSuccessResponse());
  } catch (err) {
    // THIS IS THE KEY: Log the actual error message to your console
    logger.error({ err }, 'DELETE operation failed internally');
    console.error("DELETE CRASHED:", err);
    
    // If it's a "missing entry" error from MemoryDB, 404 is correct.
    // But if it's an AWS error, 404 is misleading.
    return res.status(404).json(createErrorResponse(404, err.message));
  }
});


module.exports = router;
