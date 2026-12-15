export interface ParsedApiResponse<T = Record<string, unknown>> {
  httpStatus: number;
  responseCode: number;
  headers: Record<string, string>;
  body: T;
}

/**
 * AutomationExercise returns HTTP 200 with Content-Type: text/html even for JSON error payloads.
 * This parser safely extracts JSON and surfaces the embedded `responseCode`.
 */
export function parseApiResponse<T = Record<string, unknown>>(
  httpStatus: number,
  rawBody: string,
  headers: Record<string, string> = {},
): ParsedApiResponse<T> {
  const trimmed = rawBody.trim();
  if (!trimmed) {
    throw new Error(`Empty response body (HTTP ${httpStatus})`);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (error) {
    const snippet = trimmed.slice(0, 160).replace(/\s+/g, ' ');
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Expected JSON body (HTTP ${httpStatus}) but got: "${snippet}" (${reason})`, {
      cause: error,
    });
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error(`Expected JSON object body (HTTP ${httpStatus})`);
  }

  const record = parsed as Record<string, unknown>;
  const responseCode = typeof record.responseCode === 'number' ? record.responseCode : httpStatus;

  return {
    httpStatus,
    responseCode,
    headers,
    body: parsed as T,
  };
}
