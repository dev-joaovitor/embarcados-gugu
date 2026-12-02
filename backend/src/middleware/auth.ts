import { Request, Response, NextFunction } from "express";
import { prisma } from "../config/db.js";
import { Role } from "@prisma/client";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        name: string;
        role: Role;
      };
      sessionId?: string;
    }
  }
}

export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await resolveSession(req, res);
    next();
  } catch (error) {
    next(error);
  }
}

async function resolveSession(req: Request, res: Response): Promise<void> {
  const sessionId = req.cookies?.sessionId;
  if (!sessionId) return;

  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    include: { user: true },
  });

  if (!session || session.expiresAt < new Date()) {
    if (session) {
      await prisma.session.delete({ where: { id: sessionId } });
    }
    res.clearCookie("sessionId");
    return;
  }

  req.sessionId = session.id;
  req.user = {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
    role: session.user.role,
  };
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: "Autenticação necessária" });
    return;
  }
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== Role.ADMIN) {
    res.status(403).json({ error: "Acesso restrito a administradores" });
    return;
  }
  next();
}
