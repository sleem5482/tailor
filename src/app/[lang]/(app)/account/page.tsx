import { Account } from "@/components/views/shared/account";
import { titled } from "@/lib/meta";

export const generateMetadata = titled("Account", "حسابي");

export default function Page() {
  return <Account />;
}
