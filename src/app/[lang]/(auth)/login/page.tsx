import { LoginForm } from "@/components/views/shared/auth-forms";
import { titled } from "@/lib/meta";

export const generateMetadata = titled("Sign in", "تسجيل الدخول");

export default function Page() {
  return <LoginForm />;
}
