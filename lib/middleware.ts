import { NextApiRequest, NextApiResponse } from 'next';
import { verifyToken, JWTPayload } from './jwt';

export interface AuthenticatedRequest extends NextApiRequest {
  user: JWTPayload;
}

export const authenticate = async (
  req: NextApiRequest,
  res: NextApiResponse,
  next: (req: AuthenticatedRequest, res: NextApiResponse) => Promise<void>
) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token required',
      });
    }

    const decoded = verifyToken(token);
    (req as AuthenticatedRequest).user = decoded;
    
    await next(req as AuthenticatedRequest, res);
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token',
    });
  }
};

export const authorize = (...roles: string[]) => {
  return (req: AuthenticatedRequest, res: NextApiResponse, next: () => void) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions',
      });
    }
    next();
  };
};

