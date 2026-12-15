import { z } from 'zod';

export const baseMessageSchema = z.object({
  responseCode: z.number(),
  message: z.string(),
});

export const productCategorySchema = z.object({
  usertype: z.object({
    usertype: z.string(),
  }),
  category: z.string(),
});

export const productSchema = z.object({
  id: z.number(),
  name: z.string().min(1),
  price: z.string().min(1),
  brand: z.string(),
  category: productCategorySchema,
});

export const productsListResponseSchema = z.object({
  responseCode: z.number(),
  products: z.array(productSchema),
});

export const brandSchema = z.object({
  id: z.number(),
  brand: z.string().min(1),
});

export const brandsListResponseSchema = z.object({
  responseCode: z.number(),
  brands: z.array(brandSchema),
});

export const userDetailSchema = z
  .object({
    id: z.number(),
    name: z.string(),
    email: z.string().email(),
  })
  .passthrough();

export const userDetailResponseSchema = z.object({
  responseCode: z.number(),
  user: userDetailSchema,
});

export type BaseMessageResponse = z.infer<typeof baseMessageSchema>;
export type ProductsListResponse = z.infer<typeof productsListResponseSchema>;
export type BrandsListResponse = z.infer<typeof brandsListResponseSchema>;
export type UserDetailResponse = z.infer<typeof userDetailResponseSchema>;
