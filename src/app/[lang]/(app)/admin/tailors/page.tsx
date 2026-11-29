import { AdminTailors } from "@/components/views/admin/tailors";
import { titled } from "@/lib/meta";

export const generateMetadata = titled("Tailors", "الترزية");

export default function Page() {
  return <AdminTailors />;
}
