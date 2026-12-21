import jwt from 'jsonwebtoken';
import { HttpError } from '../validate.js';

export function requireAuth(jwtSecret) {
  return (req, res, next) => {
    const token = req.get('Authorization')?.replace(/^Bearer /, '');
    try {
      req.userId = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] }).userId;
    } catch {
      throw new HttpError(401, 'Потрібно увійти');
    }
    next();
  };
}
