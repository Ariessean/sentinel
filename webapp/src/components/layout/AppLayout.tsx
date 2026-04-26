import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { MobileNav } from "./MobileNav";
import { BottomNav } from "./BottomNav";

export function AppLayout() {
  const [collapsed, setCollapsed] = useState<boolean>(false);
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);

  return (
    <div className="ambient-bg h-screen w-screen overflow-hidden flex">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      <MobileNav open={mobileOpen} onOpenChange={setMobileOpen} />

      <div className="relative z-10 flex min-w-0 flex-1 flex-col h-screen overflow-hidden">
        <TopBar onMobileMenu={() => setMobileOpen(true)} />
        <main className="mobile-safe-scroll flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
          <div className="animate-fade-in-up p-4 pb-24 md:p-6 md:pb-10">
            <Outlet />
          </div>
        </main>
      </div>

      <BottomNav onMenuOpen={() => setMobileOpen(true)} />
    </div>
  );
}
