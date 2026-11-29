import { AdminSettings } from "@/components/views/admin/settings";
import { titled } from "@/lib/meta";

export const generateMetadata = titled("Settings", "الإعدادات");

export default function Page() {
  return <AdminSettings />;
}
