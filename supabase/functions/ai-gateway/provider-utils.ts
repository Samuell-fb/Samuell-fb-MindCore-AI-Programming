const RETRYABLE_PROVIDER_STATUSES = new Set([
  400,401,403,404,408,409,413,415,422,429,500,502,503,504
]);

export function shouldFallbackForProviderError(status: number, message: string): boolean {
  const normalized = String(message || "").toLowerCase();
  return RETRYABLE_PROVIDER_STATUSES.has(status) ||
    /rate.?limit|capacity|temporar|overloaded|gateway timeout|connection reset|failed to fetch|network error|timed? ?out|econn|dns/.test(normalized);
}
