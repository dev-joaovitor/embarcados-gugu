import { Router, Request, Response } from "express";
import { prisma } from "../config/db.js";
import { searchProducts } from "../services/search.js";

export const productsRouter = Router();

productsRouter.get("/", async (req: Request, res: Response): Promise<void> => {
  const { q, category, minPrice, maxPrice, page } = req.query;

  try {
    const minPriceNum = minPrice ? parseInt(minPrice as string, 10) : undefined;
    const maxPriceNum = maxPrice ? parseInt(maxPrice as string, 10) : undefined;
    const pageNum = page ? Math.max(1, parseInt(page as string, 10)) : 1;

    const result = await searchProducts(
      q as string | undefined,
      category as string | undefined,
      minPriceNum,
      maxPriceNum,
      pageNum,
    );

    res.json({
      products: result.hits,
      total: result.total,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
    });
  } catch (error) {
    const pageNum = page ? Math.max(1, parseInt(page as string, 10)) : 1;
    const pageSize = 100;
    const where: any = {};
    if (category) {
      where.category = { slug: category as string };
    }
    if (q) {
      where.OR = [
        { name: { contains: q as string, mode: "insensitive" } },
        { description: { contains: q as string, mode: "insensitive" } },
      ];
    }
    if (minPrice || maxPrice) {
      where.priceCents = {};
      if (minPrice) where.priceCents.gte = parseInt(minPrice as string, 10);
      if (maxPrice) where.priceCents.lte = parseInt(maxPrice as string, 10);
    }

    const [total, fallbackProducts] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        include: { category: true },
        orderBy: { name: "asc" },
        skip: (pageNum - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    res.json({
      products: fallbackProducts.map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        description: p.description,
        priceCents: p.priceCents,
        stock: p.stock,
        imageUrl: p.imageUrl,
        categoryId: p.categoryId,
        categoryName: p.category.name,
        categorySlug: p.category.slug,
      })),
      total,
      page: pageNum,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    });
  }
});

productsRouter.get("/categories", async (_req: Request, res: Response): Promise<void> => {
  const categories = await prisma.category.findMany({
    include: {
      _count: {
        select: { products: true },
      },
    },
    orderBy: { name: "asc" },
  });

  res.json(categories);
});

productsRouter.get("/:slug", async (req: Request, res: Response): Promise<void> => {
  const { slug } = req.params;

  const product = await prisma.product.findUnique({
    where: { slug },
    include: { category: true },
  });

  if (!product) {
    res.status(404).json({ error: "Produto não encontrado." });
    return;
  }

  res.json({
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
});
