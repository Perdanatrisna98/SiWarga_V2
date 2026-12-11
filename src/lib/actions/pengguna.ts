"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { requireSession } from "@/lib/auth";
import { pool } from "@/lib/db";
import { isRole, type Role } from "@/lib/roles";
import { parseWargaForm } from "@/lib/warga-validation";
import type { WargaInput } from "@/lib/warga-types";

export type PenggunaFormState = {
  error?: string;
};

export async function createBasicPenggunaAction(
  _prevState: PenggunaFormState,
  formData: FormData,
): Promise<PenggunaFormState> {
  const session = await ensureAdmin();
  const name = text(formData, "name").replace(/\s+/g, " ");
  const email = text(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const role = text(formData, "role").toLowerCase();

  if (name.length < 3 || name.length > 100) {
    return { error: "Nama lengkap harus terdiri dari 3 sampai 100 karakter." };
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 150) {
    return { error: "Email tidak valid atau lebih dari 150 karakter." };
  }
  if (password.length < 6 || password.length > 72) {
    return { error: "Password harus terdiri dari 6 sampai 72 karakter." };
  }
  if (!isRole(role)) return { error: "Role pengguna wajib dipilih." };

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    await pool.execute<ResultSetHeader>(
      `INSERT INTO users (name, email, password, role, rw, rt)
       VALUES (?, ?, ?, ?, NULL, NULL)`,
      [name, email, passwordHash, role],
    );
  } catch (error) {
    if (isDuplicateEntry(error)) return { error: "Email sudah digunakan akun lain." };
    console.error("Gagal membuat akun pengguna:", error);
    return { error: "Akun gagal dibuat. Silakan coba lagi." };
  }

  refreshPenggunaPaths();
  redirect(`/dashboard/${session.role}/pengguna?notice=created`);
}

type ParsedPengguna = {
  name: string;
  email: string;
  role: Role;
  rw: string | null;
  rt: string | null;
  password: string | null;
  wargaNik: string | null;
  profile: WargaInput | null;
};

