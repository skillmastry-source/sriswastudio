import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import type { RequestHandler } from "express";

vi.mock("../middlewares/requireEditor", () => ({
  requireEditor: ((_req, _res, next) => next()) as RequestHandler,
}));

import express from "express";
import request from "supertest";
import productsRouter from "./products";
import { db, productsTable } from "@workspace/db";
import { inArray } from "drizzle-orm";

const app = express();
app.use(express.json());
app.use("/api", productsRouter);

describe("Product SKU", () => {
  const createdIds: number[] = [];
  let productId: number;
  let sku: string;
  let suffix: string;

  beforeEach(async () => {
    suffix = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    sku = `SRI-${suffix}`;
    const [product] = await db.insert(productsTable).values({
      name: `Searchable necklace ${suffix}`,
      slug: `sku-test-${suffix}`,
      sku,
      price: "499",
      isActive: true,
    }).returning();
    productId = product.id;
    createdIds.push(productId);
  });

  afterEach(async () => {
    if (createdIds.length) {
      await db.delete(productsTable).where(inArray(productsTable.id, createdIds));
      createdIds.length = 0;
    }
  });

  it("finds public products by a case-insensitive SKU or product name", async () => {
    const bySku = await request(app).get("/api/products").query({ search: sku.toLowerCase() });
    expect(bySku.status).toBe(200);
    expect(bySku.body.total).toBe(1);
    expect(bySku.body.products[0]).toMatchObject({ id: productId, sku });
    const byName = await request(app).get("/api/products").query({ search: `necklace ${suffix}` });
    expect(byName.body.products.map((p: { id: number }) => p.id)).toContain(productId);
  });

  it("keeps drafts hidden from public SKU search but searchable for staff", async () => {
    const [draft] = await db.insert(productsTable).values({
      name: "Draft necklace", slug: `draft-sku-${suffix}`, sku: `DRAFT-${suffix}`,
      price: "499", isActive: false,
    }).returning();
    createdIds.push(draft.id);
    const publicResult = await request(app).get("/api/products").query({ search: draft.sku });
    expect(publicResult.body.total).toBe(0);
    const adminResult = await request(app).get("/api/admin/products").query({ search: draft.sku });
    expect(adminResult.status).toBe(200);
    expect(adminResult.body.products[0].id).toBe(draft.id);
  });

  it("saves a trimmed SKU when creating a product", async () => {
    const res = await request(app).post("/api/products").send({
      name: "Created necklace", slug: `created-sku-${suffix}`, price: 499,
      description: "A necklace with a searchable product code.", sku: `  NEW-${suffix}  `,
    });
    if (res.status === 201) createdIds.push(res.body.id);
    expect(res.status).toBe(201);
    expect(res.body.sku).toBe(`NEW-${suffix}`);
  });

  it("preserves an omitted SKU, updates it, and lets staff clear it", async () => {
    const unchanged = await request(app).patch(`/api/products/${productId}`).send({ price: 599 });
    expect(unchanged.body.sku).toBe(sku);
    const updated = await request(app).patch(`/api/products/${productId}`).send({ sku: `  UPDATED-${suffix}  ` });
    expect(updated.status).toBe(200);
    expect(updated.body.sku).toBe(`UPDATED-${suffix}`);
    const cleared = await request(app).patch(`/api/products/${productId}`).send({ sku: "" });
    expect(cleared.status).toBe(200);
    expect(cleared.body.sku).toBeNull();
  });

  it("rejects duplicate SKUs regardless of letter case", async () => {
    const res = await request(app).post("/api/products").send({
      name: "Duplicate necklace", slug: `duplicate-sku-${suffix}`, price: 499,
      sku: sku.toLowerCase(),
    });
    if (res.status === 201) createdIds.push(res.body.id);
    expect(res.status).toBe(409);
    expect(res.body.error).toContain("SKU");
  });
});
