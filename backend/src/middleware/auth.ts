import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import config from '../config';
import logger from '../utils/logger';

// Extend the Express Request type to include a user property
declare module 'express-serve-static-core' {
  interface Request {
    user?: {
      id: string;
      isAdmin: boolean;
      // Add any other user properties you expect in the JWT payload
    };
  }
}

interface JwtPayload {
  id: string;
  isAdmin: boolean;
  // Add any other properties you expect in the JWT payload
}

/**
 * Middleware to verify JWT token and attach user information to the request.
 */
export const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
  // Get token from header
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'No token, authorization denied' });
  }

  const token = authHeader.split(' ')[1];

  try {
    // Verify token
    const decoded = jwt.verify(token, config.security.jwtSecret) as JwtPayload;

    // Attach user to the request
    req.user = {
      id: decoded.id,
      isAdmin: decoded.isAdmin,
    };

    next();
  } catch (err: any) {
    logger.error({ error: err.message }, 'Token is not valid');
    res.status(403).json({ success: false, error: 'Token is not valid' });
  }
};

/**
 * Middleware to check if the authenticated user is an administrator.
 */
export const adminMiddleware = (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ success: false, error: 'Not authenticated' });
  }

  if (!req.user.isAdmin) {
    return res.status(403).json({ success: false, error: 'Requires admin privileges' });
  }

  next();
};
