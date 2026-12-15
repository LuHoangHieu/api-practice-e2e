import { test as base } from '@playwright/test';
import { AutomationExerciseApiClient } from '../../src/api/api-client';
import { buildCreateAccountPayload, type CreateAccountPayload } from '../../src/data/user-factory';

interface TrackedAccount {
  email: string;
  password: string;
}

interface ApiFixtures {
  apiClient: AutomationExerciseApiClient;
  createTrackedUser: (overrides?: Partial<CreateAccountPayload>) => Promise<CreateAccountPayload>;
}

export const test = base.extend<ApiFixtures>({
  apiClient: async ({ request }, use) => {
    await use(new AutomationExerciseApiClient(request));
  },

  createTrackedUser: async ({ apiClient }, use) => {
    const createdUsers: TrackedAccount[] = [];

    const factory = async (
      overrides: Partial<CreateAccountPayload> = {},
    ): Promise<CreateAccountPayload> => {
      const payload = buildCreateAccountPayload(overrides);
      const res = await apiClient.createAccount(payload);
      if (res.httpStatus !== 200 || res.responseCode !== 201) {
        throw new Error(
          `Fixture createTrackedUser failed (HTTP ${res.httpStatus}, responseCode ${res.responseCode}): ${JSON.stringify(res.body)}`,
        );
      }
      createdUsers.push({ email: payload.email, password: payload.password });
      return payload;
    };

    await use(factory);

    for (const account of createdUsers) {
      try {
        await apiClient.deleteAccount(account.email, account.password);
      } catch {
        // Ignore teardown errors if the test already deleted the account.
      }
    }
  },
});

export { expect } from '@playwright/test';
