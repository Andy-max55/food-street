import { redirect } from "next/navigation";
import { getStaffSession, isManagerRole } from "@/lib/auth";

export default async function IndexPage() {
  const session = await getStaffSession();
  if (!session) {
    redirect("/login");
  }
  if (isManagerRole(session.role)) {
    redirect("/dashboard");
  }
  redirect("/pos");
}
