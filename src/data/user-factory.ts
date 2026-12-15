import crypto from 'node:crypto';

export interface CreateAccountPayload {
  name: string;
  email: string;
  password: string;
  title: string;
  birth_date: string;
  birth_month: string;
  birth_year: string;
  firstname: string;
  lastname: string;
  company: string;
  address1: string;
  address2: string;
  country: string;
  zipcode: string;
  state: string;
  city: string;
  mobile_number: string;
}

export function generateUniqueEmail(prefix = 'qa_hieu'): string {
  const shortId = crypto.randomUUID().slice(0, 8);
  return `${prefix}_${Date.now()}_${shortId}@example.com`;
}

export function buildCreateAccountPayload(
  overrides: Partial<CreateAccountPayload> = {},
): CreateAccountPayload {
  const uniqueEmail = overrides.email ?? generateUniqueEmail();
  return {
    name: 'Hieu QA',
    email: uniqueEmail,
    password: 'QaPassword123!',
    title: 'Mr',
    birth_date: '15',
    birth_month: '6',
    birth_year: '1996',
    firstname: 'Hieu',
    lastname: 'Lu',
    company: 'QA Practice Lab',
    address1: '123 Nguyen Hue',
    address2: 'District 1',
    country: 'Vietnam',
    zipcode: '700000',
    state: 'Ho Chi Minh',
    city: 'Ho Chi Minh',
    mobile_number: '0901234567',
    ...overrides,
  };
}
