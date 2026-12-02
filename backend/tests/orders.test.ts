import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { OrderStatus, PaymentMethod } from "@prisma/client";
import { prisma } from "../src/config/db.js";
import { createMockDb, installMocks, startTestServer, type MockDb } from "./helpers/testEnv.js";

describe("Orders Routes", () => {
  let db: MockDb;
  let server: Awaited<ReturnType<typeof startTestServer>>["server"];
  let request: Awaited<ReturnType<typeof startTestServer>>["request"];

  before(async () => {
    const started = await startTestServer();
    server = started.server;
    request = started.request;
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  beforeEach(() => {
    db = createMockDb();
    installMocks(db);
  });

  it("requires authentication to list or create orders", async () => {
    const res = await request("/api/orders");
    assert.equal(res.status, 401);
  });

  it("rejects non-integer quantities and consolidates duplicate productId lines", async () => {
    const nonInt = await request("/api/orders", {
      method: "POST",
      cookie: "sessionId=session-customer",
      body: {
        paymentMethod: PaymentMethod.PIX,
        items: [{ productId: "prod-esp32", quantity: 1.5 }],
      },
    });
    assert.equal(nonInt.status, 400);

    // Duplicate productId lines: 2 + 3 = 5 units of ESP32 (stock starts at 10)
    const created = await request("/api/orders", {
      method: "POST",
      cookie: "sessionId=session-customer",
      body: {
        paymentMethod: PaymentMethod.PIX,
        items: [
          { productId: "prod-esp32", quantity: 2 },
          { productId: "prod-esp32", quantity: 3 },
        ],
      },
    });
    assert.equal(created.status, 201);
    assert.equal(created.body.items.length, 1);
    assert.equal(created.body.items[0].quantity, 5);
    assert.equal(created.body.totalCents, 22500);

    const esp32 = db.products.find((p) => p.id === "prod-esp32");
    assert.equal(esp32?.stock, 5);
  });

  it("rejects order when stock is insufficient", async () => {
    const res = await request("/api/orders", {
      method: "POST",
      cookie: "sessionId=session-customer",
      body: {
        paymentMethod: PaymentMethod.CASH,
        items: [{ productId: "prod-dht22", quantity: 99 }],
      },
    });
    assert.equal(res.status, 400);
    assert.match(res.body.error, /Estoque insuficiente/i);
  });

  it("allows customer to cancel their own PENDING order and restores stock", async () => {
    const created = await request("/api/orders", {
      method: "POST",
      cookie: "sessionId=session-customer",
      body: {
        paymentMethod: PaymentMethod.CREDIT_CARD,
        items: [{ productId: "prod-dht22", quantity: 2 }],
      },
    });
    assert.equal(created.status, 201);
    assert.equal(db.products.find((p) => p.id === "prod-dht22")?.stock, 1);

    // Another user cannot cancel
    const forbidden = await request(`/api/orders/${created.body.id}/cancel`, {
      method: "PATCH",
      cookie: "sessionId=session-admin",
      body: {},
    });
    assert.equal(forbidden.status, 403);

    // Owner cancels
    const cancelled = await request(`/api/orders/${created.body.id}/cancel`, {
      method: "PATCH",
      cookie: "sessionId=session-customer",
      body: { reason: "Comprei o modelo errado" },
    });
    assert.equal(cancelled.status, 200);
    assert.equal(cancelled.body.status, OrderStatus.CANCELLED);
    assert.equal(cancelled.body.cancellationReason, "Comprei o modelo errado");
    assert.equal(db.products.find((p) => p.id === "prod-dht22")?.stock, 3);

    // Cannot cancel twice
    const secondTry = await request(`/api/orders/${created.body.id}/cancel`, {
      method: "PATCH",
      cookie: "sessionId=session-customer",
      body: {},
    });
    assert.equal(secondTry.status, 400);
  });
});

describe("Orders Routes - detail and error handling", () => {
  let db: MockDb;
  let server: Awaited<ReturnType<typeof startTestServer>>["server"];
  let request: Awaited<ReturnType<typeof startTestServer>>["request"];

  before(async () => {
    const started = await startTestServer();
    server = started.server;
    request = started.request;
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  beforeEach(() => {
    db = createMockDb();
    installMocks(db);
  });

  it("returns own order by id and hides other users' orders with 404", async () => {
    const created = await request("/api/orders", {
      method: "POST",
      cookie: "sessionId=session-customer",
      body: { paymentMethod: PaymentMethod.PIX, items: [{ productId: "prod-dht22", quantity: 1 }] },
    });
    assert.equal(created.status, 201);

    const own = await request(`/api/orders/${created.body.id}`, { cookie: "sessionId=session-customer" });
    assert.equal(own.status, 200);
    assert.equal(own.body.id, created.body.id);

    const foreign = await request(`/api/orders/${created.body.id}`, { cookie: "sessionId=session-admin" });
    assert.equal(foreign.status, 404);

    const missing = await request("/api/orders/nope", { cookie: "sessionId=session-customer" });
    assert.equal(missing.status, 404);
  });

  it("returns 500 (not 400) and does not hang when the database fails", async () => {
    const original = (prisma as any).$transaction;
    (prisma as any).$transaction = async () => {
      throw new Error("db down");
    };
    try {
      const res = await request("/api/orders", {
        method: "POST",
        cookie: "sessionId=session-customer",
        body: { paymentMethod: PaymentMethod.PIX, items: [{ productId: "prod-dht22", quantity: 1 }] },
      });
      assert.equal(res.status, 500);
    } finally {
      (prisma as any).$transaction = original;
    }
  });

  it("forwards async failures in routes to the error handler", async () => {
    (prisma as any).category.findMany = async () => {
      throw new Error("db down");
    };
    const res = await request("/api/products/categories");
    assert.equal(res.status, 500);
  });
});
