import jwt from 'jsonwebtoken';
import { TokenService } from '../../application/ports';

export class JwtTokenService implements TokenService {
  constructor(private readonly secret: string) {}

  sign(userId: string): string {
    return jwt.sign({ userId }, this.secret, { expiresIn: '1d' });
  }

  verify(token: string): { userId: string } {
    const payload = jwt.verify(token, this.secret);
    if (typeof payload === 'string' || typeof payload.userId !== 'string') {
      throw new Error('Invalid token payload');
    }
    return { userId: payload.userId };
  }
}
