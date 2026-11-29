import { Prices } from "@/components/views/tailor/prices";
import { titled } from "@/lib/meta";

export const generateMetadata = titled("Price list", "قائمة الأسعار");

export default function Page() {
  return <Prices />;
}
