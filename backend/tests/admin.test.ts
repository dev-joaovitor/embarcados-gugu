import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { OrderStatus, PaymentMethod, UserStatus } from "@prisma/client";
import { createMockDb, installMocks, startTestServer, type MockDb } from "./helpers/testEnv.js";

describe("Admin Routes", () => {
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

  it("blocks non-admin users with 403", async () => {
    const res = await request("/api/admin/stats", {
      cookie: "sessionId=session-customer",
    });
    assert.equal(res.status, 403);
  });

  it("returns dashboard summary counts on GET /api/admin/stats", async () => {
    const res = await request("/api/admin/stats", {
      cookie: "sessionId=session-admin",
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.pendingUsers, 1);
    assert.equal(res.body.pendingOrders, 0);
    assert.equal(res.body.lowStockProducts, 1); // prod-dht22 has stock 3 <= 5
    assert.equal(res.body.totalProducts, 2);
  });

  it("returns 404 when updating status of a non-existent user and 200 for valid user", async () => {
    const missing = await request("/api/admin/users/unknown-id/status", {
      method: "PATCH",
      cookie: "sessionId=session-admin",
      body: { status: UserStatus.APPROVED },
    });
    assert.equal(missing.status, 404);

    const ok = await request("/api/admin/users/user-pending/status", {
      method: "PATCH",
      cookie: "sessionId=session-admin",
      body: { status: UserStatus.APPROVED },
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.status, UserStatus.APPROVED);
  });

  it("validates product price/stock and handles 404/409 on update/delete", async () => {
    const badPrice = await request("/api/admin/products", {
      method: "POST",
      cookie: "sessionId=session-admin",
      body: {
        name: "Resistor 10k",
        slug: "resistor-10k",
        description: "Pacote",
        priceCents: -100,
        stock: 10,
        categoryId: "cat-sensores",
      },
    });
    assert.equal(badPrice.status, 400);

    const notFoundUpdate = await request("/api/admin/products/non-existent", {
      method: "PUT",
      cookie: "sessionId=session-admin",
      body: {
        name: "X",
        slug: "x",
        description: "X",
        priceCents: 100,
        stock: 1,
        categoryId: "cat-mcu",
      },
    });
    assert.equal(notFoundUpdate.status, 404);

    // Create an order referencing prod-esp32 so deletion returns 409
    await request("/api/orders", {
      method: "POST",
      cookie: "sessionId=session-customer",
      body: {
        paymentMethod: PaymentMethod.PIX,
        items: [{ productId: "prod-esp32", quantity: 1 }],
      },
    });

    const conflictDelete = await request("/api/admin/products/prod-esp32", {
      method: "DELETE",
      cookie: "sessionId=session-admin",
    });
    assert.equal(conflictDelete.status, 409);
  });

  it("restores stock when admin cancels a PENDING order", async () => {
    const order = await request("/api/orders", {
      method: "POST",
      cookie: "sessionId=session-customer",
      body: {
        paymentMethod: PaymentMethod.PIX,
        items: [{ productId: "prod-esp32", quantity: 4 }],
      },
    });
    assert.equal(db.products.find((p) => p.id === "prod-esp32")?.stock, 6);

    const cancelled = await request(`/api/admin/orders/${order.body.id}/status`, {
      method: "PATCH",
      cookie: "sessionId=session-admin",
      body: { status: OrderStatus.CANCELLED, cancellationReason: "Pagamento não identificado" },
    });
    assert.equal(cancelled.status, 200);
    assert.equal(cancelled.body.status, OrderStatus.CANCELLED);
    assert.equal(db.products.find((p) => p.id === "prod-esp32")?.stock, 10);
  });

  it("filters admin products by lowStock=true and orders by status", async () => {
    const lowStockRes = await request("/api/admin/products?lowStock=true", {
      cookie: "sessionId=session-admin",
    });
    assert.equal(lowStockRes.status, 200);
    assert.equal(lowStockRes.body.length, 1);
    assert.equal(lowStockRes.body[0].id, "prod-dht22");

    await request("/api/orders", {
      method: "POST",
      cookie: "sessionId=session-customer",
      body: {
        paymentMethod: PaymentMethod.PIX,
        items: [{ productId: "prod-esp32", quantity: 1 }],
      },
    });

    const pendingOrders = await request("/api/admin/orders?status=PENDING", {
      cookie: "sessionId=session-admin",
    });
    assert.equal(pendingOrders.status, 200);
    assert.equal(pendingOrders.body.length, 1);

    const acceptedOrders = await request("/api/admin/orders?status=ACCEPTED", {
      cookie: "sessionId=session-admin",
    });
    assert.equal(acceptedOrders.status, 200);
    assert.equal(acceptedOrders.body.length, 0);

    const invalidStatus = await request("/api/admin/orders?status=INVALID", {
      cookie: "sessionId=session-admin",
    });
    assert.equal(invalidStatus.status, 400);
  });
});
