import "server-only";
import { createClient } from "@/lib/supabase/server";

// Not in the "use server" file: every export there becomes a callable server action.
type Table = {
  upsert: (row: object) => PromiseLike<{ error: unknown }>;
  select: (cols: string) => { eq: (c: string, v: string) => { maybeSingle: () => PromiseLike<{ data: { email_enabled: boolean; push_enabled: boolean } | null }> } };
};
export async function channelsTable() {
  return (await createClient() as unknown as { from: (name: string) => Table }).from("notification_channels");
}
