import { createClient } from "@/lib/supabase/server";
import { getServerTheme } from "@/lib/theme-server";
import { logout } from "../login/actions";
import { AppShell } from "./app-shell";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const [
    {
      data: { user },
    },
    theme,
  ] = await Promise.all([supabase.auth.getUser(), getServerTheme()]);

  return (
    <AppShell email={user?.email ?? ""} theme={theme} logoutAction={logout}>
      {children}
    </AppShell>
  );
}
