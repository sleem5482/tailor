import { CustomerHome } from "@/components/views/customer/home";
import { titled } from "@/lib/meta";

export const generateMetadata = titled("Your requests", "طلباتي");

export default function Page() {
  return <CustomerHome />;
}
