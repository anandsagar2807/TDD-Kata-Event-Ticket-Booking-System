import type { UserRecord } from '../data/store';

declare global {
  namespace Express {
    interface Request {
      user?: UserRecord;
    }
  }
}

export {};
