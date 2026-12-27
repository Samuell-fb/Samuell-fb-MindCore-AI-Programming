import { shouldFallbackForProviderError } from "./provider-utils.ts";

Deno.test("automatic routing can move past provider auth, model, quota and server errors", () => {
  for (const status of [400,401,403,404,408,409,413,415,422,429,500,502,503,504]) {
    if (!shouldFallbackForProviderError(status, "provider error")) {
      throw new Error("Expected provider status " + status + " to be retryable in Auto mode.");
    }
  }
});

Deno.test("automatic routing can move past network failures", () => {
  for (const message of ["Failed to fetch", "Network error", "connection reset", "DNS lookup failed", "request timed out"]) {
    if (!shouldFallbackForProviderError(0, message)) {
      throw new Error("Expected network error to be retryable: " + message);
    }
  }
});

Deno.test("payment-required and unrelated failures are not silently retried", () => {
  for (const status of [402,405,410,501]) {
    if (shouldFallbackForProviderError(status, "provider error")) {
      throw new Error("Unexpected fallback for status " + status);
    }
  }
});
