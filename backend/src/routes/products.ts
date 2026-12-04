import { Request, Response } from "express";
import { asyncRouter } from "../utils/asyncRouter.js";
import { prisma } from "../config/db.js";
import { PAGE_SIZE, ProductSort, searchProducts } from "../services/search.js";

export const productsRouter = asyncRouter();

function parseOptionalNonNegInt(value: unknown): number | undefined {
  if (typeof value !== "string" || value.trim() === "") return undefined;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 0) return undefined;
  return parsed;
}

function parseSort(value: unknown): ProductSort {
  if (value === "price_asc" || value === "price_desc" || value === "name_asc") {
    return value;
  }
  return "relevance";
}

function buildPrismaOrderBy(sort: ProductSort) {
  switch (sort) {
    case "price_asc":
      return { priceCents: "asc" as const };
    case "price_desc":
      return { priceCents: "desc" as const };
    default:
      return { name: "asc" as const };
  }
}

productsRouter.get("/", async (req: Request, res: Response): Promise<void> => {
  const { q, category, minPrice, maxPrice, page, sort, inStock } = req.query;
  const minPriceNum = parseOptionalNonNegInt(minPrice);
  const maxPriceNum = parseOptionalNonNegInt(maxPrice);
  const pageNum = parseOptionalNonNegInt(page) ?? 1;
  const safePage = Math.max(1, pageNum);
  const sortMode = parseSort(sort);
  const inStockOnly = inStock === "true";

  try {
    const result = await searchProducts(
      typeof q === "string" ? q : undefined,
      typeof category === "string" ? category : undefined,
      minPriceNum,
      maxPriceNum,
      safePage,
      sortMode,
      inStockOnly,
    );

    res.json({
      products: result.hits,
      total: result.total,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
    });
  } catch (error) {
    const where: any = {};
    if (typeof category === "string" && category.trim() !== "") {
      where.category = { slug: category };
    }
    if (typeof q === "string" && q.trim() !== "") {
      where.OR = [
        { name: { contains: q.trim(), mode: "insensitive" } },
        { description: { contains: q.trim(), mode: "insensitive" } },
      ];
    }
    if (minPriceNum !== undefined || maxPriceNum !== undefined) {
      where.priceCents = {};
      if (minPriceNum !== undefined) where.priceCents.gte = minPriceNum;
      if (maxPriceNum !== undefined) where.priceCents.lte = maxPriceNum;
    }
    if (inStockOnly) {
      where.stock = { gt: 0 };
    }

    const [total, fallbackProducts] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        include: { category: true },
        orderBy: buildPrismaOrderBy(sortMode),
        skip: (safePage - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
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
      page: safePage,
      pageSize: PAGE_SIZE,
      totalPages: Math.ceil(total / PAGE_SIZE),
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
