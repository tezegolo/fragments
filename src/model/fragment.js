//src/model/fragment.js
const { randomUUID } = require('crypto');
const contentType = require('content-type');
const md = require('markdown-it')();
const sharp = require('sharp');

const {
  readFragment,
  writeFragment,
  readFragmentData,
  writeFragmentData,
  listFragments,
  deleteFragment,
} = require('./data');

const SUPPORTED_TYPES = new Set([
  'text/plain',
  'text/markdown',
  'text/html',
  'application/json',
  'image/png',    
  'image/jpeg',   
  'image/webp',   
  'image/avif',   
  'image/gif',
]);

class Fragment {

  async convertTo(extension) {
    const data = await this.getData();
    const type = this.mimeType;

  // 1. Handle Image Conversions
  if (type.startsWith('image/')) {
    const image = sharp(data);
    switch (extension) {
      case '.webp': return image.webp().toBuffer();
      case '.png':  return image.png().toBuffer();
      case '.jpg':
      case '.jpeg': return image.jpeg().toBuffer();
      case '.gif':  return image.gif().toBuffer();
      case '.avif': return image.avif().toBuffer();
      default:
        // If the extension is the original type, return data as is
        return data;
    }
  }
    const text = data.toString('utf-8');

    if (extension === '.html' && this.mimeType === 'text/markdown') {
      return Buffer.from(md.render(text));
    }

    if (extension === '.txt') {
      return Buffer.from(text);
    }

    return data;
  }

  constructor({ id, ownerId, created, updated, type, size }) {
    if (!ownerId) throw new Error('ownerId is required');
    if (!type) throw new Error('type is required');

    const parsed = contentType.parse(type);

    if (!Fragment.isSupportedType(parsed.type)) {
      throw new Error('invalid type');
    }

    if (size === undefined) {
      size = 0;
    } else {
      if (typeof size !== 'number' || Number.isNaN(size)) {
        throw new Error('size must be a number');
      }
      if (size < 0) {
        throw new Error('size cannot be negative');
      }
    }

    const now = new Date().toISOString();

    this.id = id || randomUUID();
    this.ownerId = ownerId;
    this.type = type; 
    this.size = size;

    this.created = created || now;
    this.updated = updated || this.created;
  }

  static async byUser(ownerId, expand = false) {
    const results = await listFragments(ownerId, expand);

    if (!expand) {
      return results || [];
    }

    return (results || []).map((f) => {
      const obj = typeof f === 'string' ? JSON.parse(f) : f;
      return new Fragment(obj);
    });
  }

  static async byId(ownerId, id) {
    const fragment = await readFragment(ownerId, id);
    if (!fragment) {
      throw new Error('fragment not found');
    }
    return new Fragment(fragment);
  }

  static delete(ownerId, id) {
    return deleteFragment(ownerId, id);
  }

  _bumpUpdated() {
    const prev = Date.parse(this.updated);
    const now = Date.now();
    const nextMs = now <= prev ? prev + 1 : now;
    this.updated = new Date(nextMs).toISOString();
  }

  save() {
    this._bumpUpdated();

    return writeFragment({
      id: this.id,
      ownerId: this.ownerId,
      created: this.created,
      updated: this.updated,
      type: this.type,
      size: this.size,
    });
  }

  getData() {
    return readFragmentData(this.ownerId, this.id);
  }

  async setData(data) {
    if (!Buffer.isBuffer(data)) {
      throw new Error('data must be a Buffer');
    }

    await writeFragmentData(this.ownerId, this.id, data);

    this.size = Buffer.byteLength(data);
    this._bumpUpdated();

    await this.save();
  }

  get mimeType() {
    const { type } = contentType.parse(this.type);
    return type;
  }

  get isText() {
    return this.mimeType.startsWith('text/');
  }

  get formats() {
    const type = this.mimeType;

    if (type === 'text/markdown') {
      return ['text/markdown', 'text/html', 'text/plain'];
    }
    
    if (type === 'application/json') {
      return ['application/json', 'text/plain'];
    }

    if (type === 'text/html') {
      return ['text/html', 'text/plain'];
    }

    if (type.startsWith('image/')) {
    return ['image/png', 'image/jpeg', 'image/webp', 'image/avif', 'image/gif'];
    }

    return ['text/plain'];
  }

  static isSupportedType(value) {
    try {
      const { type } = contentType.parse(value);
      return SUPPORTED_TYPES.has(type);
    } catch {
      return false;
    }
  }
}

module.exports.Fragment = Fragment;
