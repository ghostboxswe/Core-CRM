export interface MockReply {
  data?: unknown;
  error?: unknown;
}

export interface RecordedCall {
  table: string;
  method: string;
  args: unknown[];
}

/**
 * Thenable proxy that mimics the Supabase query builder: any method call
 * returns itself, and awaiting it resolves to `result`.
 */
function builder(result: MockReply, log: RecordedCall[], table: string): unknown {
  const handler: ProxyHandler<(...args: unknown[]) => unknown> = {
    get(_target, prop) {
      if (prop === "then") {
        return (onFulfilled: (value: MockReply) => unknown) =>
          onFulfilled(result);
      }
      if (prop === Symbol.toPrimitive) return () => "[supabase-builder]";
      return (...args: unknown[]) => {
        log.push({ table, method: String(prop), args });
        return proxied;
      };
    },
    apply(_target, _thisArg, args) {
      log.push({ table, method: "()", args });
      return proxied;
    },
  };
  const proxied = new Proxy(() => {}, handler);
  return proxied;
}

export interface MockSupabaseClient {
  client: {
    from: (table: string) => unknown;
    auth: Record<string, unknown>;
  };
  calls: RecordedCall[];
}

export function createMockSupabase(
  tables: Record<string, MockReply> = {},
  auth: Record<string, unknown> = {}
): MockSupabaseClient {
  const calls: RecordedCall[] = [];
  const client = {
    from(table: string) {
      return builder(tables[table] ?? { data: null, error: null }, calls, table);
    },
    auth,
  };
  return { client, calls };
}
