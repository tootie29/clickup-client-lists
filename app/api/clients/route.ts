import { NextResponse } from "next/server";
import { isAuthed } from "@/lib/auth";
import { getListTasks, getListFields, getListMeta } from "@/lib/clickup";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAuthed())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const [tasks, fieldsRes, meta] = await Promise.all([
      getListTasks({ includeClosed: true }),
      getListFields(),
      getListMeta(),
    ]);

    return NextResponse.json({
      tasks,
      fields: fieldsRes.fields ?? [],
      statuses: meta.statuses ?? [],
      list: { id: meta.id, name: meta.name },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message ?? "fetch failed" },
      { status: 500 }
    );
  }
}
