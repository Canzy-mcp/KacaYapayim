import { Platform } from "react-native";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { validMarketId } from "@kacayapayim/core/marketplace";
import { db } from "./supabase";

type Rpc = { rpc: (fn: string, args: object) => Promise<{ error: { message: string } | null }> };
export type PushState = "ok" | "needs-permission" | "denied" | "unavailable";
let registered: string | null = null;
const projectId = () => Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;

// ask=false only refreshes a token when permission was already granted; ask=true shows the system prompt.
export async function registerPush(ask: boolean): Promise<PushState> {
  if (Platform.OS === "web") return "unavailable";
  const id = projectId();
  if (!id) return "unavailable";
  try {
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") {
      if (!ask) return status === "denied" ? "denied" : "needs-permission";
      status = (await Notifications.requestPermissionsAsync()).status;
      if (status !== "granted") return "denied";
    }
    if (Platform.OS === "android") await Notifications.setNotificationChannelAsync("market", { name: "Hizmet bildirimleri", importance: Notifications.AndroidImportance.DEFAULT });
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: id });
    const { error } = await (db() as unknown as Rpc).rpc("register_push_token", { p_token: token, p_platform: Platform.OS === "ios" ? "ios" : "android" });
    if (error) return "unavailable";
    registered = token;
    return "ok";
  } catch {
    return "unavailable";
  }
}

// Call before signing out: the RPC needs the session that is about to end.
export async function unregisterPush() {
  const id = projectId();
  if (Platform.OS === "web" || !id) return;
  const token = registered ?? await Notifications.getExpoPushTokenAsync({ projectId: id }).then(r => r.data).catch(() => null);
  registered = null;
  if (!token) return;
  await (db() as unknown as Rpc).rpc("unregister_push_token", { p_token: token }).catch(() => {});
}

// Tapping a marketplace push opens that request.
export function openPushTarget(data: unknown) {
  const id = (data as { requestId?: unknown } | null)?.requestId;
  if (typeof id === "string" && validMarketId(id)) router.push({ pathname: "/hizmet/talep/[id]", params: { id } });
}
