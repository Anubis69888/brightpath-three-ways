import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { BrandLoader } from "@/components/app/BrandLoader";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ChatBuddy — เพื่อนคู่คิด ช่วยตัดสินใจทุกเรื่อง" },
      { name: "description", content: "เริ่มใช้ ChatBuddy ได้ทันทีไม่ต้องสมัคร ผู้ช่วย AI ที่ให้ทางออก 3 ระดับ จบในหน้าเดียว" },
      { property: "og:title", content: "ChatBuddy — เพื่อนคู่คิด ช่วยตัดสินใจทุกเรื่อง" },
      { property: "og:description", content: "ผู้ช่วย AI ที่ให้ทางออก 3 ระดับ จบในหน้าเดียว เริ่มใช้ได้ทันทีโหมด Guest" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Splash,
});

function Splash() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (!loading) navigate({ to: user ? "/home" : "/auth", replace: true });
  }, [user, loading, navigate]);
  return <BrandLoader />;
}
