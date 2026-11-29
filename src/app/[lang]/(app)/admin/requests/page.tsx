import { AdminRequests } from "@/components/views/admin/requests";
import { titled } from "@/lib/meta";

export const generateMetadata = titled("All requests", "كل الطلبات");

export default function Page() {
  return <AdminRequests />;
}
