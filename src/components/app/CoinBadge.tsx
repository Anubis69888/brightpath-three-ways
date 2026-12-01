import { Link } from "@tanstack/react-router";
import { Coins } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useFreeQuota, useWallet } from "@/lib/queries";

export function CoinBadge() {
  const { user } = useAuth();
  const wallet = useWallet();
  const quota = useFreeQuota();
  return (
    <Link to="/wallet" className="surface flex items-center gap-2 !rounded-full py-1.5 pl-1.5 pr-3">
      <span className="grid size-7 place-items-center rounded-full bg-gradient-gold text-gold-foreground">
        <Coins className="size-4" />
      </span>
      <span className="leading-tight">
        <span className="block text-sm font-semibold text-foreground">{user ? (wallet.data?.balance ?? "–").toLocaleString() : "Guest"}</span>
        <span className="block text-[10px] text-muted-foreground">
          ฟรีวันนี้ {quota.data ? `${quota.data.remaining}/${quota.data.limit}` : "–"}
        </span>
      </span>
    </Link>
  );
}
