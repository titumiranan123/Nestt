import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import AdminShell from "@/components/admin/AdminShell";
import { AdminProviders } from "@/components/admin/AdminProviders";
import { AdminLoadingSkeleton } from "@/components/admin/shared/AdminLoadingSkeleton";
import { auth } from "@/auth";
import { isStaffRole } from "@/lib/rbac/roles";

export const metadata: Metadata = {
  title: { default: "Dashboard | Nestt Admin", template: "%s | Nestt Admin" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto min-h-screen w-full max-w-[1600px] px-3 py-5 sm:px-5 sm:py-6 lg:px-8">
          <AdminLoadingSkeleton label="Loading your workspace" />
        </div>
      }
    >
      <AdminSessionGate>{children}</AdminSessionGate>
    </Suspense>
  );
}

async function AdminSessionGate({ children }: { children: React.ReactNode }) {
  await connection();
  const session = await auth();
  if (session?.error === "RefreshTokenError")
    redirect("/login?error=SessionExpired");
  if (!session?.user?.id || !isStaffRole(session.user.role)) {
    const callbackUrl = "/admin";
    redirect(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  }
  return (
    <AdminProviders session={session}>
      <AdminShell>{children}</AdminShell>
    </AdminProviders>
  );
}