type WargaLinkRow = RowDataPacket & {
  id: number;
  name: string;
  user_id: number | null;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RT_RW_PATTERN = /^\d{1,3}$/;
const NIK_PATTERN = /^\d{16}$/;

function text(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function isDuplicateEntry(error: unknown): boolean {
  return (error as { code?: string }).code === "ER_DUP_ENTRY";
}

function parsePenggunaForm(
  formData: FormData,
  mode: "create" | "edit",
): { data: ParsedPengguna } | { error: string } {
  const name = text(formData, "name").replace(/\s+/g, " ");
  const email = text(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const roleInput = text(formData, "role").toLowerCase();
  const rawRw = text(formData, "rw");
  const rawRt = text(formData, "rt");
  const rawWargaNik = text(formData, "warga_nik");

  if (name.length < 3) {
    return { error: "Nama lengkap minimal 3 karakter." };
  }

  if (name.length > 100) {
    return { error: "Nama lengkap maksimal 100 karakter." };
  }

  if (!EMAIL_PATTERN.test(email)) {
    return { error: "Format email tidak valid." };
  }

  if (email.length > 150) {
    return { error: "Email maksimal 150 karakter." };
  }

  if (mode === "create" && password.length < 6) {
    return { error: "Password minimal 6 karakter." };
  }

  if (mode === "edit" && password.length > 0 && password.length < 6) {
    return { error: "Password baru minimal 6 karakter." };
  }

  if (password.length > 72) {
    return { error: "Password maksimal 72 karakter." };
  }

  if (!isRole(roleInput)) {
    return { error: "Role pengguna wajib dipilih." };
  }

  let rw = rawRw || null;
  let rt = rawRt || null;

  if (roleInput === "admin") {
    rw = null;
    rt = null;
  } else {
    if (rw && !RT_RW_PATTERN.test(rw)) {
      return { error: "RW harus berupa 1-3 angka." };
    }

    if (rt && !RT_RW_PATTERN.test(rt)) {
      return { error: "RT harus berupa 1-3 angka." };
    }

    if (roleInput === "rw") {
      if (!rw) {
        return { error: "RW wajib diisi untuk akun Pengurus RW." };
      }
      rt = null;
    }

    if (roleInput === "rt") {
      if (!rw) {
        return { error: "RW wajib diisi untuk akun Pengurus RT." };
      }
      if (!rt) {
        return { error: "RT wajib diisi untuk akun Pengurus RT." };
      }
    }

    if (roleInput === "warga" && rt && !rw) {
      return { error: "RW wajib diisi jika RT diisi." };
    }
  }

  // Samakan format dengan data warga: 1 -> 001.
  if (rw) rw = rw.padStart(3, "0");
  if (rt) rt = rt.padStart(3, "0");

  const wargaNik = roleInput === "warga" ? rawWargaNik || null : null;

  if (wargaNik && !NIK_PATTERN.test(wargaNik)) {
    return { error: "NIK data warga harus terdiri dari 16 angka." };
  }

  let profile: WargaInput | null = null;
  if (roleInput === "rt" || roleInput === "rw") {
    const profileFields: Record<string, string> = {
      nik: "profile_nik", kk: "profile_kk", name: "profile_name",
      gender: "profile_gender", birth_place: "profile_birth_place",
      birth_date: "profile_birth_date", religion: "profile_religion",
      marital_status: "profile_marital_status", education: "profile_education",
      occupation: "profile_occupation", phone: "profile_phone",
      address: "profile_address",
    };
    const hasProfileData = Object.values(profileFields).some((field) => text(formData, field));
    if (hasProfileData) {
      const profileForm = new FormData();
      for (const [key, field] of Object.entries(profileFields)) {
        profileForm.set(key, text(formData, field));
      }
      const gender = text(formData, "profile_gender");
      profileForm.set("family_relation", gender === "L" ? "kepala-keluarga" : "istri");
      profileForm.set("rt", rt ?? "000");
      profileForm.set("rw", rw ?? "");
      profileForm.set("status", "aktif");
      const parsedProfile = parseWargaForm(profileForm);
      if ("error" in parsedProfile) return { error: `Profil pengurus: ${parsedProfile.error}` };
      profile = parsedProfile.data;
    }
  }

  return {
    data: {
      name,
      email,
      role: roleInput,
      rw,
      rt,
      password: password.length > 0 ? password : null,
      wargaNik,
      profile,
    },
  };
}

async function ensureAdmin() {
  const session = await requireSession();

  if (session.role !== "admin") {
    redirect(`/dashboard/${session.role}`);
  }

  return session;
}

function refreshPenggunaPaths() {
  // Invalidasi seluruh dashboard agar perubahan wilayah akun langsung
  // tercermin di Data Warga dan halaman role RT/RW.
  revalidatePath("/dashboard", "layout");
}

async function findWargaForLink(nik: string, userId: number | null) {
  const [rows] = await pool.execute<WargaLinkRow[]>(
    "SELECT id, name, user_id FROM warga WHERE nik = ? LIMIT 1",
    [nik],
  );

  const warga = rows[0];

  if (!warga) {
    return { error: "NIK data warga tidak ditemukan." } as const;
  }

  if (warga.user_id && warga.user_id !== userId) {
    return {
      error: "NIK data warga sudah tertaut ke akun pengguna lain.",
    } as const;
  }

  return { warga } as const;
}

async function linkWargaToUser(
  userId: number,
  warga: WargaLinkRow,
  rw: string | null,
  rt: string | null,
) {
  // Satu akun hanya boleh tertaut ke satu data warga.
  await pool.execute<ResultSetHeader>(
    "UPDATE warga SET user_id = NULL, edit_requested_at = NULL, edit_approved_at = NULL WHERE user_id = ? AND id <> ?",
    [userId, warga.id],
  );

  await pool.execute<ResultSetHeader>(
    `UPDATE warga SET
       user_id = ?,
       rw = COALESCE(?, rw),
       rt = COALESCE(?, rt)
     WHERE id = ?`,
    [userId, rw, rt, warga.id],
  );
}

async function savePengurusProfile(userId: number, data: WargaInput) {
  const [linkedRows] = await pool.execute<(RowDataPacket & { id: number })[]>(
    "SELECT id FROM warga WHERE user_id = ? LIMIT 1", [userId],
  );
  const [nikRows] = await pool.execute<(RowDataPacket & { id: number; user_id: number | null })[]>(
    "SELECT id, user_id FROM warga WHERE nik = ? LIMIT 1", [data.nik],
  );
  const existing = linkedRows[0] ?? nikRows[0];
  if (nikRows[0]?.user_id && Number(nikRows[0].user_id) !== userId) {
    throw new Error("NIK sudah tertaut ke akun pengguna lain.");
  }
  if (linkedRows[0] && nikRows[0] && linkedRows[0].id !== nikRows[0].id) {
    throw new Error("NIK sudah tercatat pada data warga lain.");
  }
  const fields = [data.nik, data.kk, data.name, data.gender, data.birth_place,
    data.birth_date, data.religion, data.marital_status, data.education,
    data.occupation, data.family_relation, data.phone, data.address,
    data.rt, data.rw];
  if (existing) {
    await pool.execute<ResultSetHeader>(
      `UPDATE warga SET nik=?, kk=?, name=?, gender=?, birth_place=?, birth_date=?,
       religion=?, marital_status=?, education=?, occupation=?, family_relation=?,
       phone=?, address=?, rt=?, rw=?, status='aktif', user_id=?,
       edit_requested_at=NULL, edit_approved_at=NULL
       WHERE id=?`,
      [...fields, userId, existing.id],
    );
  } else {
    await pool.execute<ResultSetHeader>(
      `INSERT INTO warga (nik, kk, name, gender, birth_place, birth_date, religion,
       marital_status, education, occupation, family_relation, phone, address, rt, rw,
       status, user_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'aktif', ?)`,
      [...fields, userId],
    );
  }
}

export async function createPenggunaAction(
  _prevState: PenggunaFormState,
  formData: FormData,
): Promise<PenggunaFormState> {
  const session = await ensureAdmin();
  const parsed = parsePenggunaForm(formData, "create");

  if ("error" in parsed) {
    return { error: parsed.error };
  }

  const data = parsed.data;

  if (data.role !== "rt" && data.role !== "rw") {
    return { error: "Manajemen ini hanya untuk akun pengurus RT atau RW. Kelola data warga melalui menu Data Warga." };
  }
  let newUserId: number | null = null;

  try {
    let linkWarga: WargaLinkRow | null = null;

    if (data.role === "warga" && data.wargaNik) {
      const linkResult = await findWargaForLink(data.wargaNik, null);

      if ("error" in linkResult) {
        return { error: linkResult.error };
      }

      linkWarga = linkResult.warga;
    }

    const passwordHash = await bcrypt.hash(data.password ?? "", 10);

    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO users (name, email, password, role, rw, rt)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [data.name, data.email, passwordHash, data.role, data.rw, data.rt],
    );

    newUserId = result.insertId;

    if (linkWarga && newUserId) {
      await linkWargaToUser(newUserId, linkWarga, data.rw, data.rt);
    }
    if (data.profile && newUserId) await savePengurusProfile(newUserId, data.profile);
  } catch (error) {
    if (newUserId) {
      try {
        await pool.execute<ResultSetHeader>(
          "UPDATE warga SET user_id = NULL, edit_requested_at = NULL, edit_approved_at = NULL WHERE user_id = ?",
          [newUserId],
        );
        await pool.execute<ResultSetHeader>(
          "DELETE FROM users WHERE id = ?",
          [newUserId],
        );
      } catch (rollbackError) {
        console.error("Gagal membatalkan pembuatan pengguna:", rollbackError);
      }
    }

    if (isDuplicateEntry(error)) {
      return { error: data.profile ? "Email atau NIK profil sudah terdaftar. Periksa kembali data pengurus." : "Email sudah terdaftar. Gunakan email lain." };
    }

    if (error instanceof Error && error.message.startsWith("NIK ")) return { error: error.message };

    console.error("Gagal menambahkan pengguna:", error);
    return {
      error: "Gagal menambahkan pengguna. Silakan coba beberapa saat lagi.",
    };
  }

  refreshPenggunaPaths();
  redirect(`/dashboard/${session.role}/${data.role}?notice=created`);
}

export async function updatePenggunaAction(
  _prevState: PenggunaFormState,
  formData: FormData,
): Promise<PenggunaFormState> {
  const session = await ensureAdmin();
  const id = Number(formData.get("id"));

  if (!Number.isInteger(id) || id <= 0) {
    return { error: "Data pengguna tidak valid." };
  }

  const parsed = parsePenggunaForm(formData, "edit");

  if ("error" in parsed) {
    return { error: parsed.error };
  }

  const data = parsed.data;

  try {
    const [existingRows] = await pool.execute<
      (RowDataPacket & { id: number; role: string })[]
    >("SELECT id, role FROM users WHERE id = ? LIMIT 1", [id]);

    const existing = existingRows[0];

    if (!existing) {
      return { error: "Data pengguna tidak ditemukan." };
    }

    if (data.profile) {
      const [profileOwnerRows] = await pool.execute<(RowDataPacket & { user_id: number | null })[]>(
        "SELECT user_id FROM warga WHERE nik = ? LIMIT 1", [data.profile.nik],
      );
      if (profileOwnerRows[0]?.user_id && Number(profileOwnerRows[0].user_id) !== id) {
        return { error: "NIK profil sudah tertaut ke akun pengguna lain." };
      }
      const [currentProfileRows] = await pool.execute<(RowDataPacket & { id: number })[]>(
        "SELECT id FROM warga WHERE user_id = ? LIMIT 1", [id],
      );
      const [nikProfileRows] = await pool.execute<(RowDataPacket & { id: number })[]>(
        "SELECT id FROM warga WHERE nik = ? LIMIT 1", [data.profile.nik],
      );
      if (currentProfileRows[0] && nikProfileRows[0] && currentProfileRows[0].id !== nikProfileRows[0].id) {
        return { error: "NIK sudah tercatat pada data warga lain." };
      }
    }

    if (existing.role === "admin" && data.role !== "admin") {
      const [adminRows] = await pool.execute<
        (RowDataPacket & { total: number | string })[]
      >("SELECT COUNT(*) AS total FROM users WHERE role = 'admin'");

      if (Number(adminRows[0]?.total ?? 0) <= 1) {
        return {
          error: "Akun admin terakhir tidak dapat diubah menjadi role lain.",
        };
      }
    }

    let linkWarga: WargaLinkRow | null = null;

    if (data.role === "warga" && data.wargaNik) {
      const linkResult = await findWargaForLink(data.wargaNik, id);

      if ("error" in linkResult) {
        return { error: linkResult.error };
      }

      linkWarga = linkResult.warga;
    }

    if (data.password) {
      const passwordHash = await bcrypt.hash(data.password, 10);

      await pool.execute<ResultSetHeader>(
        `UPDATE users SET
           name = ?, email = ?, password = ?, role = ?, rw = ?, rt = ?
         WHERE id = ?`,
        [
          data.name,
          data.email,
          passwordHash,
          data.role,
          data.rw,
          data.rt,
          id,
        ],
      );
    } else {
      await pool.execute<ResultSetHeader>(
        `UPDATE users SET
           name = ?, email = ?, role = ?, rw = ?, rt = ?
         WHERE id = ?`,
        [data.name, data.email, data.role, data.rw, data.rt, id],
      );
    }

    if (data.profile) await savePengurusProfile(id, data.profile);

    // Sinkronkan wilayah akun warga dengan data warga yang tertaut agar
    // warga tidak muncul di RT/RW yang salah.
    if (data.role === "warga") {
      if (linkWarga) {
        await linkWargaToUser(id, linkWarga, data.rw, data.rt);
      } else {
        await pool.execute<ResultSetHeader>(
          `UPDATE warga SET
             rw = COALESCE(?, rw),
             rt = COALESCE(?, rt)
           WHERE user_id = ?`,
          [data.rw, data.rt, id],
        );
      }
    } else if (existing.role === "warga") {
      await pool.execute<ResultSetHeader>(
        "UPDATE warga SET user_id = NULL, edit_requested_at = NULL, edit_approved_at = NULL WHERE user_id = ?",
        [id],
      );
    }

  } catch (error) {
    if (isDuplicateEntry(error)) {
      return { error: data.profile ? "Email atau NIK profil sudah digunakan oleh pengguna lain." : "Email sudah digunakan oleh pengguna lain." };
    }

    if (error instanceof Error && error.message.startsWith("NIK ")) return { error: error.message };

    console.error("Gagal memperbarui pengguna:", error);
    return {
      error: "Gagal memperbarui pengguna. Silakan coba beberapa saat lagi.",
    };
  }

  refreshPenggunaPaths();
  const destination = data.role === "rt" || data.role === "rw" ? data.role : "pengguna";
  redirect(`/dashboard/${session.role}/${destination}?notice=updated`);
}

export async function deletePenggunaAction(formData: FormData): Promise<void> {
  const session = await ensureAdmin();
  const id = Number(formData.get("id"));
  let notice = "deleted";
  let category: "rt" | "rw" = "rt";

  if (!Number.isInteger(id) || id <= 0) {
    notice = "delete-error";
  } else if (id === session.id) {
    notice = "self-error";
  } else {
    try {
      const [rows] = await pool.execute<
        (RowDataPacket & { role: string })[]
      >("SELECT role FROM users WHERE id = ? LIMIT 1", [id]);

      const target = rows[0];
      if (target?.role === "rw") category = "rw";
      if (!target) {
        notice = "delete-error";
      } else {
        if (target.role === "admin") {
          const [adminRows] = await pool.execute<
            (RowDataPacket & { total: number | string })[]
          >("SELECT COUNT(*) AS total FROM users WHERE role = 'admin'");

          if (Number(adminRows[0]?.total ?? 0) <= 1) {
            notice = "last-admin";
          }
        }

        if (notice === "deleted") {
          if (target.role === "warga" && text(formData, "delete_warga") === "1") {
            await pool.execute<ResultSetHeader>(
              "DELETE FROM warga WHERE user_id = ?",
              [id],
            );
          } else {
            await pool.execute<ResultSetHeader>(
              "UPDATE warga SET user_id = NULL, edit_requested_at = NULL, edit_approved_at = NULL WHERE user_id = ?",
              [id],
            );
          }
          await pool.execute<ResultSetHeader>(
            "DELETE FROM users WHERE id = ?",
            [id],
          );
        }
      }
    } catch (error) {
      console.error("Gagal menghapus pengguna:", error);
      notice = "delete-error";
    }
  }

  refreshPenggunaPaths();
  const returnTo = text(formData, "return_to");
  const destination = returnTo === "users"
    ? "pengguna"
    : returnTo === "rt" || returnTo === "rw"
      ? returnTo
      : category;
  redirect(`/dashboard/${session.role}/${destination}?notice=${notice}`);
}
