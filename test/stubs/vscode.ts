// Minimal `vscode` stub so host-side modules can be unit-tested under vitest.
// Only the surface the tested modules actually touch is implemented.
export const Uri = {
  file: (p: string) => ({
    fsPath: p,
    toString: () => `file://${p.split('/').map(encodeURIComponent).join('/')}`,
  }),
};

// vscode.l10n with no bundle loaded: English, with {0} / {name} filled in.
export const l10n = {
  bundle: undefined as Record<string, string> | undefined,
  t(first: string | { message: string; args?: unknown }, ...rest: unknown[]): string {
    const message = typeof first === 'string' ? first : first.message;
    const args = typeof first === 'string' ? rest : first.args;
    const values: Record<string, unknown> | unknown[] =
      Array.isArray(args) && args.length === 1 && args[0] !== null && typeof args[0] === 'object'
        ? (args[0] as Record<string, unknown>)
        : ((args as unknown[] | Record<string, unknown> | undefined) ?? []);
    return message.replace(/\{([^{}]+)\}/g, (match, name: string) => {
      const value = (values as Record<string, unknown>)[name];
      return value === undefined || value === null ? match : String(value);
    });
  },
};

export const env = { language: 'en' };
