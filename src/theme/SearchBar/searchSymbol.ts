function normalizeSymbol(symbol: string): string {
  return symbol
    .trim()
    .replace(/\(\)$/, '')
    .replace(/^(?:\\|::)/, '')
    .replace(/::|[#\\]/g, '.')
    .toLowerCase();
}

const qualifiedName = /^(?:[a-z_$][\w$]*\.)+[a-z_$][\w$]*[!?=]?$/;

export function isSymbolQuery(query: string): boolean {
  return qualifiedName.test(normalizeSymbol(query));
}

export function isExactSymbol(query: string, symbol?: string): boolean {
  const name = normalizeSymbol(query);
  // A qualified name can identify a member without its package prefix.
  if (!qualifiedName.test(name) || !symbol) return false;
  const qualifiedSymbol = normalizeSymbol(symbol);
  return qualifiedSymbol === name || qualifiedSymbol.endsWith('.' + name);
}
