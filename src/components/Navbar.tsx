import { Link, useNavigate } from "@tanstack/react-router";
import { LifeBuoy, LogIn, LogOut, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export function Navbar() {
  const { session, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    toast.success("ออกจากระบบแล้ว");
    navigate({ to: "/" });
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2 font-semibold text-foreground">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-brand-foreground">
            <LifeBuoy className="h-5 w-5" />
          </span>
          <span className="hidden sm:inline">ศูนย์รวมการแก้ปัญหา IT</span>
          <span className="sm:hidden">IT Help</span>
        </Link>
        <nav className="flex items-center gap-2">
          {session ? (
            <>
              {isAdmin && (
                <Button asChild variant="secondary" size="sm">
                  <Link to="/admin">
                    <Settings className="mr-1.5 h-4 w-4" />
                    จัดการ
                  </Link>
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={handleSignOut}>
                <LogOut className="mr-1.5 h-4 w-4" />
                ออกจากระบบ
              </Button>
            </>
          ) : (
            <Button asChild variant="ghost" size="sm">
              <Link to="/auth">
                <LogIn className="mr-1.5 h-4 w-4" />
                เข้าสู่ระบบแอดมิน
              </Link>
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}
