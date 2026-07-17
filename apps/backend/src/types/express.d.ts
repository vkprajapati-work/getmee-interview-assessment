declare global {
  namespace Express {
    interface Request {
      id: string;
      sessionId?: string;
    }
  }
}

export {};
