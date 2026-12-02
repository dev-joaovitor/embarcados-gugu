import { Request, Response } from "express";
import { asyncRouter } from "../utils/asyncRouter.js";
import { prisma } from "../config/db.js";
import { requireAuth } from "../middleware/auth.js";
import { OrderStatus, PaymentMethod } from "@prisma/client";

export const ordersRouter = asyncRouter();

ordersRouter.use(requireAuth);

function businessError(message: string): Error {
  return Object.assign(new Error(message), { business: true });
}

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

ordersRouter.get("/:id", async (req: Request, res: Response): Promise<void> => {
  const order = await prisma.order.findUnique({
    where: { id: req.params.id },
    include: { items: { include: { product: true } } },
  });

  // Same 404 for missing and foreign orders, so ids cannot be probed.
  if (!order || order.userId !== req.user!.id) {
    res.status(404).json({ error: "Pedido não encontrado." });
    return;
  }

  res.json(order);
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
    const consolidatedItems = new Map<string, number>();
    for (const item of items) {
      if (
        !item ||
        typeof item.productId !== "string" ||
        !item.productId.trim() ||
        typeof item.quantity !== "number" ||
        !Number.isInteger(item.quantity) ||
        item.quantity <= 0
      ) {
        res.status(400).json({ error: "Item com dados inválidos. A quantidade deve ser um inteiro positivo." });
        return;
      }
      const prev = consolidatedItems.get(item.productId) ?? 0;
      consolidatedItems.set(item.productId, prev + item.quantity);
    }

    const result = await prisma.$transaction(async (tx) => {
      let totalCents = 0;
      const orderItemsData: { productId: string; quantity: number; priceCents: number }[] = [];

      for (const [productId, quantity] of consolidatedItems.entries()) {
        const product = await tx.product.findUnique({
          where: { id: productId },
        });

        if (!product) {
          throw businessError("Produto não encontrado.");
        }

        if (product.stock < quantity) {
          throw businessError(`Estoque insuficiente para o produto "${product.name}". Disponível: ${product.stock}.`);
        }

        await tx.product.update({
          where: { id: product.id },
          data: { stock: { decrement: quantity } },
        });

        const itemTotal = product.priceCents * quantity;
        totalCents += itemTotal;

        orderItemsData.push({
          productId: product.id,
          quantity,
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
    // Only business-rule failures are 400; unexpected errors (DB down) are 500.
    const status = error?.business ? 400 : 500;
    res.status(status).json({
      error: status === 400 ? error.message : "Erro ao processar pedido.",
    });
  }
});

ordersRouter.patch("/:id/cancel", async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.id;
  const { id } = req.params;
  const rawReason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
  const cancellationReason = rawReason || "Cancelado pelo cliente.";

  try {
    const cancelledOrder = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        include: { items: true },
      });

      if (!order) {
        const err: any = new Error("Pedido não encontrado.");
        err.status = 404;
        throw err;
      }

      if (order.userId !== userId) {
        const err: any = new Error("Você não tem permissão para cancelar este pedido.");
        err.status = 403;
        throw err;
      }

      if (order.status !== OrderStatus.PENDING) {
        const err: any = new Error("Apenas pedidos pendentes podem ser cancelados.");
        err.status = 400;
        throw err;
      }

      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }

      return tx.order.update({
        where: { id },
        data: {
          status: OrderStatus.CANCELLED,
          cancellationReason,
        },
        include: {
          items: {
            include: { product: true },
          },
        },
      });
    });

    res.json(cancelledOrder);
  } catch (error: any) {
    const status = typeof error?.status === "number" ? error.status : 400;
    res.status(status).json({ error: error.message || "Erro ao cancelar pedido." });
  }
});
