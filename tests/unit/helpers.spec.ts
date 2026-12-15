import { test, expect } from '@playwright/test';
import { parseApiResponse } from '../../src/api/response-parser';
import { parsePrice } from '../../src/utils/price';

test.describe('Unit Helpers @unit', () => {
  test('TC-021: parseApiResponse handles text/html dual-status and invalid JSON', () => {
    const methodNotAllowed = parseApiResponse(
      200,
      '{"responseCode": 405, "message": "This request method is not supported."}',
      { 'content-type': 'text/html; charset=utf-8' },
    );
    expect(methodNotAllowed.httpStatus).toBe(200);
    expect(methodNotAllowed.responseCode).toBe(405);
    expect(methodNotAllowed.headers['content-type']).toContain('text/html');
    expect(methodNotAllowed.body.message).toBe('This request method is not supported.');

    const ok = parseApiResponse(200, '{"responseCode": 200, "products": []}');
    expect(ok.httpStatus).toBe(200);
    expect(ok.responseCode).toBe(200);

    expect(() => parseApiResponse(502, '<html><body>Bad Gateway</body></html>')).toThrow(
      /Expected JSON body \(HTTP 502\)/,
    );
    expect(() => parseApiResponse(200, '   ')).toThrow(/Empty response body \(HTTP 200\)/);
  });

  test('TC-022: parsePrice normalizes currency strings and handles invalid inputs', () => {
    const cases: Array<{ input: string; expected: number | null }> = [
      { input: 'Rs. 500', expected: 500 },
      { input: 'Rs. 0', expected: 0 },
      { input: 'Rs. 1,500', expected: 1500 },
      { input: '', expected: null },
      { input: 'Free', expected: null },
      { input: '-500', expected: null },
      { input: 'Buy 2 Free', expected: null },
    ];

    for (const { input, expected } of cases) {
      expect(parsePrice(input)).toBe(expected);
    }
  });
});
