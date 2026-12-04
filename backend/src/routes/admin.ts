import { Request, Response } from "express";
import { asyncRouter } from "../utils/asyncRouter.js";
import { prisma } from "../config/db.js";
import { requireAdmin } from "../middleware/auth.js";
import { OrderStatus, UserStatus } from "@prisma/client";
import { indexProduct, deleteProductFromIndex } from "../services/search.js";

export const adminRouter = asyncRouter();

adminRouter.use(requireAdmin);

const LOW_STOCK_THRESHOLD = 5;

function validateProductNumbers(priceCents: unknown, stock: unknown): string | null {
  const parsedPrice = Number(priceCents);
  const parsedStock = Number(stock);

  if (!Number.isInteger(parsedPrice) || parsedPrice <= 0) {
    return "O preço (em centavos) deve ser um número inteiro maior que zero.";
  }
  if (!Number.isInteger(parsedStock) || parsedStock < 0) {
    return "O estoque deve ser um número inteiro maior ou igual a zero.";
  }
  return null;
}

adminRouter.get("/stats", async (_req: Request, res: Response): Promise<void> => {
  const [pendingUsers, pendingOrders, lowStockProducts, totalProducts, totalOrders] = await Promise.all([
    prisma.user.count({ where: { status: UserStatus.PENDING } }),
    prisma.order.count({ where: { status: OrderStatus.PENDING } }),
    prisma.product.count({ where: { stock: { lte: LOW_STOCK_THRESHOLD } } }),
    prisma.product.count(),
    prisma.order.count(),
  ]);

  res.json({
    pendingUsers,
    pendingOrders,
    lowStockProducts,
    totalProducts,
    totalOrders,
  });
});

adminRouter.get("/users", async (_req: Request, res: Response): Promise<void> => {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      status: true,
      createdAt: true,
    },
  });

  res.json(users);
});

adminRouter.patch("/users/:id/status", async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { status } = req.body;

  if (![UserStatus.APPROVED, UserStatus.REJECTED].includes(status)) {
    res.status(400).json({ error: "Status inválido." });
    return;
  }

  try {
    const user = await prisma.user.update({
      where: { id },
      data: { status },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
      },
    });

    res.json(user);
  } catch (error: any) {
    if (error?.code === "P2025") {
      res.status(404).json({ error: "Usuário não encontrado." });
      return;
    }
    throw error;
  }
});

