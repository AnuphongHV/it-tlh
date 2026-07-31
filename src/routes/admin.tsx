import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useRef, type DragEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Plus, Trash2, Pencil, Upload, ArrowUp, ArrowDown, Loader2, FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { fetchCategories, fetchGuides, formatFileSize, type Category, type Guide } from "@/lib/guides-api";
import { availableIcons, CategoryIcon } from "@/lib/icons";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "จัดการระบบ — ศูนย์รวมการแก้ปัญหา IT" },
      { name: "description", content: "หน้าจัดการหมวดหมู่และคู่มือสำหรับแอดมิน" },
      { property: "og:title", content: "จัดการระบบ" },
      { property: "og:description", content: "จัดการหมวดหมู่และคู่มือ" },
    ],
  }),
  ssr: false,
  component: AdminPage,
});

function AdminPage() {
  const { session, isAdmin, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !session) navigate({ to: "/auth" });
  }, [loading, session, navigate]);

  if (loading) {
    return <div className="mx-auto max-w-5xl px-4 py-8 text-muted-foreground">กำลังโหลด…</div>;
  }
  if (!session) return null;
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <Card className="p-8">
          <h1 className="mb-2 text-lg font-semibold">ไม่มีสิทธิ์เข้าถึง</h1>
          <p className="text-sm text-muted-foreground">
            บัญชีของคุณยังไม่ใช่แอดมิน โปรดตั้งค่า <code className="font-mono">is_admin = true</code> ในตาราง profiles
          </p>
        </Card>
      </div>
    );
  }

  return <AdminBody />;
}

