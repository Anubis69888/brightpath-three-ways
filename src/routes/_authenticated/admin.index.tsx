import { InlineLoader } from "@/components/app/BrandLoader";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Users, UserCheck, Banknote, Cpu, TrendingUp, FileClock, LineChart, PieChart as PieIcon, MousePointerClick, Table2, ChevronRight } from "lucide-react";
import { AdminPageHeader, Panel } from "@/components/admin/AdminUI";
import { adminAnalytics } from "@/lib/admin.functions";
import { SCENARIOS } from "@/lib/types";
import { Chip } from "@/components/app/Chip";
import { DataError } from "@/components/app/DataStatus";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({ meta: [
    { title: "ภาพรวมและต้นทุน AI — ChatBuddy" },
    { name: "description", content: "ติดตามการใช้งาน รายได้ และต้นทุน AI ของ ChatBuddy" },
    { property: "og:title", content: "ภาพรวมและต้นทุน AI — ChatBuddy" },
    { property: "og:description", content: "ติดตามการใช้งาน รายได้ และต้นทุน AI ของ ChatBuddy" },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex" },
  ] }),
  component: Analytics,
});

const FEATURE_LABEL: Record<string, string> = {
  free: "สรุปฟรี", general: "แชททั่วไป", deep: "วิเคราะห์ลึก", revise: "ปรับแก้", chat_sim: "จำลองแชท", tie_breaker: "ตัดสินใจเด็ดขาด", starter: "เริ่มงาน 3 นาที",
};

function Analytics() {
  const [days, setDays] = useState(7);
  const fn = useServerFn(adminAnalytics);
  const q = useQuery({ queryKey: ["admin-analytics", days], queryFn: () => fn({ data: { days } }) });
  const d = q.data;
  const baht = (n: number) => `฿${n.toLocaleString("th-TH", { maximumFractionDigits: 2 })}`;

  return (
    <div className="grid gap-4">
      <AdminPageHeader eyebrow="ภาพรวม" title="วันนี้ร้านเป็นยังไงบ้าง" hint="ดูคนใช้งาน รายได้ และค่า AI ในที่เดียว"
        actions={[1, 7, 30, 90].map((n) => <Chip key={n} active={days === n} onClick={() => setDays(n)}>{n === 1 ? "วันนี้" : `${n} วัน`}</Chip>)} />

      {q.isLoading && <InlineLoader label="กำลังคำนวณสถิติ..." />}
      {q.isError && <DataError retry={() => void q.refetch()} />}
      {d && d.pendingSlips > 0 && (
        <Link to="/admin/packages" className="flex items-center gap-3 rounded-2xl border border-gold/40 bg-gold/15 p-4 text-sm text-gold-foreground transition-colors hover:bg-gold/25">
          <FileClock className="size-5 shrink-0" /><span className="flex-1">มีสลิปรอคุณดู <b>{d.pendingSlips}</b> รายการ</span><ChevronRight className="size-4" />
        </Link>
      )}

      <Panel icon={TrendingUp} title="ตัวเลขสำคัญ" hint="คนใช้งาน ยอดเติม และกำไร">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <Stat icon={UserCheck} label="ใช้งานวันนี้" value={d?.dau ?? "–"} />
          <Stat icon={Users} label="ใช้งานเดือนนี้" value={d?.mau ?? "–"} />
          <Stat icon={Users} label="สมาชิกทั้งหมด" value={d?.totalUsers ?? "–"} />
          <Stat icon={Banknote} label="ยอดเติมวันนี้" value={d ? baht(d.revenueToday) : "–"} />
          <Stat icon={Cpu} label="ค่า AI ช่วงนี้" value={d ? baht(d.totalCost) : "–"} />
          <Stat icon={TrendingUp} label="กำไรสุทธิ" value={d ? baht(d.profit) : "–"} highlight />
        </div>
      </Panel>

      <Panel icon={LineChart} title="รายได้กับค่า AI รายวัน" hint="หน่วยเป็นบาท">
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={d?.series ?? []}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v: string) => v.slice(5)} stroke="var(--muted-foreground)" />
              <YAxis tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
              <Tooltip />
              <Area type="monotone" dataKey="revenue" name="รายได้" stroke="var(--chart-1)" fill="var(--chart-1)" fillOpacity={0.2} />
              <Area type="monotone" dataKey="cost" name="ต้นทุน AI" stroke="var(--chart-2)" fill="var(--chart-2)" fillOpacity={0.2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel icon={PieIcon} title="ค่า AI เทียบกับกำไร">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={[{ name: "ต้นทุน AI", value: d?.totalCost ?? 0 }, { name: "กำไร", value: Math.max(0, d?.profit ?? 0) }]} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                  <Cell fill="var(--chart-2)" />
                  <Cell fill="var(--chart-1)" />
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel icon={MousePointerClick} title="เรื่องที่คนถามบ่อย">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={(d?.scenarios ?? []).map((s) => ({ name: SCENARIOS[s.scenario]?.label ?? s.scenario, count: s.count }))} layout="vertical" margin={{ left: 20 }}>
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="ครั้ง" fill="var(--chart-1)" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <Panel icon={Table2} title="แยกตามฟีเจอร์" hint="ใช้กี่ครั้ง ค่า AI และรายได้" count={d?.features.length} defaultOpen={false}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr><th className="py-2 font-normal">ฟีเจอร์</th><th className="font-normal">ครั้ง</th><th className="font-normal">ต้นทุน</th><th className="font-normal">รายได้</th><th className="font-normal">กำไร</th></tr>
            </thead>
            <tbody>
              {(d?.features ?? []).map((f) => (
                <tr key={f.feature} className="border-t border-border">
                  <td className="py-2.5 text-foreground">{FEATURE_LABEL[f.feature] ?? f.feature}</td>
                  <td>{f.calls}</td>
                  <td>{baht(f.cost)}</td>
                  <td>{baht(f.revenue)}</td>
                  <td className={f.revenue - f.cost >= 0 ? "text-success" : "text-destructive"}>{baht(f.revenue - f.cost)}</td>
                </tr>
              ))}
              {d && d.features.length === 0 && <tr><td colSpan={5} className="py-4 text-center text-muted-foreground">ยังไม่มีการใช้งานในช่วงนี้</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground">ต้นทุนเป็นค่าประมาณจากจำนวน token · รายได้คิดจากเหรียญที่ใช้ × ฿0.30</p>
      </Panel>
    </div>
  );
}

function Stat({ icon: Icon, label, value, highlight }: { icon: typeof Users; label: string; value: string | number; highlight?: boolean }) {
  return (
    <div className={highlight ? "rounded-xl bg-hero p-4 text-primary-foreground" : "rounded-xl bg-muted/50 p-4"}>
      <Icon className={highlight ? "size-4" : "size-4 text-primary"} />
      <p className={highlight ? "mt-1 text-xs opacity-80" : "mt-1 text-xs text-muted-foreground"}>{label}</p>
      <p className="font-display text-xl break-words">{value}</p>
    </div>
  );
}
