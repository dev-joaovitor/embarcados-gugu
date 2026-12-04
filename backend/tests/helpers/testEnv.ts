import http from "node:http";
import bcrypt from "bcrypt";
import { OrderStatus, PaymentMethod, Role, UserStatus } from "@prisma/client";
import { createApp } from "../../src/createApp.js";
import { prisma } from "../../src/config/db.js";
import { elasticClient } from "../../src/config/elastic.js";

export interface MockUser {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  phone: string | null;
  role: Role;
  status: UserStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface MockSession {
  id: string;
  userId: string;
  expiresAt: Date;
  createdAt: Date;
}

export interface MockCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  iconSvg: string | null;
  createdAt: Date;
}

export interface MockProduct {
  id: string;
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  stock: number;
  imageUrl: string;
  categoryId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface MockOrderItem {
  id: string;
  orderId: string;
  productId: string;
  quantity: number;
  priceCents: number;
}

export interface MockOrder {
  id: string;
  userId: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  cancellationReason: string | null;
  totalCents: number;
  createdAt: Date;
  updatedAt: Date;
  items: MockOrderItem[];
}

export interface MockDb {
  users: MockUser[];
  sessions: MockSession[];
  categories: MockCategory[];
  products: MockProduct[];
  orders: MockOrder[];
  elasticFail: boolean;
  lastElasticSearchArgs: any;
}

let idCounter = 1;
function nextId(prefix: string): string {
  return `${prefix}-${idCounter++}`;
}

export function createMockDb(): MockDb {
  const now = new Date();
  const passwordHash = bcrypt.hashSync("secret123", 4);

  return {
    users: [
      {
        id: "user-admin",
        email: "admin@gugu.dev",
        passwordHash,
        name: "Admin Gugu",
        phone: "49999990000",
        role: Role.ADMIN,
        status: UserStatus.APPROVED,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "user-customer",
        email: "cliente@gugu.dev",
        passwordHash,
        name: "Cliente Teste",
        phone: "49999991111",
        role: Role.CUSTOMER,
        status: UserStatus.APPROVED,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "user-pending",
        email: "pendente@gugu.dev",
        passwordHash,
        name: "Cliente Pendente",
        phone: null,
        role: Role.CUSTOMER,
        status: UserStatus.PENDING,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "user-rejected",
        email: "recusado@gugu.dev",
        passwordHash,
        name: "Cliente Recusado",
        phone: null,
        role: Role.CUSTOMER,
        status: UserStatus.REJECTED,
        createdAt: now,
        updatedAt: now,
      },
    ],
    sessions: [
      {
        id: "session-admin",
        userId: "user-admin",
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        createdAt: now,
      },
      {
        id: "session-customer",
        userId: "user-customer",
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        createdAt: now,
      },
    ],
    categories: [
      {
        id: "cat-mcu",
        name: "Microcontroladores",
        slug: "microcontroladores",
        description: "Placas e MCUs",
        iconSvg: null,
        createdAt: now,
      },
      {
        id: "cat-sensores",
        name: "Sensores",
        slug: "sensores",
        description: "Sensores diversos",
        iconSvg: null,
        createdAt: now,
      },
    ],
    products: [
      {
        id: "prod-esp32",
        name: "ESP32 DevKit V1",
        slug: "esp32-devkit-v1",
        description: "Placa Wi-Fi e Bluetooth Dual Core",
        priceCents: 4500,
        stock: 10,
        imageUrl: "/images/esp32.svg",
        categoryId: "cat-mcu",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "prod-dht22",
        name: "Sensor DHT22",
        slug: "sensor-dht22",
        description: "Sensor de temperatura e umidade",
        priceCents: 2500,
        stock: 3,
        imageUrl: "/images/dht22.svg",
        categoryId: "cat-sensores",
        createdAt: now,
        updatedAt: now,
      },
    ],
    orders: [],
    elasticFail: false,
    lastElasticSearchArgs: null,
  };
}

export function installMocks(db: MockDb) {
  const buildTxClient = () => ({
    user: {
      findUnique: async ({ where }: any) => {
        if (where.id) return db.users.find((u) => u.id === where.id) ?? null;
        if (where.email) return db.users.find((u) => u.email === where.email) ?? null;
        return null;
      },
      findMany: async () => [...db.users],
      count: async ({ where }: any = {}) => {
        if (!where) return db.users.length;
        return db.users.filter((u) => (!where.status || u.status === where.status)).length;
      },
      create: async ({ data }: any) => {
        const user: MockUser = {
          id: nextId("user"),
          email: data.email,
          passwordHash: data.passwordHash,
          name: data.name,
          phone: data.phone ?? null,
          role: data.role ?? Role.CUSTOMER,
          status: data.status ?? UserStatus.PENDING,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        db.users.push(user);
        return user;
      },
      update: async ({ where, data }: any) => {
        const user = db.users.find((u) => u.id === where.id);
        if (!user) {
          const err: any = new Error("Record to update not found.");
          err.code = "P2025";
          throw err;
        }
        Object.assign(user, data, { updatedAt: new Date() });
        return user;
      },
    },
    session: {
      findUnique: async ({ where, include }: any) => {
        const session = db.sessions.find((s) => s.id === where.id);
        if (!session) return null;
        if (include?.user) {
          const user = db.users.find((u) => u.id === session.userId);
          return { ...session, user };
        }
        return session;
      },
      create: async ({ data }: any) => {
        const session: MockSession = {
          id: nextId("session"),
          userId: data.userId,
          expiresAt: data.expiresAt,
          createdAt: new Date(),
        };
        db.sessions.push(session);
        return session;
      },
      delete: async ({ where }: any) => {
        const idx = db.sessions.findIndex((s) => s.id === where.id);
        if (idx >= 0) db.sessions.splice(idx, 1);
      },
      deleteMany: async ({ where }: any) => {
        db.sessions = db.sessions.filter((s) => {
          if (where.userId && s.userId !== where.userId) return true;
          if (typeof where.id === "string") return s.id !== where.id;
          if (where.id?.not !== undefined) return s.id === where.id.not;
          return false;
        });
      },
    },
    category: {
      findMany: async () =>
        db.categories.map((c) => ({
          ...c,
          _count: {
            products: db.products.filter((p) => p.categoryId === c.id).length,
          },
        })),
      create: async ({ data }: any) => {
        const cat: MockCategory = {
          id: nextId("cat"),
          name: data.name,
          slug: data.slug,
          description: data.description ?? null,
          iconSvg: data.iconSvg ?? null,
          createdAt: new Date(),
        };
        db.categories.push(cat);
        return cat;
      },
    },
    product: {
      findUnique: async ({ where, include }: any) => {
        const prod = db.products.find((p) =>
          where.id ? p.id === where.id : p.slug === where.slug
        );
        if (!prod) return null;
        if (include?.category) {
          const category = db.categories.find((c) => c.id === prod.categoryId);
          return { ...prod, category };
        }
        return prod;
      },
      count: async ({ where }: any = {}) => filterProducts(db, where).length,
      findMany: async ({ where, orderBy, skip = 0, take = 100, include }: any = {}) => {
        let list = filterProducts(db, where);
        if (orderBy?.priceCents) {
          list = list.sort((a, b) =>
            orderBy.priceCents === "asc" ? a.priceCents - b.priceCents : b.priceCents - a.priceCents
          );
        } else {
          list = list.sort((a, b) => a.name.localeCompare(b.name));
        }
        return list.slice(skip, skip + take).map((p) => ({
          ...p,
          ...(include?.category
            ? { category: db.categories.find((c) => c.id === p.categoryId) }
            : {}),
        }));
      },
      create: async ({ data, include }: any) => {
        const prod: MockProduct = {
          id: nextId("prod"),
          name: data.name,
          slug: data.slug,
          description: data.description,
          priceCents: data.priceCents,
          stock: data.stock,
          imageUrl: data.imageUrl,
          categoryId: data.categoryId,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        db.products.push(prod);
        return {
          ...prod,
          ...(include?.category
            ? { category: db.categories.find((c) => c.id === prod.categoryId) }
            : {}),
        };
      },
      update: async ({ where, data, include }: any) => {
        const prod = db.products.find((p) => p.id === where.id);
        if (!prod) {
          const err: any = new Error("Record to update not found.");
          err.code = "P2025";
          throw err;
        }
        if (data.stock && typeof data.stock === "object") {
          if (typeof data.stock.decrement === "number") prod.stock -= data.stock.decrement;
          if (typeof data.stock.increment === "number") prod.stock += data.stock.increment;
        } else if (data.stock !== undefined) {
          prod.stock = data.stock;
        }
        for (const [k, v] of Object.entries(data)) {
          if (k !== "stock") (prod as any)[k] = v;
        }
        prod.updatedAt = new Date();
        return {
          ...prod,
          ...(include?.category
            ? { category: db.categories.find((c) => c.id === prod.categoryId) }
            : {}),
        };
      },
      delete: async ({ where }: any) => {
        const idx = db.products.findIndex((p) => p.id === where.id);
        if (idx === -1) {
          const err: any = new Error("Record to delete not found.");
          err.code = "P2025";
          throw err;
        }
        const referenced = db.orders.some((o) =>
          o.items.some((item) => item.productId === where.id)
        );
        if (referenced) {
          const err: any = new Error("Foreign key constraint failed.");
          err.code = "P2003";
          throw err;
        }
        db.products.splice(idx, 1);
      },
    },
    order: {
      findMany: async ({ where, include }: any = {}) => {
        let list = [...db.orders];
        if (where?.userId) list = list.filter((o) => o.userId === where.userId);
        if (where?.status) list = list.filter((o) => o.status === where.status);
        return list.map((o) => enrichOrder(db, o, include));
      },
      findUnique: async ({ where, include }: any) => {
        const order = db.orders.find((o) => o.id === where.id);
        if (!order) return null;
        return enrichOrder(db, order, include);
      },
      count: async ({ where }: any = {}) => {
        if (!where) return db.orders.length;
        return db.orders.filter((o) => (!where.status || o.status === where.status)).length;
      },
      create: async ({ data, include }: any) => {
        const orderId = nextId("order");
        const order: MockOrder = {
          id: orderId,
          userId: data.userId,
          status: data.status ?? OrderStatus.PENDING,
          paymentMethod: data.paymentMethod,
          cancellationReason: null,
          totalCents: data.totalCents,
          createdAt: new Date(),
          updatedAt: new Date(),
          items: (data.items?.create ?? []).map((it: any) => ({
            id: nextId("item"),
            orderId,
            productId: it.productId,
            quantity: it.quantity,
            priceCents: it.priceCents,
          })),
        };
        db.orders.push(order);
        return enrichOrder(db, order, include);
      },
      update: async ({ where, data, include }: any) => {
        const order = db.orders.find((o) => o.id === where.id);
        if (!order) {
          const err: any = new Error("Record not found.");
          err.code = "P2025";
          throw err;
        }
        Object.assign(order, data, { updatedAt: new Date() });
        return enrichOrder(db, order, include);
      },
    },
  });

  const client = buildTxClient();
  (prisma as any).user = client.user;
  (prisma as any).session = client.session;
  (prisma as any).category = client.category;
  (prisma as any).product = client.product;
  (prisma as any).order = client.order;
  (prisma as any).$transaction = async (fn: (tx: any) => Promise<any>) => fn(client);

  (elasticClient as any).search = async (args: any) => {
    db.lastElasticSearchArgs = args;
    if (db.elasticFail) {
      throw new Error("Elasticsearch unavailable");
    }
    const must = args.body?.query?.bool?.must ?? [];
    const filter = args.body?.query?.bool?.filter ?? [];

    let items = db.products.map((p) => {
      const cat = db.categories.find((c) => c.id === p.categoryId);
      return {
        ...p,
        categoryName: cat?.name ?? "",
        categorySlug: cat?.slug ?? "",
      };
    });

    for (const m of must) {
      if (m.multi_match?.query) {
        const q = m.multi_match.query.toLowerCase();
        items = items.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q) ||
            p.categoryName.toLowerCase().includes(q)
        );
      }
    }

    for (const f of filter) {
      if (f.term?.categorySlug) {
        items = items.filter((p) => p.categorySlug === f.term.categorySlug);
      }
      if (f.range?.priceCents) {
        const { gte, lte } = f.range.priceCents;
        if (gte !== undefined) items = items.filter((p) => p.priceCents >= gte);
        if (lte !== undefined) items = items.filter((p) => p.priceCents <= lte);
      }
      if (f.range?.stock?.gt !== undefined) {
        items = items.filter((p) => p.stock > f.range.stock.gt);
      }
    }

    return {
      hits: {
        total: { value: items.length },
        hits: items.map((doc) => ({ _source: doc })),
      },
    };
  };

  (elasticClient as any).index = async () => ({ result: "created" });
  (elasticClient as any).delete = async () => ({ result: "deleted" });
}

function filterProducts(db: MockDb, where: any = {}): MockProduct[] {
  let list = [...db.products];
  if (where?.category?.slug) {
    const cat = db.categories.find((c) => c.slug === where.category.slug);
    list = cat ? list.filter((p) => p.categoryId === cat.id) : [];
  }
  if (where?.OR) {
    const term = where.OR[0]?.name?.contains?.toLowerCase();
    if (term) {
      list = list.filter(
        (p) => p.name.toLowerCase().includes(term) || p.description.toLowerCase().includes(term)
      );
    }
  }
  if (where?.priceCents) {
    if (where.priceCents.gte !== undefined) list = list.filter((p) => p.priceCents >= where.priceCents.gte);
    if (where.priceCents.lte !== undefined) list = list.filter((p) => p.priceCents <= where.priceCents.lte);
  }
  if (where?.stock?.lte !== undefined) {
    list = list.filter((p) => p.stock <= where.stock.lte);
  }
  if (where?.stock?.gt !== undefined) {
    list = list.filter((p) => p.stock > where.stock.gt);
  }
  return list;
}

function enrichOrder(db: MockDb, order: MockOrder, include: any = {}) {
  const result: any = { ...order };
  if (include?.user) {
    result.user = db.users.find((u) => u.id === order.userId);
  }
  if (include?.items) {
    result.items = order.items.map((item) => ({
      ...item,
      ...(include.items?.include?.product
        ? { product: db.products.find((p) => p.id === item.productId) }
        : {}),
    }));
  }
  return result;
}

export async function startTestServer() {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  async function request(
    path: string,
    options: { method?: string; body?: any; cookie?: string } = {}
  ) {
    const headers: Record<string, string> = {};
    if (options.body !== undefined) {
      headers["Content-Type"] = "application/json";
    }
    if (options.cookie) {
      headers["Cookie"] = options.cookie;
    }

    const res = await fetch(`${baseUrl}${path}`, {
      method: options.method || "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });

    const data = await res.json().catch(() => null);
    const setCookie = res.headers.get("set-cookie");
    return { status: res.status, body: data, setCookie };
  }

  return { server, baseUrl, request };
}
