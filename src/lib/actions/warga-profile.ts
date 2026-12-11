"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { requireSession } from "@/lib/auth";
import { pool } from "@/lib/db";
import { getWargaAccess, isWargaInScope } from "@/lib/warga-access";
import { parseWargaForm } from "@/lib/warga-validation";
import { resolveFamilyHeadId } from "@/lib/warga";
import type { WargaFormState } from "./warga";

function isDuplicateEntry(error: unknown): boolean {
  return (error as { code?: string }).code === "ER_DUP_ENTRY";
}

async function ensureProfileOwner() {
  const session = await requireSession();
  if (session.role !== "warga" && session.role !== "rt" && session.role !== "rw") {
    redirect(`/dashboard/${session.role}`);
  }
  return session;
}

function refreshProfilePaths() {
  revalidatePath("/dashboard/warga/profil");
  revalidatePath("/dashboard/rt/profil");
  revalidatePath("/dashboard/rw/profil");
  revalidatePath("/dashboard/admin/warga");
  revalidatePath("/dashboard/rt/warga");
  revalidatePath("/dashboard/rw/warga");
}

export async function submitWargaProfileAction(
  _prevState: WargaFormState,
  formData: FormData,
): Promise<WargaFormState> {
  const session = await ensureProfileOwner();

  try {
    const [existingUser] = await pool.execute<
      (RowDataPacket & { id: number })[]
    >("SELECT id FROM warga WHERE user_id = ? LIMIT 1", [session.id]);

    if (existingUser.length > 0) {
      return {
        error:
        "Profil Anda sudah pernah dilengkapi. Ajukan persetujuan untuk membuka perubahan.",
      };
    }
  } catch (error) {
    console.error("Gagal memeriksa data warga:", error);
    return {
      error: "Gagal memeriksa data Anda. Silakan coba beberapa saat lagi.",
    };
  }

  // Warga tidak boleh menentukan status kependudukan sendiri.
  formData.set("status", "aktif");
  if (session.role === "rt") {
    if (session.rw) formData.set("rw", session.rw);
    if (session.rt) formData.set("rt", session.rt);
  } else if (session.role === "rw") {
    if (session.rw) formData.set("rw", session.rw);
    formData.set("rt", "000");
  }

  const parsed = parseWargaForm(formData);

  if ("error" in parsed) {
    return { error: parsed.error };
  }

  const data = parsed.data;

  try {
    const [nikRows] = await pool.execute<
      (RowDataPacket & {
        id: number;
        user_id: number | null;
        status: string;
      })[]
    >("SELECT id, user_id, status FROM warga WHERE nik = ? LIMIT 1", [data.nik]);

    const existingNik = nikRows[0];

    const familyHead = await resolveFamilyHeadId({
      familyRelation: data.family_relation,
      familyHeadName: data.family_head_name,
      rt: data.rt,
      rw: data.rw,
      excludeId: existingNik?.id,
    });
    if ("error" in familyHead) return { error: familyHead.error };

    if (existingNik) {
      if (existingNik.user_id && Number(existingNik.user_id) !== session.id) {
        return {
          error:
            "NIK sudah terdaftar pada akun lain. Hubungi RT/RW untuk menautkan data Anda.",
        };
      }

      if (existingNik.status !== "aktif") {
        return {
          error:
            "NIK sudah terdaftar dengan status tidak aktif. Hubungi RT/RW untuk membantu memperbarui data Anda.",
        };
      }

      await pool.execute<ResultSetHeader>(
        `UPDATE warga SET
           nik = ?, kk = ?, name = ?, gender = ?, birth_place = ?, birth_date = ?,
           religion = ?, marital_status = ?, education = ?, occupation = ?,
           family_relation = ?, family_head_id = ?, phone = ?, address = ?, rt = ?, rw = ?,
           user_id = ?, edit_requested_at = NULL, edit_approved_at = NULL
         WHERE id = ?`,
        [
          data.nik,
          data.kk,
          data.name,
          data.gender,
          data.birth_place,
          data.birth_date,
          data.religion,
          data.marital_status,
          data.education,
          data.occupation,
          data.family_relation,
          familyHead.id,
          data.phone,
          data.address,
          data.rt,
          data.rw,
          session.id,
          existingNik.id,
        ],
      );
    } else {
      await pool.execute<ResultSetHeader>(
        `INSERT INTO warga
          (nik, kk, name, gender, birth_place, birth_date, religion,
           marital_status, education, occupation, family_relation, family_head_id, phone,
           address, rt, rw, status, user_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'aktif', ?)`,
        [
          data.nik,
          data.kk,
          data.name,
          data.gender,
          data.birth_place,
          data.birth_date,
          data.religion,
          data.marital_status,
          data.education,
          data.occupation,
          data.family_relation,
          familyHead.id,
          data.phone,
          data.address,
          data.rt,
          data.rw,
          session.id,
        ],
      );
    }

    await pool.execute<ResultSetHeader>(
      "UPDATE users SET rw = ?, rt = ? WHERE id = ?",
      [data.rw, session.role === "rw" ? null : data.rt, session.id],
    );
  } catch (error) {
    if (isDuplicateEntry(error)) {
      return {
        error:
          "Data warga sudah terdaftar. Hubungi RT/RW jika NIK Anda sudah tercatat.",
      };
    }

    console.error("Gagal menyimpan profil warga:", error);
    return {
      error: "Gagal menyimpan data Anda. Silakan coba beberapa saat lagi.",
    };
  }

  refreshProfilePaths();
  redirect("/dashboard/warga/profil?notice=saved");
}

