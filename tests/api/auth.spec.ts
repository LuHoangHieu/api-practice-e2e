import { test, expect } from '../fixtures/api.fixture';
import { baseMessageSchema } from '../../src/schemas/api.schemas';

test.describe('Auth (Verify Login) APIs @api', () => {
  test('TC-009: POST /api/verifyLogin succeeds with valid credentials @smoke', async ({
    apiClient,
    createTrackedUser,
  }) => {
    const user = await createTrackedUser();
    const res = await apiClient.verifyLogin({ email: user.email, password: user.password });

    expect(res.httpStatus).toBe(200);
    expect(res.responseCode).toBe(200);
    const parsed = baseMessageSchema.parse(res.body);
    expect(parsed.message).toBe('User exists!');
  });

  test('TC-010: POST /api/verifyLogin without email returns 400 @regression', async ({
    apiClient,
  }) => {
    const res = await apiClient.verifyLogin({ password: 'SomePassword123!' });
    expect(res.httpStatus).toBe(200);
    expect(res.responseCode).toBe(400);

    const parsed = baseMessageSchema.parse(res.body);
    expect(parsed.message).toBe(
      'Bad request, email or password parameter is missing in POST request.',
    );
  });

  test('TC-011: POST /api/verifyLogin decision table for missing and invalid params @regression', async ({
    apiClient,
    createTrackedUser,
  }) => {
    const user = await createTrackedUser();

    const missingCases = [{ email: user.email }, {}];
    for (const payload of missingCases) {
      const res = await apiClient.verifyLogin(payload);
      expect(res.responseCode).toBe(400);
      expect(baseMessageSchema.parse(res.body).message).toBe(
        'Bad request, email or password parameter is missing in POST request.',
      );
    }

    const invalidCases = [
      { email: `nonexistent_${Date.now()}@example.com`, password: user.password },
      { email: user.email, password: 'WrongPassword!' },
    ];
    for (const payload of invalidCases) {
      const res = await apiClient.verifyLogin(payload);
      expect(res.responseCode).toBe(404);
      expect(baseMessageSchema.parse(res.body).message).toBe('User not found!');
    }
  });

  test('TC-012: DELETE /api/verifyLogin returns 405 Method Not Supported @regression', async ({
    apiClient,
  }) => {
    const res = await apiClient.deleteVerifyLogin();
    expect(res.httpStatus).toBe(200);
    expect(res.responseCode).toBe(405);

    const parsed = baseMessageSchema.parse(res.body);
    expect(parsed.message).toBe('This request method is not supported.');
  });
});