adminRouter.get("/orders", async (req: Request, res: Response): Promise<void> => {
  const { status } = req.query;
  const where: any = {};

  if (typeof status === "string" && status.trim() !== "") {
    if (!Object.values(OrderStatus).includes(status as OrderStatus)) {
      res.status(400).json({ error: "Filtro de status inválido." });
      return;
    }
    where.status = status as OrderStatus;
  }

  const orders = await prisma.order.findMany({
    where,
    include: {
      user: {
        select: { id: true, name: true, email: true, phone: true },
      },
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

adminRouter.patch("/orders/:id/status", async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { status, cancellationReason } = req.body;

  if (![OrderStatus.ACCEPTED, OrderStatus.CANCELLED].includes(status)) {
    res.status(400).json({ error: "Status inválido." });
    return;
  }

  if (status === OrderStatus.CANCELLED && (!cancellationReason || cancellationReason.trim() === "")) {
    res.status(400).json({ error: "Motivo de cancelamento é obrigatório." });
    return;
  }

  try {
    const updatedOrder = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        include: { items: true },
      });

      if (!order) {
        throw new Error("Pedido não encontrado.");
      }

      if (order.status !== OrderStatus.PENDING) {
        throw new Error("Apenas pedidos pendentes podem ser alterados.");
      }

      if (status === OrderStatus.CANCELLED) {
        for (const item of order.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }

      return tx.order.update({
        where: { id },
        data: {
          status,
          cancellationReason: status === OrderStatus.CANCELLED ? cancellationReason : null,
        },
        include: {
          user: true,
          items: { include: { product: true } },
        },
      });
    });

    res.json(updatedOrder);
  } catch (error: any) {
    res.status(400).json({ error: error.message || "Erro ao atualizar status do pedido." });
  }
});

adminRouter.get("/products", async (req: Request, res: Response): Promise<void> => {
  const { lowStock } = req.query;
  const where = lowStock === "true" ? { stock: { lte: LOW_STOCK_THRESHOLD } } : undefined;

  const products = await prisma.product.findMany({
    where,
    include: { category: true },
    orderBy: { createdAt: "desc" },
  });

  res.json(products);
});

adminRouter.post("/products", async (req: Request, res: Response): Promise<void> => {
  const { name, slug, description, priceCents, stock, imageUrl, categoryId } = req.body;

  if (!name || !slug || !description || priceCents === undefined || stock === undefined || !categoryId) {
    res.status(400).json({ error: "Todos os campos obrigatórios devem ser fornecidos." });
    return;
  }

  const numberError = validateProductNumbers(priceCents, stock);
  if (numberError) {
    res.status(400).json({ error: numberError });
    return;
  }

  const product = await prisma.product.create({
    data: {
      name,
      slug,
      description,
      priceCents: Number(priceCents),
      stock: Number(stock),
      imageUrl: imageUrl || "/images/placeholder.svg",
      categoryId,
    },
    include: { category: true },
  });

  try {
    await indexProduct({
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      priceCents: product.priceCents,
      stock: product.stock,
      imageUrl: product.imageUrl,
      categoryId: product.categoryId,
      categoryName: product.category.name,
      categorySlug: product.category.slug,
    });
  } catch (error) {
    console.error("Elasticsearch sync failed on create", error);
  }

  res.status(201).json(product);
});

adminRouter.put("/products/:id", async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { name, slug, description, priceCents, stock, imageUrl, categoryId } = req.body;

  const numberError = validateProductNumbers(priceCents, stock);
  if (numberError) {
    res.status(400).json({ error: numberError });
    return;
  }

  try {
    const product = await prisma.product.update({
      where: { id },
      data: {
        name,
        slug,
        description,
        priceCents: Number(priceCents),
        stock: Number(stock),
        imageUrl,
        categoryId,
      },
      include: { category: true },
    });

    try {
      await indexProduct({
        id: product.id,
        name: product.name,
        slug: product.slug,
        description: product.description,
        priceCents: product.priceCents,
        stock: product.stock,
        imageUrl: product.imageUrl,
        categoryId: product.categoryId,
        categoryName: product.category.name,
        categorySlug: product.category.slug,
      });
    } catch (error) {
      console.error("Elasticsearch sync failed on update", error);
    }

    res.json(product);
  } catch (error: any) {
    if (error?.code === "P2025") {
      res.status(404).json({ error: "Produto não encontrado." });
      return;
    }
    throw error;
  }
});

adminRouter.delete("/products/:id", async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  try {
    await prisma.product.delete({ where: { id } });
  } catch (error: any) {
    if (error?.code === "P2025") {
      res.status(404).json({ error: "Produto não encontrado." });
      return;
    }
    if (error?.code === "P2003") {
      res.status(409).json({ error: "Não é possível remover um produto vinculado a pedidos existentes." });
      return;
    }
    throw error;
  }

  try {
    await deleteProductFromIndex(id);
  } catch (error) {
    console.error("Elasticsearch sync failed on delete", error);
  }

  res.json({ message: "Produto removido com sucesso." });
});

adminRouter.get("/categories", async (_req: Request, res: Response): Promise<void> => {
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
  });
  res.json(categories);
});

adminRouter.post("/categories", async (req: Request, res: Response): Promise<void> => {
  const { name, slug, description, iconSvg } = req.body;

  if (!name || !slug) {
    res.status(400).json({ error: "Nome e slug são obrigatórios." });
    return;
  }

  const category = await prisma.category.create({
    data: { name, slug, description, iconSvg },
  });

  res.status(201).json(category);
});
