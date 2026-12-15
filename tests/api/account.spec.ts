import { test, expect } from '../fixtures/api.fixture';
import { baseMessageSchema, userDetailResponseSchema } from '../../src/schemas/api.schemas';
import { buildCreateAccountPayload } from '../../src/data/user-factory';

test.describe('User Account CRUD APIs @api', () => {
  test('TC-013: Full User Account lifecycle (Create -> Detail -> Update -> Login -> Delete) @smoke', async ({
    apiClient,
  }) => {
    const payload = buildCreateAccountPayload();

    const created = await apiClient.createAccount({ ...payload });
    expect(created.responseCode).toBe(201);
    expect(baseMessageSchema.parse(created.body).message).toBe('User created!');

    try {
      const detail = await apiClient.getUserDetailByEmail(payload.email);
      expect(detail.responseCode).toBe(200);
      const parsedDetail = userDetailResponseSchema.parse(detail.body);
      expect(parsedDetail.user.email).toBe(payload.email);
      expect(parsedDetail.user.name).toBe(payload.name);

      const updated = await apiClient.updateAccount({
        ...payload,
        name: 'Hieu Updated',
      });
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
    const full = buildCreateAccountPayload();
    const { firstname: _omitFirst, ...missingFirstname } = full;
    void _omitFirst;

    const res = await apiClient.createAccount(missingFirstname);
    expect(res.responseCode).toBe(400);
    expect(baseMessageSchema.parse(res.body).message).toContain('missing');
  });

  test('TC-015: POST /api/createAccount rejects duplicate email @regression', async ({
    apiClient,
    createTrackedUser,
  }) => {
    const existing = await createTrackedUser();
    const duplicate = buildCreateAccountPayload({ email: existing.email });

    const res = await apiClient.createAccount({ ...duplicate });
    expect(res.responseCode).toBe(400);
    expect(baseMessageSchema.parse(res.body).message).toBe('Email already exists!');
  });

  test('TC-016: Operations on deleted account return 404 consistently @regression', async ({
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
