import { supabase } from "@/integrations/supabase/client";

export type Category = {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  sort_order: number;
};

export type Guide = {
  id: string;
  category_id: string;
  title: string;
  description: string | null;
  storage_path: string;
  file_size: number | null;
  original_filename: string | null;
  created_at: string;
};

export async function fetchCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Category[];
}

export async function fetchGuides(): Promise<Guide[]> {
  const { data, error } = await supabase
    .from("guides")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Guide[];
}

export async function getSignedUrl(path: string, expiresIn = 60 * 60) {
  const { data, error } = await supabase.storage
    .from("guides")
    .createSignedUrl(path, expiresIn, { download: false });
  if (error) throw error;
  return data.signedUrl;
}

export function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes) return "-";
  const mb = bytes / 1024 / 1024;
  if (mb >= 1) return `${mb.toFixed(2)} MB`;
  const kb = bytes / 1024;
  return `${kb.toFixed(0)} KB`;
}
