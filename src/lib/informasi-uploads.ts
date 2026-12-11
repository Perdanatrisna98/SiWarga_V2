import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const IMAGE_DIR = path.join(process.cwd(), "public", "uploads", "informasi");
const IMAGE_URL_PREFIX = "/uploads/informasi/";
const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function saveInformationImage(value: FormDataEntryValue | null) {
  if (!(value instanceof File) || value.size === 0) return { path: null };
  if (value.size > MAX_IMAGE_SIZE) {
    return { error: "Ukuran foto maksimal 5 MB." };
  }
  const extension = EXTENSIONS[value.type];
  if (!extension) {
    return { error: "Foto harus berformat JPG, PNG, atau WEBP." };
  }

  try {
    await mkdir(IMAGE_DIR, { recursive: true });
    const filename = `${randomUUID()}.${extension}`;
    await writeFile(
      path.join(IMAGE_DIR, filename),
      Buffer.from(await value.arrayBuffer()),
    );
    return { path: `${IMAGE_URL_PREFIX}${filename}` };
  } catch (error) {
    console.error("Gagal menyimpan foto informasi:", error);
    return { error: "Foto gagal disimpan. Silakan coba lagi." };
  }
}

export async function deleteInformationImage(imagePath: string | null) {
  if (!imagePath?.startsWith(IMAGE_URL_PREFIX)) return;
  const filename = path.basename(imagePath);
  try {
    await unlink(path.join(IMAGE_DIR, filename));
  } catch {
    // File yang sudah tidak tersedia bisa dilewati.
  }
}
