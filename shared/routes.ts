import { z } from 'zod';
import { insertCartItemSchema, insertOrderSchema } from './schema';

// Error schemas
export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
  unauthorized: z.object({
    message: z.string(),
  }),
};

// API Contract
export const api = {
  stores: {
    list: {
      method: 'GET' as const,
      path: '/api/stores',
      input: z.object({
        city: z.string().optional(),
        search: z.string().optional(),
      }).optional(),
      responses: {
        200: z.array(z.any()), // Frontend will infer from usage or we can type explicitly if needed, sticking to z.any() for complex relations for now or custom type
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/stores/:id',
      responses: {
        200: z.any(), // Store with inventory
        404: errorSchemas.notFound,
      },
    },
  },
  products: {
    search: {
      method: 'GET' as const,
      path: '/api/products/search',
      input: z.object({
        query: z.string().optional(),
        city: z.string().optional(),
        latitude: z.coerce.number().optional(),
        longitude: z.coerce.number().optional(),
      }),
      responses: {
        200: z.array(z.any()), // Returns inventory items with store and product details
      },
    },
  },
  cart: {
    list: {
      method: 'GET' as const,
      path: '/api/cart',
      responses: {
        200: z.array(z.any()),
      },
    },
    add: {
      method: 'POST' as const,
      path: '/api/cart',
      input: insertCartItemSchema.pick({ productId: true, quantity: true, storeId: true }),
      responses: {
        200: z.any(),
        401: errorSchemas.unauthorized,
      },
    },
    remove: {
      method: 'DELETE' as const,
      path: '/api/cart/:id',
      responses: {
        200: z.void(),
      },
    },
    clear: {
      method: 'DELETE' as const,
      path: '/api/cart',
      responses: {
        200: z.void(),
      },
    },
  },
  orders: {
    create: {
      method: 'POST' as const,
      path: '/api/orders',
      input: z.object({
        storeId: z.number(),
      }), // Simplest: create order from current cart for a specific store
      responses: {
        201: z.any(), // The order
        400: errorSchemas.validation,
      },
    },
    list: {
      method: 'GET' as const,
      path: '/api/orders',
      responses: {
        200: z.array(z.any()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/orders/:id',
      responses: {
        200: z.any(),
        404: errorSchemas.notFound,
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
