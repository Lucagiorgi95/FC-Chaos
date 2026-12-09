import { AppShell } from "@/components/app-shell";
import { StoreHydrator } from "@/components/store-hydrator";
import { Toaster } from "@/components/ui/sonner";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <StoreHydrator />
      <AppShell>{children}</AppShell>
      <Toaster theme="dark" position="top-center" richColors closeButton />
    </>
  );
}
