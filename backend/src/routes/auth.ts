import { Router, Request, Response } from "express";
import bcrypt from "bcrypt";
import { prisma } from "../config/db.js";
import { UserStatus } from "@prisma/client";

export const authRouter = Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(email: unknown): string {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

authRouter.post("/register", async (req: Request, res: Response): Promise<void> => {
  const { name, email, password, phone } = req.body;
  const trimmedName = typeof name === "string" ? name.trim() : "";
  const normalizedEmail = normalizeEmail(email);

  if (!trimmedName || !normalizedEmail || typeof password !== "string" || !password) {
    res.status(400).json({ error: "Nome, e-mail e senha são obrigatórios." });
    return;
  }

  if (!EMAIL_REGEX.test(normalizedEmail)) {
    res.status(400).json({ error: "Formato de e-mail inválido." });
    return;
  }

  if (password.length < 6) {
    res.status(400).json({ error: "A senha deve ter pelo menos 6 caracteres." });
    return;
  }

  const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (existing) {
    res.status(409).json({ error: "E-mail já cadastrado na plataforma." });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.user.create({
    data: {
      name: trimmedName,
      email: normalizedEmail,
      phone: typeof phone === "string" ? phone.trim() || null : null,
      passwordHash,
      status: UserStatus.PENDING,
    },
  });

  res.status(201).json({
    message: "Cadastro realizado com sucesso! Sua conta está em análise por um administrador e será liberada em breve.",
  });
});

authRouter.post("/login", async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail || typeof password !== "string" || !password) {
    res.status(400).json({ error: "E-mail e senha são obrigatórios." });
    return;
  }

  const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (!user) {
    res.status(401).json({ error: "Credenciais inválidas." });
    return;
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    res.status(401).json({ error: "Credenciais inválidas." });
    return;
  }

  if (user.status === UserStatus.PENDING) {
    res.status(403).json({
      error: "Sua conta ainda está aguardando aprovação do administrador.",
    });
    return;
  }

  if (user.status === UserStatus.REJECTED) {
    res.status(403).json({
      error: "Seu cadastro foi recusado. Entre em contato com o suporte.",
    });
    return;
  }

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  const session = await prisma.session.create({
    data: {
      userId: user.id,
      expiresAt,
    },
  });

  res.cookie("sessionId", session.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: expiresAt,
  });

  res.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
});

authRouter.post("/logout", async (req: Request, res: Response): Promise<void> => {
  const sessionId = req.cookies?.sessionId;
  if (sessionId) {
    await prisma.session.deleteMany({ where: { id: sessionId } });
  }
  res.clearCookie("sessionId");
  res.json({ message: "Desconectado com sucesso." });
});

authRouter.get("/me", async (req: Request, res: Response): Promise<void> => {
  if (!req.user) {
    res.json({ user: null });
    return;
  }

  res.json({
    user: req.user,
  });
});
