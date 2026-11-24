import { redirect } from "next/navigation";

// /login sends signed-in staff to /tasks and signed-in requesters to /request.
export default function Home() {
  redirect("/login");
}
