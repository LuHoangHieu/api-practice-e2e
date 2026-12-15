import { test, expect } from '../fixtures/api.fixture';
import { baseMessageSchema, userDetailResponseSchema } from '../../src/schemas/api.schemas';
import { buildCreateAccountPayload } from '../../src/data/user-factory';

test.describe('User Account CRUD APIs @api', () => {
  test('TC-013: Full User Account lifecycle (Create -> Detail -> Update -> Login -> Delete) @smoke', async ({
    apiClient,
  }) => {
    const payload = buildCreateAccountPayload();

    try {
      const created = await apiClient.createAccount(payload);
      expect(created.httpStatus).toBe(200);
      expect(created.responseCode).toBe(201);
      expect(baseMessageSchema.parse(created.body).message).toBe('User created!');

      const detail = await apiClient.getUserDetailByEmail(payload.email);
      expect(detail.httpStatus).toBe(200);
      expect(detail.responseCode).toBe(200);
      const parsedDetail = userDetailResponseSchema.parse(detail.body);
      expect(parsedDetail.user.email).toBe(payload.email);
      expect(parsedDetail.user.name).toBe(payload.name);

      // AutomationExercise authenticates updateAccount via existing email+password; changing password is not supported.
      const updated = await apiClient.updateAccount({
        ...payload,
        name: 'Hieu Updated',
      });
      expect(updated.httpStatus).toBe(200);
      expect(updated.responseCode).toBe(200);
      expect(baseMessageSchema.parse(updated.body).message).toBe('User updated!');

      const loginOk = await apiClient.verifyLogin({
        email: payload.email,
        password: payload.password,
      });
      expect(loginOk.responseCode).toBe(200);

      const deleted = await apiClient.deleteAccount(payload.email, payload.password);
      expect(deleted.responseCode).toBe(200);
      expect(baseMessageSchema.parse(deleted.body).message).toBe('Account deleted!');

      const loginAfterDelete = await apiClient.verifyLogin({
        email: payload.email,
        password: payload.password,
      });
      expect(loginAfterDelete.responseCode).toBe(404);
    } finally {
      await apiClient.deleteAccount(payload.email, payload.password).catch(() => undefined);
    }
  });

  test('TC-014: POST /api/createAccount rejects missing required parameters @regression', async ({
    apiClient,
  }) => {
    const requiredFields = ['name', 'email', 'password', 'firstname'] as const;

    for (const field of requiredFields) {
      const partial: Record<string, string | undefined> = { ...buildCreateAccountPayload() };
      delete partial[field];

      const res = await apiClient.createAccount(partial);
      expect(res.httpStatus).toBe(200);
      expect(res.responseCode).toBe(400);
      expect(baseMessageSchema.parse(res.body).message).toContain('missing');
    }
  });

  test('TC-015: POST /api/createAccount rejects exact duplicate email and treats casing as distinct @regression', async ({
    apiClient,
    createTrackedUser,
  }) => {
    const existing = await createTrackedUser();

    const exactDup = await apiClient.createAccount(
      buildCreateAccountPayload({ email: existing.email }),
    );
    expect(exactDup.httpStatus).toBe(200);
    expect(exactDup.responseCode).toBe(400);
    expect(baseMessageSchema.parse(exactDup.body).message).toBe('Email already exists!');

    const upperEmail = existing.email.toUpperCase();
    try {
      const upperRes = await apiClient.createAccount(
        buildCreateAccountPayload({ email: upperEmail }),
      );
      expect(upperRes.httpStatus).toBe(200);
      expect(upperRes.responseCode).toBe(201);
    } finally {
      await apiClient.deleteAccount(upperEmail, existing.password).catch(() => undefined);
    }
  });

  test('TC-016: Operations on deleted account return 404 and allow re-registration @regression', async ({
    apiClient,
    createTrackedUser,
  }) => {
    const user = await createTrackedUser();
    const firstDelete = await apiClient.deleteAccount(user.email, user.password);
    expect(firstDelete.responseCode).toBe(200);

    const secondDelete = await apiClient.deleteAccount(user.email, user.password);
    expect(secondDelete.responseCode).toBe(404);

    const detailAfterDelete = await apiClient.getUserDetailByEmail(user.email);
    expect(detailAfterDelete.responseCode).toBe(404);

    const updateAfterDelete = await apiClient.updateAccount({
      email: user.email,
      password: user.password,
      name: 'Should Fail',
    });
    expect(updateAfterDelete.responseCode).toBe(404);

    try {
      const reregister = await apiClient.createAccount(user);
      expect(reregister.httpStatus).toBe(200);
      expect(reregister.responseCode).toBe(201);
    } finally {
      await apiClient.deleteAccount(user.email, user.password).catch(() => undefined);
    }
  });

  test('TC-017: PUT /api/updateAccount partial payload preserves omitted optional fields @regression', async ({
    apiClient,
    createTrackedUser,
  }) => {
    const user = await createTrackedUser({
      company: 'Original Co',
      address2: 'Original District',
    });

    const updated = await apiClient.updateAccount({
      email: user.email,
      password: user.password,
      name: 'Partial Name Update',
    });
    expect(updated.responseCode).toBe(200);

    const detail = await apiClient.getUserDetailByEmail(user.email);
    const parsed = userDetailResponseSchema.parse(detail.body);
    expect(parsed.user.name).toBe('Partial Name Update');
    expect(parsed.user.company).toBe('Original Co');
    expect(parsed.user.address2).toBe('Original District');
  });

  test('TC-018: Security & PII check on getUserDetailByEmail and updateAccount @regression', async ({
    apiClient,
    createTrackedUser,
  }) => {
    const user = await createTrackedUser();

    const detail = await apiClient.getUserDetailByEmail(user.email);
    expect(detail.responseCode).toBe(200);
    const parsed = userDetailResponseSchema.parse(detail.body);
    expect(parsed.user).not.toHaveProperty('password');

    const wrongPassUpdate = await apiClient.updateAccount({
      email: user.email,
      password: 'WrongPassword!',
      name: 'Unauthorized Edit',
    });
    expect(wrongPassUpdate.responseCode).toBe(404);
  });

  test('TC-019: GET /api/getUserDetailByEmail handles missing and unknown email @regression', async ({
    apiClient,
  }) => {
    const missing = await apiClient.getUserDetailByEmail();
    expect(missing.responseCode).toBe(400);

    const notFound = await apiClient.getUserDetailByEmail(`not_exist_${Date.now()}@example.com`);
    expect(notFound.responseCode).toBe(404);
  });

  test('TC-020: Parallel GET /api/productsList requests succeed without rate limit errors @regression', async ({
    apiClient,
  }) => {
    const responses = await Promise.all(
      Array.from({ length: 5 }, () => apiClient.getProductsList()),
    );
    for (const res of responses) {
      expect(res.httpStatus).toBe(200);
      expect(res.responseCode).toBe(200);
    }
  });
});
