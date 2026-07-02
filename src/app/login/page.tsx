import { getServerTheme } from "@/lib/theme-server";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const theme = await getServerTheme();
  return <LoginForm initialTheme={theme} />;
}
