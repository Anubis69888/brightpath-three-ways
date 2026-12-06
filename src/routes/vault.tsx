import { BrandLoader } from "@/components/app/BrandLoader";
import { DataError } from "@/components/app/DataStatus";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Glyph } from "@/components/app/Glyph";
import { useMemo, useState } from "react";
import { Search, ThumbsUp, ThumbsDown, Trash2, Bookmark } from "lucide-react";
import { MobileShell } from "@/components/app/MobileShell";
import { PageHeader } from "@/components/app/PageHeader";
import { Chip } from "@/components/app/Chip";
import { SignInCard } from "@/components/app/SignInCard";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/lib/auth";
import { useSessionActions, useSessions } from "@/lib/queries";
import { SCENARIOS } from "@/lib/types";

export const Route = createFileRoute("/vault")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "คลังสูตรสำเร็จของฉัน — ChatBuddy" },
      { name: "description", content: "เก็บสูตรสำเร็จและประวัติการตัดสินใจ ใช้ซ้ำได้ฟรี พร้อมให้คะแนนว่าได้ผลไหม" },
      { property: "og:title", content: "คลังสูตรสำเร็จของฉัน — ChatBuddy" },
      { property: "og:description", content: "สูตรสำเร็จส่วนตัว ใช้ซ้ำได้ฟรี" },
    ],
  }),
  component: Vault,
});

const CATS = ["ทั้งหมด", "ความสัมพันธ์", "งาน", "การตัดสินใจ", "การเงิน", "ทั่วไป"];

function Vault() {
  const { user } = useAuth();
  const { data, isLoading, isError, refetch } = useSessions();
  const actions = useSessionActions();
  const [tab, setTab] = useState<"saved" | "history">("saved");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("ทั้งหมด");

  const list = useMemo(() => {
    const k = q.trim().toLowerCase();
    return data
      .filter((s) => (tab === "saved" ? s.saved : true))
      .filter((s) => cat === "ทั้งหมด" || s.category === cat)
      .filter((s) => !k || s.title.toLowerCase().includes(k) || s.problem.toLowerCase().includes(k));
  }, [data, tab, q, cat]);

  const worked = data.filter((s) => s.rating === "work").length;
  const rated = data.filter((s) => s.rating).length;

  return (
    <MobileShell>
      <PageHeader title="คลังของฉัน" subtitle={rated ? `ได้ผล ${worked}/${rated} ครั้งที่ให้คะแนน` : "สูตรสำเร็จที่ใช้ซ้ำได้ฟรี"} />
      {!user && <div className="mb-4"><SignInCard title="ตอนนี้เก็บไว้ในเครื่องนี้เท่านั้น" desc="สมัครเพื่อเก็บถาวรและเปิดได้ทุกเครื่อง" redirect="/vault" /></div>}

      <Tabs value={tab} onValueChange={(v) => setTab(v as "saved" | "history")} className="mb-3">
        <TabsList className="grid w-full grid-cols-2 rounded-lg bg-secondary">
          <TabsTrigger value="saved" className="rounded-lg">สูตรสำเร็จ</TabsTrigger>
          <TabsTrigger value="history" className="rounded-lg">ประวัติทั้งหมด</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="mb-4 flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3">
        <Search className="size-4 text-muted-foreground" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาสูตรหรือเรื่องที่เคยถาม" aria-label="ค้นหาในคลัง" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
      </div>
      <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4">
        {CATS.map((c) => <Chip key={c} active={cat === c} onClick={() => setCat(c)} className="shrink-0">{c}</Chip>)}
      </div>

      {isLoading ? (
        <BrandLoader />
      ) : isError ? <DataError retry={() => void refetch()} /> : list.length === 0 ? (
        <div className="surface py-12 text-center">
          <Glyph e={tab === "saved" ? "📚" : "🕊️"} size="lg" className="mx-auto" />
          <p className="mt-2 text-sm text-muted-foreground">
            {q.trim() ? "ไม่พบรายการที่ค้นหา ลองใช้คำอื่นหรือล้างคำค้น" : cat !== "ทั้งหมด" ? "ยังไม่มีรายการในหมวดนี้" : tab === "saved" ? "ยังไม่มีสูตรที่เก็บไว้ กด “เก็บเข้าคลัง” ในหน้าคำตอบได้เลย" : "ยังไม่มีประวัติ"}
          </p>
        </div>
      ) : (
        <div className="grid gap-2.5">
          {list.map((s) => (
            <div key={s.id} className="surface p-3">
              <Link to="/result/$id" params={{ id: s.id }} className="flex items-start gap-3">
                <Glyph e={SCENARIOS[s.scenario]?.emoji} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1 truncate text-sm font-medium text-foreground">
                    {s.saved && <Bookmark className="size-3.5 fill-primary text-primary" />} {s.title}
                  </p>
                  <p className="line-clamp-2 text-xs text-muted-foreground">{s.result.options[1]?.headline ?? s.problem}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{s.category} · {new Date(s.created_at).toLocaleDateString("th-TH", { day: "numeric", month: "short" })}</p>
                </div>
              </Link>
              <div className="mt-2 flex items-center gap-1.5 border-t border-border pt-2">
                <Button size="sm" variant={s.rating === "work" ? "success" : "ghost"} onClick={() => actions.update(s, { rating: "work" })}><ThumbsUp /> ได้ผล</Button>
                <Button size="sm" variant={s.rating === "not" ? "destructive" : "ghost"} onClick={() => actions.update(s, { rating: "not" })}><ThumbsDown /> ไม่ได้ผล</Button>
                <span className="flex-1" />
                <Button size="sm" variant="ghost" onClick={() => actions.update(s, { saved: !s.saved })}>{s.saved ? "เอาออก" : "เก็บ"}</Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild><Button size="icon" variant="ghost" className="size-8" aria-label="ลบ"><Trash2 /></Button></AlertDialogTrigger>
                  <AlertDialogContent className="max-w-sm rounded-lg">
                    <AlertDialogHeader><AlertDialogTitle>ลบรายการนี้ถาวร?</AlertDialogTitle><AlertDialogDescription>คำถามและคำตอบ “{s.title}” จะหายไปและกู้คืนไม่ได้</AlertDialogDescription></AlertDialogHeader>
                    <AlertDialogFooter><AlertDialogCancel>ยกเลิก</AlertDialogCancel><AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => actions.remove(s)}>ลบถาวร</AlertDialogAction></AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          ))}
        </div>
      )}
    </MobileShell>
  );
}
