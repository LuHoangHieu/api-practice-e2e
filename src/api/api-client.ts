import { type APIRequestContext, type APIResponse } from '@playwright/test';
import { parseApiResponse, type ParsedApiResponse } from './response-parser';
import { type CreateAccountPayload } from '../data/user-factory';

export class AutomationExerciseApiClient {
  constructor(private readonly request: APIRequestContext) {}

  private async toParsedResponse<T = Record<string, unknown>>(
    res: APIResponse,
  ): Promise<ParsedApiResponse<T>> {
    const rawBody = await res.text();
    return parseApiResponse<T>(res.status(), rawBody, res.headers());
  }

  async getProductsList(): Promise<ParsedApiResponse> {
    const res = await this.request.get('/api/productsList');
    return this.toParsedResponse(res);
  }

  async postProductsList(): Promise<ParsedApiResponse> {
    const res = await this.request.post('/api/productsList');
    return this.toParsedResponse(res);
  }

  async getBrandsList(): Promise<ParsedApiResponse> {
    const res = await this.request.get('/api/brandsList');
    return this.toParsedResponse(res);
  }

  async putBrandsList(): Promise<ParsedApiResponse> {
    const res = await this.request.put('/api/brandsList');
    return this.toParsedResponse(res);
  }

  async searchProduct(searchProduct?: string): Promise<ParsedApiResponse> {
    const form: Record<string, string> =
      searchProduct !== undefined ? { search_product: searchProduct } : {};
    const res = await this.request.post('/api/searchProduct', { form });
    return this.toParsedResponse(res);
  }

  async verifyLogin(params: { email?: string; password?: string }): Promise<ParsedApiResponse> {
    const form: Record<string, string> = {};
    if (params.email !== undefined) form.email = params.email;
    if (params.password !== undefined) form.password = params.password;
    const res = await this.request.post('/api/verifyLogin', { form });
    return this.toParsedResponse(res);
  }

  async deleteVerifyLogin(): Promise<ParsedApiResponse> {
    const res = await this.request.delete('/api/verifyLogin');
    return this.toParsedResponse(res);
  }

  private toFormParams(
    payload: Partial<CreateAccountPayload> | Record<string, string | undefined>,
  ): Record<string, string> {
    const form: Record<string, string> = {};
    for (const [key, value] of Object.entries(payload)) {
      if (value !== undefined) {
        form[key] = value;
      }
    }
    return form;
  }

  async createAccount(
    payload: Partial<CreateAccountPayload> | Record<string, string | undefined>,
  ): Promise<ParsedApiResponse> {
    const res = await this.request.post('/api/createAccount', { form: this.toFormParams(payload) });
    return this.toParsedResponse(res);
  }

  async updateAccount(
    payload: Partial<CreateAccountPayload> | Record<string, string | undefined>,
  ): Promise<ParsedApiResponse> {
    const res = await this.request.put('/api/updateAccount', { form: this.toFormParams(payload) });
    return this.toParsedResponse(res);
  }

  async deleteAccount(email: string, password: string): Promise<ParsedApiResponse> {
    const res = await this.request.delete('/api/deleteAccount', {
      form: { email, password },
    });
    return this.toParsedResponse(res);
  }

  async getUserDetailByEmail(email?: string): Promise<ParsedApiResponse> {
    const options = email !== undefined ? { params: { email } } : undefined;
    const res = await this.request.get('/api/getUserDetailByEmail', options);
    return this.toParsedResponse(res);
  }
}
