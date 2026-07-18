import { Link, useLocation } from "wouter";
import { Activity, BookText, Code2, History, LayoutDashboard, Settings, Terminal, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "History", href: "/history", icon: History },
  { name: "API Docs", href: "/docs", icon: BookText },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="flex min-h-screen w-full bg-background font-sans selection:bg-primary/30 text-foreground">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border/50 bg-sidebar/50 backdrop-blur-xl flex flex-col fixed inset-y-0 z-50">
        <div className="h-16 flex items-center px-6 border-b border-border/50">
          <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <div className="size-8 rounded-md bg-primary/10 flex items-center justify-center border border-primary/20 shadow-[0_0_15px_rgba(0,229,255,0.15)]">
              <Zap className="size-4 text-primary" />
            </div>
            <span className="font-display font-bold text-lg tracking-tight">
              zCaptcha<span className="text-primary">.</span>
            </span>
          </Link>
        </div>

        <div className="flex-1 py-6 px-4 flex flex-col gap-1 overflow-y-auto">
          <div className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-2 px-2">
            Overview
          </div>
          {navigation.map((item) => {
            const isActive = location === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-primary/10 text-primary border border-primary/20 shadow-[inset_0_0_10px_rgba(0,229,255,0.05)]"
                    : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                )}
              >
                <Icon className={cn("size-4", isActive ? "text-primary drop-shadow-[0_0_5px_rgba(0,229,255,0.5)]" : "opacity-70")} />
                {item.name}
              </Link>
            );
          })}
        </div>

        <div className="p-4 border-t border-border/50 bg-black/20">
          <div className="flex items-center gap-3 px-2">
            <div className="size-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)] animate-pulse" />
            <span className="text-xs font-mono text-muted-foreground">API System Online</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 pl-64 flex flex-col min-h-screen">
        <div className="flex-1 p-8 xl:p-10 max-w-7xl mx-auto w-full">
          {children}
        </div>
      </main>
    </div>
  );
}
