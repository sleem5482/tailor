import { Workshop } from "@/components/views/tailor/workshop";
import { titled } from "@/lib/meta";

export const generateMetadata = titled("Workshop", "الورشة");

export default function Page() {
  return <Workshop />;
}