export async function requestWargaEditAction(): Promise<void> {
  const session = await ensureProfileOwner();
  let notice = "requested";

  try {
    const [rows] = await pool.execute<
      (RowDataPacket & { id: number; edit_requested_at: string | null })[]
    >(
      "SELECT id, edit_requested_at FROM warga WHERE user_id = ? LIMIT 1",
      [session.id],
    );

    const warga = rows[0];

    if (!warga) {
      notice = "request-error";
    } else if (!warga.edit_requested_at) {
      await pool.execute<ResultSetHeader>(
        "UPDATE warga SET edit_requested_at = CURRENT_TIMESTAMP WHERE id = ?",
        [warga.id],
      );
    }
  } catch (error) {
    console.error("Gagal mengirim permintaan perubahan:", error);
    notice = "request-error";
  }

  refreshProfilePaths();
  redirect(`/dashboard/${session.role}/profil?notice=${notice}`);
}

export async function approveWargaEditRequestAction(formData: FormData): Promise<void> {
  const session = await requireSession();
  if (session.role !== "admin" && session.role !== "rt" && session.role !== "rw") {
    redirect(`/dashboard/${session.role}`);
  }

  const access = getWargaAccess(session);
  const id = Number(formData.get("id"));
  let notice = "edit-approval-error";

  if (Number.isInteger(id) && id > 0 && !access.blocked) {
    try {
      const [rows] = await pool.execute<(RowDataPacket & {
        id: number; rw: string; rt: string; account_role: string | null;
      })[]>(
        `SELECT w.id, w.rw, w.rt, u.role AS account_role
           FROM warga w LEFT JOIN users u ON u.id = w.user_id
          WHERE w.id = ? AND w.edit_requested_at IS NOT NULL AND w.edit_approved_at IS NULL
          LIMIT 1`,
        [id],
      );
      const warga = rows[0];
      const ownerRole = warga?.account_role ?? "warga";
      const canApproveOwner =
        (ownerRole === "warga" && (session.role === "rt" || session.role === "rw")) ||
        (ownerRole === "rt" && session.role === "rw") ||
        (ownerRole === "rw" && session.role === "admin");
      if (warga && canApproveOwner && isWargaInScope(warga, access)) {
        const conditions = [
          "id = ?",
          "edit_requested_at IS NOT NULL",
          "edit_approved_at IS NULL",
        ];
        const values: string[] = [String(id)];
        if (session.role !== "admin" && access.rw) {
          conditions.push("rw = ?");
          values.push(access.rw);
        }
        if (session.role !== "admin" && access.rt) {
          conditions.push("rt = ?");
          values.push(access.rt);
        }
        const [result] = await pool.execute<ResultSetHeader>(
          `UPDATE warga SET edit_approved_at = CURRENT_TIMESTAMP WHERE ${conditions.join(" AND ")}`,
          values,
        );
        if (result.affectedRows > 0) notice = "edit-approved";
      }
    } catch (error) {
      console.error("Gagal menyetujui perubahan profil warga:", error);
    }
  }

  refreshProfilePaths();
  redirect(`/dashboard/${session.role}/warga?notice=${notice}`);
}

export async function updateApprovedWargaProfileAction(
  _prevState: WargaFormState,
  formData: FormData,
): Promise<WargaFormState> {
  const session = await ensureProfileOwner();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return { error: "Data profil tidak valid." };

  try {
    const [rows] = await pool.execute<(RowDataPacket & {
      id: number; status: string; rt: string; rw: string;
    })[]>(
      `SELECT id, status, rt, rw FROM warga
        WHERE id = ? AND user_id = ? AND edit_approved_at IS NOT NULL
        LIMIT 1`,
      [id, session.id],
    );
    const existing = rows[0];
    if (!existing) {
      return { error: "Permintaan perubahan profil belum disetujui atau sudah digunakan." };
    }

    formData.set("status", existing.status);
    formData.set("rt", existing.rt);
    formData.set("rw", existing.rw);
    const parsed = parseWargaForm(formData);
    if ("error" in parsed) return { error: parsed.error };
    const data = parsed.data;
    const familyHead = await resolveFamilyHeadId({
      familyRelation: data.family_relation,
      familyHeadName: data.family_head_name,
      rt: existing.rt,
      rw: existing.rw,
      excludeId: id,
    });
    if ("error" in familyHead) return { error: familyHead.error };

    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE warga SET
         nik=?, kk=?, name=?, gender=?, birth_place=?, birth_date=?, religion=?,
         marital_status=?, education=?, occupation=?, family_relation=?, family_head_id=?, phone=?,
         address=?, rt=?, rw=?, status=?, edit_requested_at=NULL, edit_approved_at=NULL
       WHERE id=? AND user_id=? AND edit_approved_at IS NOT NULL`,
      [data.nik, data.kk, data.name, data.gender, data.birth_place, data.birth_date,
        data.religion, data.marital_status, data.education, data.occupation,
        data.family_relation, familyHead.id, data.phone, data.address, existing.rt, existing.rw,
        existing.status, id, session.id],
    );
    if (!result.affectedRows) {
      return { error: "Izin perubahan sudah tidak aktif. Minta persetujuan kembali." };
    }
  } catch (error) {
    if (isDuplicateEntry(error)) return { error: "NIK sudah digunakan data warga lain." };
    console.error("Gagal menyimpan perubahan profil warga:", error);
    return { error: "Perubahan profil gagal disimpan. Silakan coba lagi." };
  }

  refreshProfilePaths();
  redirect("/dashboard/warga/profil?notice=profile-updated");
}
