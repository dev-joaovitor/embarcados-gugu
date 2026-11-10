import { Router, Request, Response } from "express";
import { prisma } from "../config/db.js";
import { requireAuth } from "../middleware/auth.js";
import { OrderStatus, PaymentMethod } from "@prisma/client";

export const ordersRouter = Router();

ordersRouter.use(requireAuth);

ordersRouter.get("/", async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.id;

  const orders = await prisma.order.findMany({
    where: { userId },
    include: {
      items: {
        include: {
          product: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  res.json(orders);
});

ordersRouter.post("/", async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.id;
  const { items, paymentMethod } = req.body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    res.status(400).json({ error: "O pedido deve conter pelo menos um item." });
    return;
  }

  if (!paymentMethod || !Object.values(PaymentMethod).includes(paymentMethod)) {
    res.status(400).json({ error: "Método de pagamento inválido." });
    return;
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      let totalCents = 0;
      const orderItemsData: { productId: string; quantity: number; priceCents: number }[] = [];

      for (const item of items) {
        if (!item.productId || !item.quantity || item.quantity <= 0) {
          throw new Error("Item com dados inválidos.");
        }

        const product = await tx.product.findUnique({
          where: { id: item.productId },
        });

        if (!product) {
          throw new Error(`Produto não encontrado.`);
        }

        if (product.stock < item.quantity) {
          throw new Error(`Estoque insuficiente para o produto "${product.name}". Disponível: ${product.stock}.`);
        }

        await tx.product.update({
          where: { id: product.id },
          data: { stock: { decrement: item.quantity } },
        });

        const itemTotal = product.priceCents * item.quantity;
        totalCents += itemTotal;

        orderItemsData.push({
          productId: product.id,
          quantity: item.quantity,
          priceCents: product.priceCents,
        });
      }

      const order = await tx.order.create({
        data: {
          userId,
          status: OrderStatus.PENDING,
          paymentMethod,
          totalCents,
          items: {
            create: orderItemsData,
          },
        },
        include: {
          items: {
            include: { product: true },
          },
        },
      });

      return order;
    });

    res.status(201).json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message || "Erro ao processar pedido." });
  }
});
