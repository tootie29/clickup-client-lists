import { requireAuth } from "@/lib/auth";
import { getListTasks, getListFields, getListMeta } from "@/lib/clickup";
import ClientsTable from "@/components/ClientsTable";
import Header from "@/components/Header";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await requireAuth();

  const [tasks, fieldsRes, meta] = await Promise.all([
    getListTasks({ includeClosed: true }),
    getListFields(),
    getListMeta(),
  ]);

  return (
    <main className="min-h-screen">
      <Header listName={meta.name} count={tasks.length} />
      <div className="px-6 lg:px-10 pb-20">
        <ClientsTable
          initialTasks={tasks}
          fields={fieldsRes.fields ?? []}
          statuses={meta.statuses ?? []}
        />
      </div>
    </main>
  );
}
