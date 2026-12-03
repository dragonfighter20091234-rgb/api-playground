export interface DemoTask {
  id: string;
  title: string;
  completed: boolean;
  priority: "low" | "normal" | "high";
  createdAt: string;
}

const initialTasks: DemoTask[] = [
  { id: "tsk_01", title: "Map the onboarding journey", completed: false, priority: "high", createdAt: "2026-12-01T09:30:00.000Z" },
  { id: "tsk_02", title: "Review API response patterns", completed: true, priority: "normal", createdAt: "2026-12-01T08:15:00.000Z" },
  { id: "tsk_03", title: "Prepare launch checklist", completed: false, priority: "low", createdAt: "2026-11-30T14:20:00.000Z" },
];

let tasks = structuredClone(initialTasks);
let sequence = 4;
const json = (value: unknown, status = 200) => Response.json(value, { status });

export default async function handler(request: Request): Promise<Response> {
  const { pathname } = new URL(request.url);
  const method = request.method.toUpperCase();

  if (pathname === "/api/health") {
    return method === "GET"
      ? json({ status: "ok", service: "Apiary Demo API" })
      : json({ error: "Method not allowed" }, 405);
  }

  if (pathname === "/api/demo/tasks") {
    if (method === "GET") return json({ data: tasks, count: tasks.length });
    if (method !== "POST") return json({ error: "Method not allowed for the collection route" }, 405);

    let body: Record<string, unknown>;
    try { body = await request.json() as Record<string, unknown>; }
    catch { return json({ error: "Request body must be valid JSON" }, 400); }
    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (!title || title.length > 120) return json({ error: "title must be 1–120 characters" }, 400);
    const priority = ["low", "normal", "high"].includes(String(body.priority)) ? body.priority as DemoTask["priority"] : "normal";
    const task: DemoTask = {
      id: `tsk_${String(sequence++).padStart(2, "0")}`,
      title,
      completed: Boolean(body.completed),
      priority,
      createdAt: new Date().toISOString(),
    };
    tasks = [task, ...tasks];
    return json({ data: task }, 201);
  }

  const taskMatch = pathname.match(/^\/api\/demo\/tasks\/([^/]+)$/);
  if (taskMatch) {
    const index = tasks.findIndex((task) => task.id === decodeURIComponent(taskMatch[1]));
    if (index < 0) return json({ error: "Task not found", id: taskMatch[1] }, 404);
    if (method === "GET") return json({ data: tasks[index] });
    if (method === "DELETE") {
      const [deleted] = tasks.splice(index, 1);
      return json({ data: deleted, deleted: true });
    }
    if (method !== "PUT" && method !== "PATCH") return json({ error: "Method not allowed for a task route" }, 405);

    let body: Record<string, unknown>;
    try { body = await request.json() as Record<string, unknown>; }
    catch { return json({ error: "Request body must be valid JSON" }, 400); }
    const current = tasks[index];
    const title = body.title === undefined ? current.title : String(body.title).trim();
    if (!title || title.length > 120) return json({ error: "title must be 1–120 characters" }, 400);
    const next: DemoTask = {
      ...current,
      ...(method === "PUT" ? { completed: false, priority: "normal" as const } : {}),
      title,
      ...(body.completed === undefined ? {} : { completed: Boolean(body.completed) }),
      ...(body.priority && ["low", "normal", "high"].includes(String(body.priority)) ? { priority: body.priority as DemoTask["priority"] } : {}),
    };
    tasks[index] = next;
    return json({ data: next });
  }

  if (pathname === "/api/demo/profile") {
    if (method !== "GET") return json({ error: "Method not allowed" }, 405);
    if (request.headers.get("authorization") !== "Bearer demo-token") {
      return json({ error: "Authentication required", hint: "Use the local demo token: demo-token" }, 401);
    }
    return json({ data: { id: "usr_demo", name: "Taylor Morgan", role: "workspace-admin", plan: "Developer" } });
  }

  if (pathname === "/api/demo/echo") {
    if (!["POST", "PUT", "PATCH"].includes(method)) return json({ error: "Use POST, PUT or PATCH" }, 405);
    let received: unknown = null;
    try { received = await request.json(); } catch { /* An empty body is valid for the echo route. */ }
    return json({
      method,
      headers: { "content-type": request.headers.get("content-type"), "x-workspace": request.headers.get("x-workspace") },
      received,
      timestamp: new Date().toISOString(),
    });
  }

  return json({ error: "Unknown local demo endpoint" }, 404);
}

export const config = { path: ["/api/demo/*", "/api/health"] };

