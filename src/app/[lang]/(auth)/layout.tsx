import { AuthFrame } from "@/components/views/shared/auth-frame";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AuthFrame>{children}</AuthFrame>;
}
