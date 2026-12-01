import { InlineLoader } from "@/components/app/BrandLoader";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Users, UserCheck, Banknote, Cpu, TrendingUp, FileClock } from "lucide-react";
import { adminAnalytics } from "@/lib/admin.functions";
import { SCENARIOS } from "@/lib/types";
import { Chip } from "@/components/app/Chip";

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
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl text-foreground">ภาพรวมและคุมต้นทุน AI</h1>
        <div className="flex gap-2">
          {[1, 7, 30, 90].map((n) => <Chip key={n} active={days === n} onClick={() => setDays(n)}>{n === 1 ? "วันนี้" : `${n} วัน`}</Chip>)}
        </div>
      </div>

      {q.isLoading && <InlineLoader label="กำลังคำนวณสถิติ..." />}
      {d && d.pendingSlips > 0 && (
        <Link to="/admin/packages" className="mb-4 flex items-center gap-2 rounded-lg bg-gradient-gold p-3 text-sm text-gold-foreground">
          <FileClock className="size-4" /> มีสลิปรอตรวจ {d.pendingSlips} รายการ — คลิกเพื่อตรวจ
        </Link>
      )}

      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-3 2xl:grid-cols-6">
        <Stat icon={UserCheck} label="DAU" value={d?.dau ?? "–"} />
        <Stat icon={Users} label="MAU" value={d?.mau ?? "–"} />
        <Stat icon={Users} label="สมาชิกทั้งหมด" value={d?.totalUsers ?? "–"} />
        <Stat icon={Banknote} label="ยอดเติมวันนี้" value={d ? baht(d.revenueToday) : "–"} />
        <Stat icon={Cpu} label="ต้นทุน AI (ช่วงนี้)" value={d ? baht(d.totalCost) : "–"} />
        <Stat icon={TrendingUp} label="กำไรสุทธิ" value={d ? baht(d.profit) : "–"} highlight />
      </div>

      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <div className="surface p-4 lg:col-span-2">
          <h2 className="mb-2 text-sm text-foreground">รายได้ vs ต้นทุน AI ต่อวัน (บาท)</h2>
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
        </div>
        <div className="surface p-4">
          <h2 className="mb-2 text-sm text-foreground">ต้นทุน AI vs กำไร</h2>
          <div className="h-64">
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
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="surface p-4">
          <h2 className="mb-2 text-sm text-foreground">ปุ่มลัด / โหมดยอดนิยม</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={(d?.scenarios ?? []).map((s) => ({ name: SCENARIOS[s.scenario]?.label ?? s.scenario, count: s.count }))} layout="vertical" margin={{ left: 20 }}>
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="ครั้ง" fill="var(--chart-1)" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="surface overflow-x-auto p-4">
          <h2 className="mb-2 text-sm text-foreground">ต้นทุน vs รายได้ (เหรียญ) แยกตามฟีเจอร์</h2>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr><th className="py-2">ฟีเจอร์</th><th>ครั้ง</th><th>ต้นทุน</th><th>รายได้</th><th>กำไร</th></tr>
            </thead>
            <tbody>
              {(d?.features ?? []).map((f) => (
                <tr key={f.feature} className="border-t border-border">
                  <td className="py-2 text-foreground">{FEATURE_LABEL[f.feature] ?? f.feature}</td>
                  <td>{f.calls}</td>
                  <td>{baht(f.cost)}</td>
                  <td>{baht(f.revenue)}</td>
                  <td className={f.revenue - f.cost >= 0 ? "text-success" : "text-destructive"}>{baht(f.revenue - f.cost)}</td>
                </tr>
              ))}
              {d && d.features.length === 0 && <tr><td colSpan={5} className="py-4 text-center text-muted-foreground">ยังไม่มีการใช้งานในช่วงนี้</td></tr>}
            </tbody>
          </table>
          <p className="mt-2 text-[11px] text-muted-foreground">ต้นทุนเป็นค่าประมาณจากจำนวน token · รายได้คิดจากเหรียญที่ใช้ × ฿0.30</p>
        </div>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, highlight }: { icon: typeof Users; label: string; value: string | number; highlight?: boolean }) {
  return (
    <div className={highlight ? "rounded-lg bg-hero p-4 text-primary-foreground shadow-glow" : "surface p-4"}>
      <Icon className={highlight ? "size-4" : "size-4 text-primary"} />
      <p className={highlight ? "mt-1 text-xs opacity-80" : "mt-1 text-xs text-muted-foreground"}>{label}</p>
      <p className="font-display text-xl break-words">{value}</p>
    </div>
  );
}
