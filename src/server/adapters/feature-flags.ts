/**
 * Feature flags (ADR-008). The rest of the app asks `isEnabled` and never
 * learns which service answered.
 *
 * The Flipt implementation speaks OFREP, the OpenFeature Remote Evaluation
 * Protocol, which Flipt v2 serves at /ofrep/v1. Moving to another
 * OpenFeature-compatible service is a change to this file alone.
 *
 * Fail closed: an unknown flag, a non-boolean value, a timeout or an
 * unreachable Flipt all read as "off", so an outage hides unreleased work
 * rather than exposing it.
 */

export type FlagContext = {
  /** Stable per-subject key: a user id, or an anonymous session id. */
  targetingKey: string;
  [attribute: string]: string;
};

export interface FeatureFlags {
  isEnabled(flagKey: string, context: FlagContext): Promise<boolean>;
}

type FliptOptions = {
  baseUrl: string;
  /** Flipt environment; v2 maps each to its own storage. */
  environment?: string;
  /** Flipt namespace within the environment. */
  namespace?: string;
  timeoutMs?: number;
  fetch?: typeof fetch;
};

export function createFliptFeatureFlags(options: FliptOptions): FeatureFlags {
  const {
    baseUrl,
    environment = "default",
    namespace = "default",
    timeoutMs = 1500,
    fetch: doFetch = fetch,
  } = options;

  return {
    async isEnabled(flagKey, context) {
      const url = new URL(
        `/ofrep/v1/evaluate/flags/${encodeURIComponent(flagKey)}`,
        baseUrl,
      );
      try {
        const response = await doFetch(url, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-flipt-environment": environment,
            "x-flipt-namespace": namespace,
          },
          body: JSON.stringify({ context }),
          signal: AbortSignal.timeout(timeoutMs),
          cache: "no-store",
        });
        if (!response.ok) return false;
        const body: unknown = await response.json();
        return (
          typeof body === "object" &&
          body !== null &&
          "value" in body &&
          body.value === true
        );
      } catch {
        return false;
      }
    },
  };
}
