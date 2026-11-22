"use server";
import { revalidatePath } from "next/cache";
import { q } from "@/lib/db";
import { getRequester } from "@/lib/requester";
import { audit, requesterActor } from "@/lib/audit";

/** The requester rates their own request once staff have resolved or closed it. They may change the score later. */
export async function rateRequest(id: number, f: FormData) {
  const emp = await getRequester();
  if (!emp) return;
  const rating = Number(f.get("rating"));
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return;
  const comment = String(f.get("comment") ?? "").trim().slice(0, 500);
  const done = await q(
    `UPDATE work_items SET rating=$2, rating_comment=$3, rated_at=now()
      WHERE id=$1 AND type='TICKET' AND requester_emp_id=$4 AND status IN ('RESOLVED','CLOSED') RETURNING id`, [id, rating, comment, emp]);
  if (done[0]) await audit(requesterActor(emp), "rating", `#${id}`, `${rating}/5`);
  revalidatePath("/track");
}
