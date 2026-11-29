import { Addresses } from "@/components/views/customer/addresses";
import { titled } from "@/lib/meta";

export const generateMetadata = titled("Addresses", "عناويني");

export default function Page() {
  return <Addresses />;
}
