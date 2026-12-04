import { elasticClient, PRODUCTS_INDEX } from "../config/elastic.js";

export interface IndexedProduct {
  id: string;
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  stock: number;
  imageUrl: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
}

export async function initProductsIndex(): Promise<void> {
  const exists = await elasticClient.indices.exists({ index: PRODUCTS_INDEX });
  if (exists) {
    return;
  }

  await elasticClient.indices.create({
    index: PRODUCTS_INDEX,
    body: {
      settings: {
        analysis: {
          filter: {
            portuguese_stemmer: {
              type: "stemmer",
              language: "brazilian",
            },
          },
          analyzer: {
            portuguese_analyzer: {
              type: "custom",
              tokenizer: "standard",
              filter: ["lowercase", "asciifolding", "portuguese_stemmer"],
            },
          },
        },
      },
      mappings: {
        properties: {
          id: { type: "keyword" },
          name: {
            type: "text",
            analyzer: "portuguese_analyzer",
            fields: {
              keyword: { type: "keyword" },
            },
          },
          slug: { type: "keyword" },
          description: {
            type: "text",
            analyzer: "portuguese_analyzer",
          },
          priceCents: { type: "integer" },
          stock: { type: "integer" },
          imageUrl: { type: "keyword" },
          categoryId: { type: "keyword" },
          categoryName: {
            type: "text",
            analyzer: "portuguese_analyzer",
            fields: {
              keyword: { type: "keyword" },
            },
          },
          categorySlug: { type: "keyword" },
        },
      },
    },
  });
}

export async function indexProduct(product: IndexedProduct): Promise<void> {
  await elasticClient.index({
    index: PRODUCTS_INDEX,
    id: product.id,
    document: product,
    refresh: "wait_for",
  });
}

export async function bulkIndexProducts(products: IndexedProduct[]): Promise<void> {
  if (products.length === 0) return;
  const operations = products.flatMap((doc) => [
    { index: { _index: PRODUCTS_INDEX, _id: doc.id } },
    doc,
  ]);
  await elasticClient.bulk({
    refresh: true,
    operations,
  });
}

export async function deleteProductFromIndex(id: string): Promise<void> {
  await elasticClient.delete({
    index: PRODUCTS_INDEX,
    id,
    refresh: "wait_for",
  });
}

export const PAGE_SIZE = 100;

export type ProductSort = "relevance" | "price_asc" | "price_desc" | "name_asc";

function buildElasticSort(sort: ProductSort): any[] {
  switch (sort) {
    case "price_asc":
      return [{ priceCents: { order: "asc" as const } }, { "name.keyword": { order: "asc" as const } }];
    case "price_desc":
      return [{ priceCents: { order: "desc" as const } }, { "name.keyword": { order: "asc" as const } }];
    case "name_asc":
      return [{ "name.keyword": { order: "asc" as const } }];
    default:
      return [{ _score: { order: "desc" as const } }, { priceCents: { order: "asc" as const } }];
  }
}

export async function searchProducts(
  query?: string,
  categorySlug?: string,
  minPrice?: number,
  maxPrice?: number,
  page: number = 1,
  sort: ProductSort = "relevance",
  inStock: boolean = false,
): Promise<{ hits: (IndexedProduct | undefined)[]; total: number; page: number; pageSize: number; totalPages: number }> {
  const must: any[] = [];
  const filter: any[] = [];

  if (query && query.trim() !== "") {
    must.push({
      multi_match: {
        query: query.trim(),
        fields: ["name^3", "categoryName^2", "description"],
        fuzziness: "AUTO",
      },
    });
  } else {
    must.push({ match_all: {} });
  }

  if (categorySlug) {
    filter.push({ term: { categorySlug } });
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    const range: any = {};
    if (minPrice !== undefined) range.gte = minPrice;
    if (maxPrice !== undefined) range.lte = maxPrice;
    filter.push({ range: { priceCents: range } });
  }

  if (inStock) {
    filter.push({ range: { stock: { gt: 0 } } });
  }

  const from = (page - 1) * PAGE_SIZE;

  const response = await elasticClient.search({
    index: PRODUCTS_INDEX,
    body: {
      query: {
        bool: {
          must,
          filter,
        },
      },
      sort: buildElasticSort(sort),
      from,
      size: PAGE_SIZE,
    },
  });

  const total = typeof response.hits.total === "number"
    ? response.hits.total
    : (response.hits.total?.value ?? 0);

  return {
    hits: response.hits.hits.map((hit) => hit._source as IndexedProduct),
    total,
    page,
    pageSize: PAGE_SIZE,
    totalPages: Math.ceil(total / PAGE_SIZE),
  };
}
