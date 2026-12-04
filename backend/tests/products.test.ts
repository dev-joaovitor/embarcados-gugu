import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createMockDb, installMocks, startTestServer, type MockDb } from "./helpers/testEnv.js";

describe("Products & Health Routes", () => {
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

  it("returns ok on /api/health", async () => {
    const res = await request("/api/health");
    assert.equal(res.status, 200);
    assert.equal(res.body.status, "ok");
    assert.ok(res.body.timestamp);
  });

  it("lists products and supports category/price filtering and safe invalid number handling", async () => {
    const all = await request("/api/products");
    assert.equal(all.status, 200);
    assert.equal(all.body.total, 2);

    const filtered = await request("/api/products?category=sensores&minPrice=abc&maxPrice=3000&sort=price_asc");
    assert.equal(filtered.status, 200);
    assert.equal(filtered.body.total, 1);
    assert.equal(filtered.body.products[0].slug, "sensor-dht22");

    // Ensure NaN was NOT sent to Elasticsearch range filter
    const filters = db.lastElasticSearchArgs.body.query.bool.filter;
    const rangeFilter = filters.find((f: any) => f.range);
    assert.deepEqual(rangeFilter, { range: { priceCents: { lte: 3000 } } });
  });

  it("falls back to Prisma and respects sorting when Elasticsearch fails", async () => {
    db.elasticFail = true;

    const asc = await request("/api/products?sort=price_asc");
    assert.equal(asc.status, 200);
    assert.equal(asc.body.products[0].slug, "sensor-dht22");
    assert.equal(asc.body.products[1].slug, "esp32-devkit-v1");

    const desc = await request("/api/products?sort=price_desc");
    assert.equal(desc.status, 200);
    assert.equal(desc.body.products[0].slug, "esp32-devkit-v1");
  });

  it("filters out-of-stock products when inStock=true in both Elasticsearch and Prisma fallback", async () => {
    db.products[1].stock = 0;

    const esOnly = await request("/api/products?inStock=true");
    assert.equal(esOnly.status, 200);
    assert.equal(esOnly.body.total, 1);
    assert.equal(esOnly.body.products[0].slug, "esp32-devkit-v1");

    db.elasticFail = true;
    const prismaOnly = await request("/api/products?inStock=true");
    assert.equal(prismaOnly.status, 200);
    assert.equal(prismaOnly.body.total, 1);
    assert.equal(prismaOnly.body.products[0].slug, "esp32-devkit-v1");
  });

  it("returns 404 for unknown product slug and 200 for existing slug", async () => {
    const missing = await request("/api/products/inexistente");
    assert.equal(missing.status, 404);

    const found = await request("/api/products/esp32-devkit-v1");
    assert.equal(found.status, 200);
    assert.equal(found.body.name, "ESP32 DevKit V1");
  });
});
