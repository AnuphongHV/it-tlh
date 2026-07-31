import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, FileText, Upload } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { fetchCategories, fetchGuides, formatFileSize } from "@/lib/guides-api";
import { CategoryIcon } from "@/lib/icons";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/category/$id")({
  head: () => ({
    meta: [
      { title: "หมวดหมู่คู่มือ — ศูนย์รวมการแก้ปัญหา IT" },
      { name: "description", content: "คู่มือแก้ปัญหา IT ในหมวดหมู่ที่เลือก" },
      { property: "og:title", content: "หมวดหมู่คู่มือ" },
      { property: "og:description", content: "คู่มือแก้ปัญหา IT ในหมวดหมู่ที่เลือก" },
    ],
  }),
  component: CategoryPage,
});

function CategoryPage() {
  const { id } = Route.useParams();
  const { isAdmin } = useAuth();
  const cats = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const guides = useQuery({ queryKey: ["guides"], queryFn: fetchGuides });

  const category = cats.data?.find((c) => c.id === id);
  const list = (guides.data ?? []).filter((g) => g.category_id === id);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <Button asChild variant="ghost" size="sm" className="mb-4">
        <Link to="/">
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          กลับหน้าแรก
        </Link>
      </Button>

      {category && (
        <div className="mb-8 flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <CategoryIcon name={category.icon} className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">{category.name}</h1>
            {category.description && (
              <p className="mt-1 text-muted-foreground">{category.description}</p>
            )}
          </div>
        </div>
      )}

      {list.length === 0 ? (
        <Card className="p-12 text-center">
          <FileText className="mx-auto mb-3 h-10 w-10 text-muted-foreground/60" />
          <h3 className="mb-1 font-medium">ยังไม่มีคู่มือในหมวดนี้</h3>
          <p className="text-sm text-muted-foreground">
            คู่มือจะปรากฏที่นี่เมื่อแอดมินอัปโหลด
          </p>
          {isAdmin && (
            <Button asChild className="mt-4">
              <Link to="/admin">
                <Upload className="mr-1.5 h-4 w-4" />
                อัปโหลดคู่มือ
              </Link>
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {list.map((g) => (
            <Link key={g.id} to="/guide/$id" params={{ id: g.id }} className="group">
              <Card className="h-full p-4 transition hover:border-brand hover:shadow-md">
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-brand-soft p-2.5 text-brand">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-medium group-hover:text-brand">{g.title}</h3>
                    {g.description && (
                      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{g.description}</p>
                    )}
                    <p className="mt-2 text-xs text-muted-foreground">
                      PDF · {formatFileSize(g.file_size)}
                    </p>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
