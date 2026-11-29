import { Jobs } from "@/components/views/tailor/jobs";
import { titled } from "@/lib/meta";

export const generateMetadata = titled("Jobs", "الشغل");

export default function Page() {
  return <Jobs />;
}
