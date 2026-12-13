import mongoose from "mongoose";
import { getSession } from "@/lib/auth";
import { getCurrentWorkspace } from "@/lib/workspace";
import { STATUS_VALUES, PRIORITY_VALUES } from "@/lib/task-options";
import { logActivity } from "@/lib/activity";
import Project from "@/models/Project";
import Task from "@/models/Task";

async function findTask(id, session) {
  if (!mongoose.isValidObjectId(id)) {
    return { workspace: null, task: null };
  }

  const workspace = await getCurrentWorkspace(session);
  const task = await Task.findOne({ _id: id, workspace: workspace._id });

  return { workspace, task };
}

async function touchProject(projectId) {
  return Project.findByIdAndUpdate(
    projectId,
    { updatedAt: new Date() },
    { returnDocument: "after" },
  )
    .select("name")
    .lean();
}

function badRequest(message) {
  return Response.json({ error: message }, { status: 400 });
}

export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const session = await getSession();

    if (!session) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { workspace, task } = await findTask(id, session);

    if (!task) {
      return Response.json({ error: "Task not found" }, { status: 404 });
    }

    const body = await request.json();
    const updates = {};

    if ("title" in body) {
      const title = body.title?.trim();
      if (!title) return badRequest("Task title is required");
      if (title.length > 200)
        return badRequest("Title must be 200 characters or less");
      updates.title = title;
    }

    if ("description" in body) {
      const description = body.description?.trim() ?? "";
      if (description.length > 2000) {
        return badRequest("Description must be 2000 characters or less");
      }
      updates.description = description;
    }

    if ("priority" in body) {
      if (!PRIORITY_VALUES.includes(body.priority))
        return badRequest("Invalid priority");
      updates.priority = body.priority;
    }

    if ("status" in body) {
      if (!STATUS_VALUES.includes(body.status))
        return badRequest("Invalid status");
      updates.status = body.status;
    }

    if ("dueDate" in body) {
      if (!body.dueDate) {
        updates.dueDate = null;
      } else {
        const date = new Date(body.dueDate);
        if (Number.isNaN(date.getTime())) return badRequest("Invalid due date");
        updates.dueDate = date;
      }
    }

    if ("assignee" in body) {
      if (!body.assignee) {
        updates.assignee = null;
      } else {
        const isMember = workspace.members.some(
          (member) => member.user.toString() === body.assignee,
        );
        if (!isMember) return badRequest("Assignee must be a workspace member");
        updates.assignee = body.assignee;
      }
    }

    const changedFields = Object.keys(updates);

    if (changedFields.length === 0) {
      return Response.json({ task });
    }

    const fromStatus = task.status;
    const statusOnly =
      changedFields.length === 1 && changedFields[0] === "status";

    if (statusOnly && updates.status === fromStatus) {
      return Response.json({ task });
    }

    Object.assign(task, updates);
    await task.save();

    const project = await touchProject(task.project);

    await logActivity({
      workspace: workspace._id,
      actor: session.userId,
      type: statusOnly ? "task_moved" : "task_updated",
      project: task.project,
      details: {
        taskTitle: task.title,
        projectName: project?.name,
        fromStatus,
        toStatus: task.status,
      },
    });

    return Response.json({ task });
  } catch (error) {
    console.error("Update task error:", error);
    return Response.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    const session = await getSession();

    if (!session) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { workspace, task } = await findTask(id, session);

    if (!task) {
      return Response.json({ error: "Task not found" }, { status: 404 });
    }

    await task.deleteOne();

    const project = await touchProject(task.project);

    await logActivity({
      workspace: workspace._id,
      actor: session.userId,
      type: "task_deleted",
      project: task.project,
      details: { taskTitle: task.title, projectName: project?.name },
    });

    return Response.json({ message: "Task deleted" });
  } catch (error) {
    console.error("Delete task error:", error);
    return Response.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
