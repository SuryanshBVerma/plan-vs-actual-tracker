import { NextFunction, Request, Response } from 'express';
import { TokenService } from '../../../application/ports';

export const requireAuth = (tokenService: TokenService) => {
  return (request: Request, _response: Response, next: NextFunction) => {
    const header = request.header('authorization');
    if (!header?.startsWith('Bearer ')) {
      return next(Object.assign(new Error('Authentication required'), { code: 'UNAUTHORIZED' }));
    }

    try {
      request.userId = tokenService.verify(header.slice('Bearer '.length)).userId;
      return next();
    } catch {
      return next(Object.assign(new Error('Invalid or expired token'), { code: 'UNAUTHORIZED' }));
    }
  };
};

declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}
