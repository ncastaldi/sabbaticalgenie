import { getServerEnv } from "@/lib/env";
import {
  createFliptFeatureFlags,
  type FeatureFlags,
} from "@/server/adapters/feature-flags";

let instance: FeatureFlags | undefined;

/** The app's feature-flag client, wired to the Flipt instance in FLIPT_URL. */
export function featureFlags(): FeatureFlags {
  instance ??= createFliptFeatureFlags({ baseUrl: getServerEnv().FLIPT_URL });
  return instance;
}
