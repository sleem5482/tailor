import { RegisterForm } from "@/components/views/shared/auth-forms";
import { titled } from "@/lib/meta";

export const generateMetadata = titled("Create account", "إنشاء حساب");

export default function Page() {
  return <RegisterForm />;
}
