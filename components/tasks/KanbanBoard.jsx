"use client";
import { toast } from "sonner";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import TaskCard from "@/components/tasks/TaskCard";
import EditTaskDialog from "@/components/tasks/EditTaskDialog";
import { TASK_STATUSES } from "@/lib/task-options";

function DraggableTask({ task, onEdit, onDelete }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: task.id,
  });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`cursor-grab touch-none active:cursor-grabbing ${
        isDragging ? "opacity-40" : ""
      }`}
    >
      <TaskCard task={task} onEdit={onEdit} onDelete={onDelete} />
    </div>
  );
}

function Column({ column, tasks, onEdit, onDelete }) {
  const { setNodeRef, isOver } = useDroppable({ id: column.value });

  return (
    <div
      ref={setNodeRef}
      className={`min-h-40 rounded-xl p-3 transition-colors ${
        isOver ? "bg-primary/10 ring-2 ring-primary/40" : "bg-muted/50"
      }`}
    >
      <div className="mb-3 flex items-center gap-2 px-1">
        <span className={`size-2 rounded-full ${column.dot}`} />
        <h2 className="text-sm font-semibold">{column.label}</h2>
        <span className="text-xs text-muted-foreground">({tasks.length})</span>
      </div>

      <div className="space-y-2">
        {tasks.length === 0 ? (
          <p className="rounded-lg border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">
            {isOver ? "Drop here" : "No tasks"}
          </p>
        ) : (
          tasks.map((task) => (
            <DraggableTask
              key={task.id}
              task={task}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))
        )}
      </div>
    </div>
  );
}

export default function KanbanBoard({ tasks, members }) {
  const router = useRouter();
  const dndId = useId();

  const [items, setItems] = useState(tasks);
  const [prevTasks, setPrevTasks] = useState(tasks);
  const [activeId, setActiveId] = useState(null);
  const [editingTask, setEditingTask] = useState(null);

  if (tasks !== prevTasks) {
    setPrevTasks(tasks);
    setItems(tasks);
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor),
  );

  const activeTask = items.find((task) => task.id === activeId);

  function handleDragStart(event) {
    setActiveId(event.active.id);
  }

  async function handleDragEnd(event) {
    const { active, over } = event;
    setActiveId(null);

    if (!over) return;

    const taskId = active.id;
    const newStatus = over.id;
    const task = items.find((item) => item.id === taskId);

    if (!task || task.status === newStatus) return;

    const previousItems = items;

    setItems(
      items.map((item) =>
        item.id === taskId ? { ...item, status: newStatus } : item,
      ),
    );

    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) {
        throw new Error("Save failed");
      }

      router.refresh();
    } catch {
      setItems(previousItems);
      toast.error("Could not move the task. Please try again.");
    }
  }

  async function handleDelete(task) {
    const confirmed = window.confirm(
      `Delete "${task.title}"? This can't be undone.`,
    );

    if (!confirmed) return;

    const previousItems = items;
    setItems(items.filter((item) => item.id !== task.id));

    try {
      const response = await fetch(`/api/tasks/${task.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Delete failed");
      }

      router.refresh();
    } catch {
      setItems(previousItems);
      toast.error("Could not delete the task. Please try again.");
    }
  }

  return (
    <>
      <DndContext
        id={dndId}
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <div className="grid gap-4 md:grid-cols-3">
          {TASK_STATUSES.map((column) => (
            <Column
              key={column.value}
              column={column}
              tasks={items.filter((task) => task.status === column.value)}
              onEdit={setEditingTask}
              onDelete={handleDelete}
            />
          ))}
        </div>

        <DragOverlay>
          {activeTask ? (
            <div className="rotate-2 cursor-grabbing shadow-xl">
              <TaskCard task={activeTask} />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {editingTask && (
        <EditTaskDialog
          task={editingTask}
          members={members}
          onClose={() => setEditingTask(null)}
        />
      )}
    </>
  );
}
