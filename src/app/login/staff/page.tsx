import { redirect } from "next/navigation";

/** Staff no longer have a separate sign-in: everyone uses /login. */
export default function StaffLoginPage() {
  redirect("/login");
}
