import Sidebar from "@/components/Sidebar";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { eventVisibleWhere, taskVisibleWhere } from "@/lib/visibility";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireSession();

  const now = new Date();
  const in7days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const [eventCount, taskCount] = await Promise.all([
    prisma.event.count({
      where: { completed: false, date: { lte: in7days }, AND: eventVisibleWhere(session) },
    }),
    prisma.task.count({
      where: { status: { not: "DONE" }, dueDate: { lte: in7days }, AND: taskVisibleWhere(session) },
    }),
  ]);

  return (
    <div className="flex min-h-screen">
      <Sidebar
        user={{ name: session.name, role: session.role }}
        notificationCount={eventCount + taskCount}
      />
      <main className="flex-1 px-8 py-6 max-w-[1400px]">{children}</main>
    </div>
  );
}
