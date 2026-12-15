import { test, expect } from '../fixtures/api.fixture';
import {
  baseMessageSchema,
  brandsListResponseSchema,
  productsListResponseSchema,
} from '../../src/schemas/api.schemas';
import { parsePrice } from '../../src/utils/price';

test.describe('Catalog & Search APIs @api', () => {
  test('TC-001: GET /api/productsList returns valid products schema @smoke', async ({
    apiClient,
  }) => {
    const res = await apiClient.getProductsList();
    expect(res.httpStatus).toBe(200);
    expect(res.responseCode).toBe(200);
    expect(res.headers['content-type']).toBeDefined();

    const parsed = productsListResponseSchema.parse(res.body);
    expect(parsed.products.length).toBeGreaterThan(0);
    for (const product of parsed.products) {
      expect(parsePrice(product.price)).not.toBeNull();
    }
  });

  test('TC-002: GET /api/brandsList returns valid brands schema @smoke', async ({ apiClient }) => {
    const res = await apiClient.getBrandsList();
    expect(res.httpStatus).toBe(200);
    expect(res.responseCode).toBe(200);

    const parsed = brandsListResponseSchema.parse(res.body);
    expect(parsed.brands.length).toBeGreaterThan(0);
  });

  test('TC-003: POST /api/searchProduct returns matching products for valid keywords @smoke', async ({
    apiClient,
  }) => {
    const normalize = (value: string): string => value.toLowerCase().replace(/[^a-z0-9]/g, '');

    for (const keyword of ['top', 'tshirt', 'jean']) {
      const res = await apiClient.searchProduct(keyword);
      expect(res.httpStatus).toBe(200);
      expect(res.responseCode).toBe(200);

      const parsed = productsListResponseSchema.parse(res.body);
      expect(parsed.products.length).toBeGreaterThan(0);

      const normKeyword = normalize(keyword);
      const hasMatch = parsed.products.some(
        (product) =>
          normalize(product.name).includes(normKeyword) ||
          normalize(product.category.category).includes(normKeyword),
      );
      expect(hasMatch).toBe(true);
    }
  });

  test('TC-004: POST /api/productsList returns embedded 405 Method Not Supported @regression', async ({
    apiClient,
  }) => {
    const res = await apiClient.postProductsList();
    expect(res.httpStatus).toBe(200);
    expect(res.responseCode).toBe(405);

    const parsed = baseMessageSchema.parse(res.body);
    expect(parsed.message).toBe('This request method is not supported.');
  });

  test('TC-005: PUT /api/brandsList returns embedded 405 Method Not Supported @regression', async ({
    apiClient,
  }) => {
    const res = await apiClient.putBrandsList();
    expect(res.httpStatus).toBe(200);
    expect(res.responseCode).toBe(405);

    const parsed = baseMessageSchema.parse(res.body);
    expect(parsed.message).toBe('This request method is not supported.');
  });

  test('TC-006: POST /api/searchProduct without search_product returns 400 @regression', async ({
    apiClient,
  }) => {
    const res = await apiClient.searchProduct();
    expect(res.httpStatus).toBe(200);
    expect(res.responseCode).toBe(400);

    const parsed = baseMessageSchema.parse(res.body);
    expect(parsed.message).toBe(
      'Bad request, search_product parameter is missing in POST request.',
    );
  });

  test('TC-007: POST /api/searchProduct handles boundary and special character inputs @regression', async ({
    apiClient,
  }) => {
    for (const broadQuery of ['', '   ', 'a']) {
      const res = await apiClient.searchProduct(broadQuery);
      expect(res.httpStatus).toBe(200);
      expect(res.responseCode).toBe(200);
      productsListResponseSchema.parse(res.body);
    }

    const noMatchVectors = [
      'nonexistent_xyz_999',
      "%'",
      '<script>alert(1)</script>',
      'a'.repeat(256),
    ];
    for (const query of noMatchVectors) {
      const res = await apiClient.searchProduct(query);
      expect(res.httpStatus).toBe(200);
      expect(res.responseCode).toBe(200);

      const parsed = productsListResponseSchema.parse(res.body);
      expect(parsed.products).toEqual([]);
    }
  });

  test('TC-008: POST /api/searchProduct is case-insensitive @regression', async ({ apiClient }) => {
    const lowerRes = await apiClient.searchProduct('top');
    const upperRes = await apiClient.searchProduct('TOP');
    const titleRes = await apiClient.searchProduct('Top');

    for (const res of [lowerRes, upperRes, titleRes]) {
      expect(res.httpStatus).toBe(200);
      expect(res.responseCode).toBe(200);
    }

    const lowerIds = productsListResponseSchema.parse(lowerRes.body).products.map((p) => p.id);
    const upperIds = productsListResponseSchema.parse(upperRes.body).products.map((p) => p.id);
    const titleIds = productsListResponseSchema.parse(titleRes.body).products.map((p) => p.id);
    expect(upperIds).toEqual(lowerIds);
    expect(titleIds).toEqual(lowerIds);
  });
});
