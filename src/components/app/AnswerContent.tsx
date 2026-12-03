import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Copy, BookOpen, Layers, ListChecks } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import type { SolutionResult } from "@/lib/types";

function AnswerText({ text }: { text: string }) {
  return (
    <div className="min-w-0 space-y-3 break-words text-sm leading-7 text-foreground [overflow-wrap:anywhere]">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
        h1: ({ children }) => <h3 className="mt-5 text-lg font-semibold">{children}</h3>,
        h2: ({ children }) => <h3 className="mt-5 text-base font-semibold">{children}</h3>,
        h3: ({ children }) => <h4 className="mt-4 font-semibold">{children}</h4>,
        p: ({ children }) => <p className="whitespace-pre-wrap">{children}</p>,
        ul: ({ children }) => <ul className="list-disc space-y-2 pl-5">{children}</ul>,
        ol: ({ children }) => <ol className="list-decimal space-y-2 pl-5">{children}</ol>,
        blockquote: ({ children }) => <blockquote className="border-l-2 border-primary pl-4 text-muted-foreground">{children}</blockquote>,
        a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary underline">{children}</a>,
        pre: ({ children }) => <pre className="max-w-full overflow-x-auto rounded-lg bg-muted p-3 text-xs">{children}</pre>,
        code: ({ children }) => <code className="rounded bg-muted px-1 font-mono text-xs">{children}</code>,
        table: ({ children }) => <div className="max-w-full overflow-x-auto"><table className="w-full border-collapse text-left text-xs">{children}</table></div>,
        th: ({ children }) => <th className="border border-border bg-muted p-2 font-medium">{children}</th>,
        td: ({ children }) => <td className="border border-border p-2">{children}</td>,
      }}>{text}</ReactMarkdown>
    </div>
  );
}

function CopyAnswer({ text }: { text: string }) {
  return <Button size="sm" variant="ghost" className="mt-3 text-muted-foreground" onClick={async () => {
    try { await navigator.clipboard.writeText(text); toast.success("คัดลอกคำตอบแล้ว"); }
    catch { toast.error("คัดลอกไม่สำเร็จ ลองอีกครั้ง"); }
  }}><Copy className="size-4" /> คัดลอก</Button>;
}

export function AnswerContent({ result }: { result: SolutionResult }) {
  if (result.layout === "direct" && result.answer) {
    return <article className="rounded-lg border border-border bg-card p-5"><AnswerText text={result.answer} /><CopyAnswer text={result.answer} /></article>;
  }
  if (!result.sections) return null;
  const parts = [
    { key: "general_answer", label: "คำตอบทั่วไป", icon: BookOpen, text: result.sections.general_answer },
    { key: "deep_analysis", label: "เชิงลึก", icon: Layers, text: result.sections.deep_analysis },
    { key: "summary", label: "สรุป", icon: ListChecks, text: result.sections.summary },
  ];
  return (
    <Accordion type="multiple" defaultValue={[]} className="grid gap-3">
      {parts.map((part, index) => <AccordionItem key={part.key} value={part.key} className="overflow-hidden rounded-lg border border-border bg-card">
        <AccordionTrigger className="gap-3 px-4 py-4 hover:no-underline">
          <span className="flex min-w-0 items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-primary"><part.icon className="size-4" /></span><span>{index + 1}. {part.label}</span></span>
        </AccordionTrigger>
        <AccordionContent className="border-t border-border px-4 pt-4"><AnswerText text={part.text} /><CopyAnswer text={part.text} /></AccordionContent>
      </AccordionItem>)}
    </Accordion>
  );
}
