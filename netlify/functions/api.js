'use strict';
/* Netlify Function: runs the same API as the old Vercel api/[...all].js.
 * netlify.toml sends every /api/* request here. */
const { EventEmitter } = require('events');
const { redisStorage } = require('../../lib/storage');
const { handleApi, bootstrapAdmin } = require('../../lib/handler');

function json(code, obj){
  return { statusCode: code, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, body: JSON.stringify(obj) };
}

exports.handler = async (event) => {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return json(500, { error: 'Missing Redis env vars (KV_REST_API_URL / KV_REST_API_TOKEN). Add them in Netlify → Project configuration → Environment variables, then redeploy.' });

  // Rebuild the request path (/api/...) plus the query string
  const q = event.rawQuery ? '?' + event.rawQuery : '';
  let path = event.path || '/';
  if (path.indexOf('/.netlify/functions/api') === 0) path = '/api' + path.slice('/.netlify/functions/api'.length);

  // Tiny stand-ins for Node's req/res so lib/handler.js works unchanged
  const raw = event.body ? (event.isBase64Encoded ? Buffer.from(event.body, 'base64') : Buffer.from(event.body, 'utf8')) : Buffer.alloc(0);
  const req = new EventEmitter();
  req.url = path + q;
  req.method = (event.httpMethod || 'GET').toUpperCase();
  req.headers = {};
  Object.keys(event.headers || {}).forEach(k => { req.headers[k.toLowerCase()] = event.headers[k]; });
  req.socket = { remoteAddress: req.headers['x-nf-client-connection-ip'] || '' };
  req.destroy = () => {};
  const origOn = req.on.bind(req);
  req.on = (name, cb) => {
    origOn(name, cb);
    if (name === 'end') setImmediate(() => { if (raw.length) req.emit('data', raw); req.emit('end'); });
    return req;
  };

  return new Promise(resolve => {
    const headers = {};
    const res = {
      statusCode: 200,
      setHeader: (k, v) => { headers[k] = v; },
      end: body => resolve({ statusCode: res.statusCode, headers, body: body || '' })
    };
    (async () => {
      const storage = redisStorage(url, token, process.env.REDIS_PREFIX || 'fcm:');
      try {
        await bootstrapAdmin(storage, process.env.ADMIN_USER || '', process.env.ADMIN_PASSWORD || '');
        await handleApi(storage, req, res, { streams: false });
      } catch (e){
        resolve(json(500, { error: e && e.message ? e.message : 'Server error.' }));
      }
    })();
  });
};