function AdminBody() {
  const qc = useQueryClient();
  const cats = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const guides = useQuery({ queryKey: ["guides"], queryFn: fetchGuides });

  const [selectedCat, setSelectedCat] = useState<string | null>(null);
  const [catDialog, setCatDialog] = useState<{ open: boolean; edit: Category | null }>({ open: false, edit: null });
  const [guideDialog, setGuideDialog] = useState<{ open: boolean; edit: Guide | null; categoryId?: string }>({ open: false, edit: null });
  const [confirmDel, setConfirmDel] = useState<{ type: "cat" | "guide"; id: string; name: string } | null>(null);

  const currentCat = cats.data?.find((c) => c.id === selectedCat) ?? cats.data?.[0];
  const list = (guides.data ?? []).filter((g) => g.category_id === currentCat?.id);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["categories"] });
    qc.invalidateQueries({ queryKey: ["guides"] });
  };

  const moveCategory = async (c: Category, dir: -1 | 1) => {
    const sorted = [...(cats.data ?? [])];
    const idx = sorted.findIndex((x) => x.id === c.id);
    const swap = sorted[idx + dir];
    if (!swap) return;
    const { error: e1 } = await supabase.from("categories").update({ sort_order: swap.sort_order }).eq("id", c.id);
    const { error: e2 } = await supabase.from("categories").update({ sort_order: c.sort_order }).eq("id", swap.id);
    if (e1 || e2) {
      toast.error("จัดลำดับไม่สำเร็จ");
      return;
    }
    refresh();
  };

  const handleDelete = async () => {
    if (!confirmDel) return;
    if (confirmDel.type === "cat") {
      const catGuides = (guides.data ?? []).filter((g) => g.category_id === confirmDel.id);
      if (catGuides.length > 0) {
        await supabase.storage.from("guides").remove(catGuides.map((g) => g.storage_path));
      }
      const { error } = await supabase.from("categories").delete().eq("id", confirmDel.id);
      if (error) toast.error(error.message);
      else toast.success("ลบหมวดหมู่แล้ว");
    } else {
      const g = (guides.data ?? []).find((x) => x.id === confirmDel.id);
      if (g) await supabase.storage.from("guides").remove([g.storage_path]);
      const { error } = await supabase.from("guides").delete().eq("id", confirmDel.id);
      if (error) toast.error(error.message);
      else toast.success("ลบคู่มือแล้ว");
    }
    setConfirmDel(null);
    refresh();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">จัดการระบบ</h1>
          <p className="text-sm text-muted-foreground">จัดการหมวดหมู่และคู่มือ PDF</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* Categories sidebar */}
        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">หมวดหมู่</h2>
            <Button size="sm" variant="outline" onClick={() => setCatDialog({ open: true, edit: null })}>
              <Plus className="mr-1 h-4 w-4" /> เพิ่ม
            </Button>
          </div>
          <div className="space-y-1">
            {(cats.data ?? []).map((c, i) => {
              const active = currentCat?.id === c.id;
              return (
                <div
                  key={c.id}
                  className={`flex items-center gap-2 rounded-md p-2 ${active ? "bg-accent" : "hover:bg-accent/50"}`}
                >
                  <button
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    onClick={() => setSelectedCat(c.id)}
                  >
                    <CategoryIcon name={c.icon} className="h-4 w-4 shrink-0 text-brand" />
                    <span className="truncate text-sm">{c.name}</span>
                  </button>
                  <div className="flex opacity-70">
                    <Button size="icon" variant="ghost" className="h-7 w-7" disabled={i === 0} onClick={() => moveCategory(c, -1)}>
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7" disabled={i === (cats.data?.length ?? 0) - 1} onClick={() => moveCategory(c, 1)}>
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setCatDialog({ open: true, edit: c })}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-destructive"
                      onClick={() => setConfirmDel({ type: "cat", id: c.id, name: c.name })}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Guides panel */}
        <Card className="p-4">
          {currentCat ? (
            <>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-semibold">คู่มือใน "{currentCat.name}"</h2>
                  <p className="text-xs text-muted-foreground">{list.length} รายการ</p>
                </div>
                <Button size="sm" onClick={() => setGuideDialog({ open: true, edit: null, categoryId: currentCat.id })}>
                  <Upload className="mr-1 h-4 w-4" /> อัปโหลดคู่มือ
                </Button>
              </div>
              {list.length === 0 ? (
                <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                  ยังไม่มีคู่มือ กดปุ่ม "อัปโหลดคู่มือ" เพื่อเพิ่ม
                </div>
              ) : (
                <div className="space-y-2">
                  {list.map((g) => (
                    <div key={g.id} className="flex items-center gap-3 rounded-lg border p-3">
                      <div className="rounded-md bg-brand-soft p-2 text-brand">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{g.title}</div>
                        {g.description && (
                          <div className="truncate text-xs text-muted-foreground">{g.description}</div>
                        )}
                        <div className="text-xs text-muted-foreground">
                          {g.original_filename} · {formatFileSize(g.file_size)}
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button size="icon" variant="ghost" onClick={() => setGuideDialog({ open: true, edit: g, categoryId: g.category_id })}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="text-destructive"
                          onClick={() => setConfirmDel({ type: "guide", id: g.id, name: g.title })}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="p-8 text-center text-muted-foreground">เลือกหมวดหมู่จากด้านซ้าย</div>
          )}
        </Card>
      </div>

      <CategoryDialog
        open={catDialog.open}
        edit={catDialog.edit}
        onClose={() => setCatDialog({ open: false, edit: null })}
        maxSort={(cats.data ?? []).reduce((m, c) => Math.max(m, c.sort_order), 0)}
        onSaved={refresh}
      />
      <GuideDialog
        open={guideDialog.open}
        edit={guideDialog.edit}
        categoryId={guideDialog.categoryId}
        onClose={() => setGuideDialog({ open: false, edit: null })}
        onSaved={refresh}
      />
      <AlertDialog open={!!confirmDel} onOpenChange={(o) => !o && setConfirmDel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ยืนยันการลบ</AlertDialogTitle>
            <AlertDialogDescription>
              ต้องการลบ "{confirmDel?.name}" ใช่หรือไม่? การกระทำนี้ย้อนกลับไม่ได้
              {confirmDel?.type === "cat" && " (คู่มือทั้งหมดในหมวดจะถูกลบด้วย)"}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ยกเลิก</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              ลบ
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function CategoryDialog({
  open, edit, onClose, onSaved, maxSort,
}: {
  open: boolean; edit: Category | null; onClose: () => void; onSaved: () => void; maxSort: number;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("circle-help");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(edit?.name ?? "");
      setDescription(edit?.description ?? "");
      setIcon(edit?.icon ?? "circle-help");
    }
  }, [open, edit]);

  const save = async () => {
    if (!name.trim()) return;
    setSaving(true);
    if (edit) {
      const { error } = await supabase
        .from("categories")
        .update({ name, description, icon })
        .eq("id", edit.id);
      if (error) toast.error(error.message);
      else toast.success("บันทึกแล้ว");
    } else {
      const { error } = await supabase
        .from("categories")
        .insert({ name, description, icon, sort_order: maxSort + 1 });
      if (error) toast.error(error.message);
      else toast.success("เพิ่มหมวดหมู่แล้ว");
    }
    setSaving(false);
    onSaved();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{edit ? "แก้ไขหมวดหมู่" : "เพิ่มหมวดหมู่ใหม่"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>ชื่อหมวดหมู่</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="เช่น เครื่องปริ้น" />
          </div>
          <div className="space-y-1.5">
            <Label>คำอธิบาย</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
          </div>
          <div className="space-y-1.5">
            <Label>ไอคอน</Label>
            <Select value={icon} onValueChange={setIcon}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {availableIcons.map((n) => (
                  <SelectItem key={n} value={n}>
                    <div className="flex items-center gap-2">
                      <CategoryIcon name={n} className="h-4 w-4" />
                      <span>{n}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>ยกเลิก</Button>
          <Button onClick={save} disabled={saving || !name.trim()}>
            {saving && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
            บันทึก
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function GuideDialog({
  open, edit, categoryId, onClose, onSaved,
}: {
  open: boolean; edit: Guide | null; categoryId?: string; onClose: () => void; onSaved: () => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTitle(edit?.title ?? "");
      setDescription(edit?.description ?? "");
      setFile(null);
    }
  }, [open, edit]);

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f && f.type === "application/pdf") setFile(f);
    else if (f) toast.error("รองรับเฉพาะไฟล์ PDF");
  };

  const save = async () => {
    if (!title.trim() || (!edit && !file) || !categoryId) return;
    setSaving(true);

    try {
      if (edit) {
        // Edit meta only (file replacement optional)
        const patch: Partial<Guide> = { title, description };
        if (file) {
          const { data: userRes } = await supabase.auth.getUser();
          const path = `${edit.category_id}/${crypto.randomUUID()}.pdf`;
          const { error: upErr } = await supabase.storage.from("guides").upload(path, file, { contentType: "application/pdf" });
          if (upErr) throw upErr;
          await supabase.storage.from("guides").remove([edit.storage_path]);
          Object.assign(patch, {
            storage_path: path,
            file_size: file.size,
            original_filename: file.name,
            uploaded_by: userRes.user?.id,
          });
        }
        const { error } = await supabase.from("guides").update(patch).eq("id", edit.id);
        if (error) throw error;
        toast.success("บันทึกแล้ว");
      } else {
        const { data: userRes } = await supabase.auth.getUser();
        const path = `${categoryId}/${crypto.randomUUID()}.pdf`;
        const { error: upErr } = await supabase.storage.from("guides").upload(path, file!, { contentType: "application/pdf" });
        if (upErr) throw upErr;
        const { error: insErr } = await supabase.from("guides").insert({
          category_id: categoryId,
          title,
          description,
          storage_path: path,
          file_size: file!.size,
          original_filename: file!.name,
          uploaded_by: userRes.user?.id,
        });
        if (insErr) {
          await supabase.storage.from("guides").remove([path]);
          throw insErr;
        }
        toast.success("อัปโหลดคู่มือแล้ว");
      }
      onSaved();
      onClose();
    } catch (e: any) {
      toast.error(e.message ?? "เกิดข้อผิดพลาด");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{edit ? "แก้ไขคู่มือ" : "อัปโหลดคู่มือ PDF"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>ชื่อคู่มือ</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="เช่น วิธีติดตั้งไดรเวอร์ปริ้นเตอร์" />
          </div>
          <div className="space-y-1.5">
            <Label>คำอธิบาย</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
          </div>
          <div className="space-y-1.5">
            <Label>ไฟล์ PDF {edit && <span className="text-xs text-muted-foreground">(เว้นว่าง = ใช้ไฟล์เดิม)</span>}</Label>
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              onClick={() => inputRef.current?.click()}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 text-center transition ${dragOver ? "border-brand bg-brand-soft" : "border-border hover:border-brand/60"}`}
            >
              <Upload className="mb-2 h-6 w-6 text-muted-foreground" />
              {file ? (
                <div className="text-sm">
                  <div className="font-medium">{file.name}</div>
                  <div className="text-xs text-muted-foreground">{formatFileSize(file.size)}</div>
                </div>
              ) : edit ? (
                <div className="text-sm text-muted-foreground">
                  ไฟล์ปัจจุบัน: {edit.original_filename}
                  <div className="text-xs">ลากไฟล์ใหม่มาวางเพื่อแทนที่</div>
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">
                  ลากไฟล์ PDF มาวาง หรือคลิกเพื่อเลือกไฟล์
                </div>
              )}
              <input
                ref={inputRef}
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) setFile(f);
                }}
              />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>ยกเลิก</Button>
          <Button onClick={save} disabled={saving || !title.trim() || (!edit && !file)}>
            {saving && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
            {edit ? "บันทึก" : "อัปโหลด"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
