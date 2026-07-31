import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Search, FileText, ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { fetchCategories, fetchGuides, type Guide, type Category } from "@/lib/guides-api";
import { CategoryIcon } from "@/lib/icons";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ศูนย์รวมการแก้ปัญหา IT — ค้นหาคู่มือแก้ปัญหาเบื้องต้น" },
      { name: "description", content: "รวมคู่มือแก้ปัญหา IT แบบ Step-by-Step จัดหมวดหมู่ ค้นหาง่าย ใช้ได้ทันที" },
      { property: "og:title", content: "ศูนย์รวมการแก้ปัญหา IT" },
      { property: "og:description", content: "รวมคู่มือแก้ปัญหา IT แบบ Step-by-Step" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const [query, setQuery] = useState("");
  const cats = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const guides = useQuery({ queryKey: ["guides"], queryFn: fetchGuides });

  const q = query.trim().toLowerCase();
  const categoryById = useMemo(() => {
    const m = new Map<string, Category>();
    (cats.data ?? []).forEach((c) => m.set(c.id, c));
    return m;
  }, [cats.data]);

  const guideCounts = useMemo(() => {
    const m = new Map<string, number>();
    (guides.data ?? []).forEach((g) => m.set(g.category_id, (m.get(g.category_id) ?? 0) + 1));
    return m;
  }, [guides.data]);

  const matchedGuides = useMemo<Guide[]>(() => {
    if (!q) return [];
    return (guides.data ?? []).filter((g) => {
      const cat = categoryById.get(g.category_id);
      return (
        g.title.toLowerCase().includes(q) ||
        (g.description ?? "").toLowerCase().includes(q) ||
        (cat?.name ?? "").toLowerCase().includes(q)
      );
    });
  }, [q, guides.data, categoryById]);

  const matchedCats = useMemo(() => {
    if (!q) return cats.data ?? [];
    return (cats.data ?? []).filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.description ?? "").toLowerCase().includes(q),
    );
  }, [q, cats.data]);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border/60 bg-gradient-to-br from-brand-soft via-background to-background">
        <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:py-24">
          <Badge variant="secondary" className="mb-4">
            IT Self-Service Knowledge Base
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
            แก้ปัญหา IT ด้วยตัวเอง <span className="text-brand">ง่ายกว่าที่คิด</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">
            ค้นหาคู่มือแก้ปัญหาแบบ Step-by-Step ในรูปแบบ PDF ครอบคลุมทุกหมวด
          </p>
          <div className="relative mx-auto mt-8 max-w-2xl">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="พิมพ์ปัญหาที่พบ เช่น 'ปริ้นเตอร์ไม่พิมพ์', 'wifi หลุด', 'ลืมรหัสผ่าน'"
              className="h-14 rounded-xl border-border/80 bg-card pl-12 pr-4 text-base shadow-sm focus-visible:ring-2"
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        {q ? (
          <div className="space-y-8">
            <div>
              <h2 className="mb-4 text-lg font-semibold">ผลการค้นหา ({matchedGuides.length + matchedCats.length})</h2>
              {matchedGuides.length === 0 && matchedCats.length === 0 && (
                <Card className="p-8 text-center text-muted-foreground">
                  ไม่พบผลลัพธ์สำหรับ "{query}"
                </Card>
              )}
            </div>

            {matchedCats.length > 0 && (
              <div>
                <h3 className="mb-3 text-sm font-medium text-muted-foreground">หมวดหมู่</h3>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {matchedCats.map((c) => (
                    <CategoryCard key={c.id} c={c} count={guideCounts.get(c.id) ?? 0} />
                  ))}
                </div>
              </div>
            )}

            {matchedGuides.length > 0 && (
              <div>
                <h3 className="mb-3 text-sm font-medium text-muted-foreground">คู่มือ</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {matchedGuides.map((g) => (
                    <Link
                      key={g.id}
                      to="/guide/$id"
                      params={{ id: g.id }}
                      className="group"
                    >
                      <Card className="p-4 transition hover:border-brand hover:shadow-md">
                        <div className="flex items-start gap-3">
                          <div className="rounded-lg bg-brand-soft p-2 text-brand">
                            <FileText className="h-5 w-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-medium group-hover:text-brand">{g.title}</div>
                            {g.description && (
                              <div className="mt-1 line-clamp-2 text-sm text-muted-foreground">{g.description}</div>
                            )}
                            <div className="mt-1 text-xs text-muted-foreground">
                              {categoryById.get(g.category_id)?.name}
                            </div>
                          </div>
                        </div>
                      </Card>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="mb-6 flex items-end justify-between">
              <h2 className="text-2xl font-semibold">หมวดหมู่ทั้งหมด</h2>
              <span className="text-sm text-muted-foreground">
                {cats.data?.length ?? 0} หมวด · {guides.data?.length ?? 0} คู่มือ
              </span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {(cats.data ?? []).map((c) => (
                <CategoryCard key={c.id} c={c} count={guideCounts.get(c.id) ?? 0} />
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

const COLORS = [
  "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300",
  "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300",
  "bg-cyan-100 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300",
  "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300",
  "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
];

function CategoryCard({ c, count }: { c: Category; count: number }) {
  const color = COLORS[c.sort_order % COLORS.length];
  return (
    <Link to="/category/$id" params={{ id: c.id }} className="group">
      <Card className="h-full p-5 transition hover:-translate-y-0.5 hover:border-brand hover:shadow-md">
        <div className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl ${color}`}>
          <CategoryIcon name={c.icon} className="h-6 w-6" />
        </div>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-semibold group-hover:text-brand">{c.name}</h3>
            {c.description && (
              <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{c.description}</p>
            )}
          </div>
          <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-brand" />
        </div>
        <div className="mt-4 text-xs text-muted-foreground">{count} คู่มือ</div>
      </Card>
    </Link>
  );
}
