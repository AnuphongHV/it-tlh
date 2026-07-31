import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Download, ExternalLink } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { getSignedUrl, formatFileSize } from "@/lib/guides-api";

export const Route = createFileRoute("/guide/$id")({
  head: () => ({
    meta: [
      { title: "คู่มือ — ศูนย์รวมการแก้ปัญหา IT" },
      { name: "description", content: "อ่านคู่มือแก้ปัญหา IT" },
      { property: "og:title", content: "คู่มือแก้ปัญหา IT" },
      { property: "og:description", content: "คู่มือแก้ปัญหา IT แบบ Step-by-Step" },
    ],
  }),
  ssr: false,
  component: GuidePage,
});

function GuidePage() {
  const { id } = Route.useParams();

  const guide = useQuery({
    queryKey: ["guide", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("guides").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const signed = useQuery({
    queryKey: ["signed", guide.data?.storage_path],
    queryFn: () => getSignedUrl(guide.data!.storage_path, 60 * 60),
    enabled: !!guide.data?.storage_path,
  });

  const category = useQuery({
    queryKey: ["category", guide.data?.category_id],
    queryFn: async () => {
      const { data } = await supabase.from("categories").select("*").eq("id", guide.data!.category_id).maybeSingle();
      return data;
    },
    enabled: !!guide.data?.category_id,
  });

  if (guide.isLoading) {
    return <div className="mx-auto max-w-5xl px-4 py-8 text-muted-foreground">กำลังโหลด…</div>;
  }
  if (!guide.data) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8">
        <Card className="p-8 text-center">
          <p className="text-muted-foreground">ไม่พบคู่มือนี้</p>
          <Button asChild className="mt-4">
            <Link to="/">กลับหน้าแรก</Link>
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm">
          {category.data ? (
            <Link to="/category/$id" params={{ id: category.data.id }}>
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              กลับหมวด {category.data.name}
            </Link>
          ) : (
            <Link to="/">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              กลับหน้าแรก
            </Link>
          )}
        </Button>
        <div className="flex gap-2">
          {signed.data && (
            <>
              <Button asChild variant="outline" size="sm">
                <a href={signed.data} target="_blank" rel="noreferrer">
                  <ExternalLink className="mr-1.5 h-4 w-4" />
                  เปิดในแท็บใหม่
                </a>
              </Button>
              <Button asChild size="sm">
                <a href={signed.data} download={guide.data.original_filename ?? "guide.pdf"}>
                  <Download className="mr-1.5 h-4 w-4" />
                  ดาวน์โหลด
                </a>
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="mb-4">
        <h1 className="text-xl font-semibold sm:text-2xl">{guide.data.title}</h1>
        {guide.data.description && (
          <p className="mt-1 text-sm text-muted-foreground">{guide.data.description}</p>
        )}
        <p className="mt-1 text-xs text-muted-foreground">
          PDF · {formatFileSize(guide.data.file_size)}
        </p>
      </div>

      <Card className="overflow-hidden p-0">
        {signed.data ? (
          <iframe
            src={signed.data}
            title={guide.data.title}
            className="h-[80vh] w-full border-0"
          />
        ) : (
          <div className="flex h-[60vh] items-center justify-center text-muted-foreground">
            กำลังเตรียมไฟล์…
          </div>
        )}
      </Card>
    </div>
  );
}
