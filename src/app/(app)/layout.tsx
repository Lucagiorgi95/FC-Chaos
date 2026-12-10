import { AppShell } from "@/components/app-shell";
import { StoreHydrator } from "@/components/store-hydrator";
import { Toaster } from "@/components/ui/sonner";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <StoreHydrator />
      <AppShell>{children}</AppShell>
      <Toaster position="top-center" closeButton offset={{ top: "calc(var(--titlebar-h) + 16px)" }} />
    </>
  );
}
