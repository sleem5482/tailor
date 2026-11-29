import { NewRequest } from "@/components/views/customer/new-request";
import { titled } from "@/lib/meta";

export const generateMetadata = titled("New request", "طلب جديد");

export default function Page() {
  return <NewRequest />;
}
