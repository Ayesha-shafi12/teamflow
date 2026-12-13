import Link from "next/link";
import { redirect } from "next/navigation";
import { Calendar, ListTodo } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getCurrentWorkspace } from "@/lib/workspace";
import { getInitials } from "@/lib/format";
import { TASK_STATUSES, TASK_PRIORITIES } from "@/lib/task-options";
import Task from "@/models/Task";
import "@/models/Project";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = {
  title: "Tasks | TeamFlow",
};

const TABS = [
  { value: "mine", label: "My Tasks" },
  { value: "all", label: "All" },
  { value: "overdue", label: "Overdue" },
  { value: "done", label: "Done" },
];

function formatDueDate(date) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export default async function TasksPage({ searchParams }) {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  const { view: viewParam } = await searchParams;
  const view = TABS.some((tab) => tab.value === viewParam) ? viewParam : "mine";

  const workspace = await getCurrentWorkspace(session);

  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);

  const notDone = { $ne: "done" };
  const base = { workspace: workspace._id };

  const filters = {
    mine: { ...base, assignee: session.userId, status: notDone },
    all: base,
    overdue: {
      ...base,
      status: notDone,
      dueDate: { $ne: null, $lt: startOfToday },
    },
    done: { ...base, status: "done" },
  };

  const [tasks, ...counts] = await Promise.all([
    Task.find(filters[view])
      .populate("project", "name")
      .populate("assignee", "name")
      .sort({ createdAt: -1 })
      .limit(200)
      .lean(),
    ...TABS.map((tab) => Task.countDocuments(filters[tab.value])),
  ]);

  tasks.sort((a, b) => {
    if (!a.dueDate && !b.dueDate) return 0;
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return new Date(a.dueDate) - new Date(b.dueDate);
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Tasks</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Every task across your projects in {workspace.name}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((tab, index) => {
          const isActive = tab.value === view;

          return (
            <Link
              key={tab.value}
              href={`/tasks?view=${tab.value}`}
              className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                isActive
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {tab.label}
              <span
                className={`rounded-full px-1.5 text-xs ${
                  isActive ? "bg-primary-foreground/20" : "bg-muted"
                }`}
              >
                {counts[index]}
              </span>
            </Link>
          );
        })}
      </div>

      {tasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-background py-16 text-center">
          <ListTodo className="size-10 text-muted-foreground" />
          <p className="mt-3 font-medium">No tasks here</p>
          <p className="text-sm text-muted-foreground">
            {view === "mine"
              ? "Nothing is assigned to you right now."
              : "Try another filter."}
          </p>
        </div>
      ) : (
        <Card>
          <CardContent className="divide-y p-0">
            {tasks.map((task) => {
              const status = TASK_STATUSES.find(
                (item) => item.value === task.status,
              );
              const priority = TASK_PRIORITIES.find(
                (item) => item.value === task.priority,
              );
              const isOverdue =
                task.status !== "done" &&
                task.dueDate &&
                new Date(task.dueDate) < startOfToday;

              return (
                <Link
                  key={task._id.toString()}
                  href={`/projects/${task.project?._id}`}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 px-6 py-4 hover:bg-muted/50"
                >
                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate font-medium ${
                        task.status === "done"
                          ? "text-muted-foreground line-through"
                          : ""
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {task.project?.name ?? "Unknown project"}
                    </p>
                  </div>

                  {status && (
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <span className={`size-2 rounded-full ${status.dot}`} />
                      {status.label}
                    </span>
                  )}

                  {priority && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${priority.style}`}
                    >
                      {priority.label}
                    </span>
                  )}

                  <span
                    className={`flex w-20 items-center gap-1 text-xs ${
                      isOverdue
                        ? "font-medium text-red-600"
                        : "text-muted-foreground"
                    }`}
                  >
                    {task.dueDate && (
                      <>
                        <Calendar className="size-3" />
                        {formatDueDate(task.dueDate)}
                      </>
                    )}
                  </span>

                  <div className="w-6">
                    {task.assignee && (
                      <Avatar className="size-6" title={task.assignee.name}>
                        <AvatarFallback className="bg-primary/10 text-[10px] font-medium text-primary">
                          {getInitials(task.assignee.name)}
                        </AvatarFallback>
                      </Avatar>
                    )}
                  </div>
                </Link>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
