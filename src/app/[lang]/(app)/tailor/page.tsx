import { TailorHome } from "@/components/views/tailor/home";
import { titled } from "@/lib/meta";

export const generateMetadata = titled("Offers", "العروض");

export default function Page() {
  return <TailorHome />;
}
