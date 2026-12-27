import { createFileRoute, Outlet } from "@tanstack/react-router";
import { z } from "zod";
import { AdminGate } from "@/components/admin-layout";
export const Route = createFileRoute("/admin")({
  validateSearch: z.object({
    error: z.string().optional(),
    error_description: z.string().optional(),
  }),
  head: () => ({
    meta: [
      { title: "Studio administration — Thread & Object" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: Admin,
});
function Admin() {
  const search = Route.useSearch();
  return (
    <AdminGate
      {...(search.error
        ? { errorDescription: search.error_description ?? "Please try signing in again." }
        : {})}
    >
      <Outlet />
    </AdminGate>
  );
}
