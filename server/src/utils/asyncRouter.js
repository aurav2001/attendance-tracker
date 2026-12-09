import express from 'express';

// Express 4 does not forward errors thrown inside async handlers, so a failed
// DB call left the request hanging (and could crash the process). This router
// wraps every handler so rejected promises reach the app error handler.
const METHODS = ['get', 'post', 'put', 'patch', 'delete'];

function wrap(fn) {
  if (typeof fn !== 'function' || fn.length > 3) return fn;
  return function wrapped(req, res, next) {
    try {
      const result = fn(req, res, next);
      if (result && typeof result.catch === 'function') result.catch(next);
    } catch (err) {
      next(err);
    }
  };
}

export function asyncRouter() {
  const router = express.Router();
  for (const method of METHODS) {
    const original = router[method].bind(router);
    router[method] = (path, ...handlers) => original(path, ...handlers.map(wrap));
  }
  return router;
}
