import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

/**
 * Requires a valid `Authorization: Bearer <jwt>` header.
 * Puts { id, role } on req.user; anything else is a 401.
 */
export function authGuard(req, res, next) {
  const header = req.get('authorization') ?? '';
  const [scheme, token] = header.split(' ');

  if (!token || scheme?.toLowerCase() !== 'bearer') {
    return res
      .status(401)
      .json({ success: false, message: 'Authentication required. Please sign in.' });
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    req.user = { id: payload.sub ?? payload.id, role: payload.role };
    return next();
  } catch {
    return res
      .status(401)
      .json({ success: false, message: 'Your session has expired. Please sign in again.' });
  }
}

export default authGuard;
