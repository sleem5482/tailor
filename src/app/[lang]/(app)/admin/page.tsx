import { Overview } from "@/components/views/admin/overview";
import { titled } from "@/lib/meta";

export const generateMetadata = titled("Overview", "نظرة عامة");

export default function Page() {
  return <Overview />;
}
