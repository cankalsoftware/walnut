import { mutation, query } from './_generated/server';
import { v } from 'convex/values';
import { requireAdmin, requireSignedIn } from './lib/auth';

/**
 * Generates a short-lived Convex upload URL so the Web Admin Portal
 * can upload product images directly as Convex Storage Blobs.
 */
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

/**
 * Lists all orchard shop products and resolves their Convex Blob image URLs.
 */
export const listProducts = query({
  args: {},
  handler: async (ctx) => {
    const products = await ctx.db.query('shopProducts').collect();
    return await Promise.all(
      products.map(async (product) => {
        const resolvedUrl = product.imageStorageId
          ? await ctx.storage.getUrl(product.imageStorageId)
          : product.imageUrl ?? null;
        return {
          ...product,
          imageUrl: resolvedUrl,
        };
      })
    );
  },
});

/**
 * Creates or updates a sensor/switch/kit in `shopProducts` with an optional Convex Blob `imageStorageId`.
 */
export const upsertProduct = mutation({
  args: {
    sku: v.string(),
    name: v.string(),
    category: v.union(v.literal('sensor'), v.literal('switch'), v.literal('kit')),
    priceUsd: v.number(),
    description: v.string(),
    inStock: v.boolean(),
    featured: v.optional(v.boolean()),
    imageStorageId: v.optional(v.id('_storage')),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const existing = await ctx.db
      .query('shopProducts')
      .withIndex('by_sku', (q) => q.eq('sku', args.sku))
      .first();

    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, {
        name: args.name,
        category: args.category,
        priceUsd: args.priceUsd,
        description: args.description,
        inStock: args.inStock,
        featured: args.featured ?? existing.featured,
        imageStorageId: args.imageStorageId ?? existing.imageStorageId,
        updatedAtMs: now,
      });
      return existing._id;
    }

    return await ctx.db.insert('shopProducts', {
      sku: args.sku,
      name: args.name,
      category: args.category,
      priceUsd: args.priceUsd,
      description: args.description,
      imageStorageId: args.imageStorageId,
      inStock: args.inStock,
      featured: args.featured ?? false,
      updatedAtMs: now,
    });
  },
});

/**
 * Attaches or replaces a Convex Blob image on an existing product.
 */
export const updateProductImage = mutation({
  args: {
    id: v.id('shopProducts'),
    imageStorageId: v.id('_storage'),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.patch(args.id, {
      imageStorageId: args.imageStorageId,
      updatedAtMs: Date.now(),
    });
  },
});

export const toggleStock = mutation({
  args: { id: v.id('shopProducts') },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const existing = await ctx.db.get(args.id);
    if (!existing) return;
    await ctx.db.patch(args.id, {
      inStock: !existing.inStock,
      updatedAtMs: Date.now(),
    });
  },
});

export const updatePrice = mutation({
  args: { id: v.id('shopProducts'), priceUsd: v.number() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.patch(args.id, {
      priceUsd: Math.max(1, args.priceUsd),
      updatedAtMs: Date.now(),
    });
  },
});

/**
 * Persists a hardware shop order in `shopOrders` with server-computed SKU totals.
 * Never trusts client-submitted prices.
 */
export const createOrder = mutation({
  args: {
    items: v.array(
      v.object({
        sku: v.string(),
        qty: v.number(),
      })
    ),
    customerName: v.string(),
    customerEmail: v.string(),
    shippingAddress: v.string(),
    paymentMode: v.union(
      v.literal('inquiry_invoice'),
      v.literal('stripe_checkout')
    ),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { identity } = await requireSignedIn(ctx);
    if (args.items.length === 0) {
      throw new Error('Cannot submit an empty basket.');
    }
    if (args.items.length > 50) {
      throw new Error('Maximum 50 line items allowed per hardware order.');
    }

    const customerName = args.customerName.trim();
    const customerEmail = args.customerEmail.trim();
    const shippingAddress = args.shippingAddress.trim();
    if (!customerName || !customerEmail.includes('@') || !shippingAddress) {
      throw new Error(
        'Customer name, valid receipt email, and shipping address are required.'
      );
    }
    if (
      customerName.length > 120 ||
      customerEmail.length > 160 ||
      shippingAddress.length > 400 ||
      (args.notes?.trim().length ?? 0) > 500
    ) {
      throw new Error('One or more order fields exceed allowed length limits.');
    }

    const resolvedItems: Array<{
      sku: string;
      name: string;
      qty: number;
      priceUsd: number;
    }> = [];
    let totalUsd = 0;

    for (const reqItem of args.items) {
      const qty = Math.floor(reqItem.qty);
      if (qty < 1 || qty > 100) {
        throw new Error(`Invalid quantity for SKU ${reqItem.sku}.`);
      }
      const product = await ctx.db
        .query('shopProducts')
        .withIndex('by_sku', (q) => q.eq('sku', reqItem.sku))
        .first();
      if (!product) {
        throw new Error(`Product SKU not found in shop catalog: ${reqItem.sku}`);
      }
      if (!product.inStock) {
        throw new Error(`Product is currently out of stock: ${product.name}`);
      }
      resolvedItems.push({
        sku: product.sku,
        name: product.name,
        qty,
        priceUsd: product.priceUsd,
      });
      totalUsd += product.priceUsd * qty;
    }

    const now = Date.now();
    const randSuffix = crypto
      .randomUUID()
      .replace(/-/g, '')
      .slice(0, 6)
      .toUpperCase();
    const orderRef = `WIQ-ORD-${now.toString().slice(-6)}-${randSuffix}`;

    const orderId = await ctx.db.insert('shopOrders', {
      userId: identity.subject,
      orderRef,
      customerName,
      customerEmail,
      paymentMode: args.paymentMode,
      notes: args.notes?.trim() || undefined,
      items: resolvedItems,
      totalUsd: Number(totalUsd.toFixed(2)),
      shippingAddress,
      status: 'pending',
      createdAtMs: now,
    });

    return {
      orderId,
      orderRef,
      totalUsd: Number(totalUsd.toFixed(2)),
      status: 'pending' as const,
      createdAtMs: now,
    };
  },
});

/**
 * Lists the signed-in user's own hardware shop orders (newest first).
 */
export const listMyOrders = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const orders = await ctx.db
      .query('shopOrders')
      .withIndex('by_user', (q) => q.eq('userId', identity.subject))
      .collect();
    return orders.sort((a, b) => b.createdAtMs - a.createdAtMs);
  },
});

/**
 * Admin-only listing of all submitted hardware shop orders.
 */
export const listAllOrders = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const orders = await ctx.db.query('shopOrders').collect();
    return orders.sort((a, b) => b.createdAtMs - a.createdAtMs);
  },
});

/**
 * Admin-only order fulfillment status transition (`pending` | `paid` | `shipped`).
 */
export const updateOrderStatus = mutation({
  args: {
    id: v.id('shopOrders'),
    status: v.union(
      v.literal('pending'),
      v.literal('paid'),
      v.literal('shipped')
    ),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const existing = await ctx.db.get(args.id);
    if (!existing) {
      throw new Error('Order not found.');
    }
    await ctx.db.patch(args.id, { status: args.status });
    return { id: args.id, status: args.status };
  },
});
