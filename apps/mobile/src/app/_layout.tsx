import { useEffect, useRef } from "react";
import * as Notifications from "expo-notifications";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SessionProvider, useAppSession } from "@/src/lib/session";
import { openPushTarget } from "@/src/lib/push";

function PushRouting() {
  const { session } = useAppSession();
  const handledColdStart = useRef(false);
  useEffect(() => {
    const tap = Notifications.addNotificationResponseReceivedListener(r => openPushTarget(r.notification.request.content.data));
    return () => tap.remove();
  }, []);
  // A push that launched the app is routed once, after a session exists.
  useEffect(() => {
    if (!session || handledColdStart.current) return;
    handledColdStart.current = true;
    void Notifications.getLastNotificationResponseAsync().then(r => { if (r) openPushTarget(r.notification.request.content.data); }).catch(() => {});
  }, [session]);
  return null;
}

export default function RootLayout() {
  return <SessionProvider><StatusBar style="dark" /><PushRouting />
    <Stack screenOptions={{ headerShown: false }} />
  </SessionProvider>;
}
