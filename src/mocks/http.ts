// Building blocks of the mock backend: route tables and the error a handler throws.

/** Thrown by a mock handler; the mock gateway turns it into an HTTP response `{ message, code, ...details }`. */
export class HttpError extends Error {
  constructor(
    message: string,
    readonly status = 400,
    readonly code?: string,
    /** Extra fields merged into the error body (e.g. `missing` of PERMISSION_DEPENDENCY_MISSING). */
    readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

/** Returned by a mock handler that needs a status other than 200/204 (e.g. 201 on create). */
export class MockResponse {
  constructor(
    readonly status: number,
    readonly body?: unknown,
  ) {}
}

export type Caller = { username: string; roles: string[] } | null;

export type Ctx = {
  params: Record<string, string>;
  query: URLSearchParams;
  body: any; // eslint-disable-line @typescript-eslint/no-explicit-any -- parsed JSON of the request
  caller: Caller;
};

export type Handler = (ctx: Ctx) => unknown | Promise<unknown>;

export type Route = {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Path inside the service, e.g. "/events/:id/registrations". */
  path: string;
  handler: Handler;
  /** No JWT needed (login, refresh, public pages). */
  public?: boolean;
};

/** `route("GET /events/:id", handler)` */
export function route(spec: string, handler: Handler, opts: { public?: boolean } = {}): Route {
  const [method, path] = spec.split(" ") as [Route["method"], string];
  return { method, path, handler, ...opts };
}
