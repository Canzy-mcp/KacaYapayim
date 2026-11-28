import { unregisterPush } from "./push";
import { db } from "./supabase";

// Every sign-out goes through here: the push token is removed while the session still exists.
export async function signOut() {
  await unregisterPush().catch(() => {});
  return db().auth.signOut();
}
