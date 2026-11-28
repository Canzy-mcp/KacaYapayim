import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { buildLocationIndex, type LocationIndex, type LocationPayload } from "./locations";

// Aggregate-only RPC granted to anon: a cookie-less client keeps the result cacheable across requests.
// Failures throw so unstable_cache never stores them; the wrapper below turns them into null
// (location pages then 404 and the sitemap omits them instead of serving empty pages).
const payload = unstable_cache(async (): Promise<LocationPayload> => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("supabase not configured");
  const { data, error } = await createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }).rpc("market_directory_locations");
  if (error || !data || !Array.isArray((data as LocationPayload).rows)) throw new Error("locations unavailable");
  return data as LocationPayload;
}, ["market-directory-locations"], { revalidate: 3600, tags: ["market-locations"] });

// Slug params are checked against this index before any per-page market_directory call.
export const locationIndex = cache(async (): Promise<LocationIndex | null> => {
  try { return buildLocationIndex(await payload()); } catch { return null; }
});
