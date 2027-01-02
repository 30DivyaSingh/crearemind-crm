
"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/services/api";
import { getToken } from "@/services/session";
import { getCurrentUser, type User } from "@/services/auth";

type TaskStatus = "pending" | "in-progress" | "completed" | "cancelled";
type TaskPriority = "low" | "medium" | "high";
type ActivityType = "call" | "meeting" | "email" | "note";

type Activity = {
  _id: string;
  type: ActivityType;
  title: string;
  description: string;
  activityDate: string;
  createdBy?: string | { _id: string; name: string; email: string };
};

type Task = {
  _id: string;
  title: string;
  description: string;
  createdBy?: string | { _id: string; name: string; email: string };
  assignedTo: string | { _id: string; name: string; email: string };
  dueDate: string;
  reminderAt?: string | null;
  priority: TaskPriority;
  status: TaskStatus;
};
function formatSafeDate(value?: string | null): string {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

  return date.toLocaleString("en-IN");
}

function formatDueDate(value?: string | null): string {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

  return date.toLocaleDateString("en-IN");
}



export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [upcomingReminders, setUpcomingReminders] = useState<Task[]>([]);
  const [missedReminders, setMissedReminders] = useState<Task[]>([]);
  const [overdueTasks, setOverdueTasks] = useState<Task[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activities, setActivities] = useState<Activity[]>([]);
  const [showActivityForm, setShowActivityForm] = useState(false);
  const [activityType, setActivityType] = useState<ActivityType>("call");
  const [activityTitle, setActivityTitle] = useState("");
  const [activityDescription, setActivityDescription] = useState("");
  const [filter, setFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [reminderAt, setReminderAt] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [teamMembers, setTeamMembers] = useState<User[]>([]);
  const [selectedAssignee, setSelectedAssignee] = useState("");
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editAssignee, setEditAssignee] = useState("");

  function getAssignedUserName(assignedTo: Task["assignedTo"]): string {
    if (typeof assignedTo !== "string") {
      return assignedTo.name;
    }

    if (currentUser?.id === assignedTo) {
      return currentUser.name;
    }

    const member = teamMembers.find((user) => user.id === assignedTo);
    return member?.name || "Unknown user";
  }
  useEffect(() => {
    async function loadPageData() {
      try {
        setLoading(true);
        setError("");

        const token = getToken();

        if (!token) {
          setError("Please log in to view your tasks.");
          return;
        }

        const [
          userResponse,
          taskResponse,
          activityResponse,
          reminderResponse,
          overdueResponse,
        ] = await Promise.all([
          getCurrentUser(token),
          apiRequest<{ success: boolean; tasks: Task[] }>("/api/tasks", {}, token),
          apiRequest<{ success: boolean; activities: Activity[] }>(
            "/api/activities",
            {},
            token
          ),
          apiRequest<{
            success: boolean;
            count: number;
            upcoming: Task[];
            missed: Task[];
            tasks: Task[];
          }>(
            "/api/tasks/reminders",
            {},
            token
          ),
          apiRequest<{ success: boolean; tasks: Task[] }>(
            "/api/tasks/overdue",
            {},
            token
          ),
        ]);

        const authenticatedUser = userResponse.user as User & {
          userId?: string;
        };

        setCurrentUser({
          ...authenticatedUser,
          id: authenticatedUser.userId || authenticatedUser.id,
        });
        if (authenticatedUser.role === "manager") {
          const teamResponse = await apiRequest<{
            success: boolean;
            users: (User & { _id: string })[];
          }>("/api/users/active", {}, token);

          const members = teamResponse.users.map((member) => ({
            ...member,
            id: member._id,
          }));

          setTeamMembers(members);

          if (members.length > 0) {
            setSelectedAssignee(members[0].id);
          }
        }
        setTasks(taskResponse.tasks);
        setActivities(activityResponse.activities);
        setUpcomingReminders(reminderResponse.upcoming);
        setMissedReminders(reminderResponse.missed);
        setOverdueTasks(overdueResponse.tasks);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load page data."
        );
      } finally {
        setLoading(false);
      }
    }

        async function refreshReminders() {
          try {
            const token = getToken();

            if (!token) return;

            const response = await apiRequest<{
              success: boolean;
              upcoming: Task[];
              missed: Task[];
            }>("/api/tasks/reminders", {}, token);

            setUpcomingReminders(response.upcoming);
            setMissedReminders(response.missed);
          } catch (err) {
            console.error("Unable to refresh reminders:", err);
          }
        }

        loadPageData();

        const reminderInterval = window.setInterval(() => {
          void refreshReminders();
        }, 60_000);

        return () => window.clearInterval(reminderInterval);
      }, []);

  const filteredTasks = tasks.filter((task) => {
    if (filter === "all") return true;
    return task.status === filter;
  });

  const counts = {
    total: tasks.length,
    pending: tasks.filter((task) => task.status === "pending").length,
    progress: tasks.filter((task) => task.status === "in-progress").length,
    completed: tasks.filter((task) => task.status === "completed").length,
  };




  async function addTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      const token = getToken();

      if (!token || !currentUser) {
        setError("Please log in before creating a task.");
        return;
      }

      const response = await apiRequest<{ success: boolean; task: Task }>(
        "/api/tasks",
        {
          method: "POST",
          body: JSON.stringify({
            title: title.trim(),
            description: description.trim(),
            assignedTo:
              currentUser.role === "manager"
                ? selectedAssignee
                : currentUser.id,
            dueDate,
            reminderAt: reminderAt ? new Date(reminderAt).toISOString() : null,
            priority,
          }),
        },
        token
      );

      setTasks((current) => [response.task, ...current]);

      setTitle("");
      setDescription("");
      setDueDate("");
      setReminderAt("");
      setPriority("medium");
      setShowForm(false);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create task.");
    }
  }

  async function completeTask(id: string) {
    try {
      const token = getToken();

      if (!token) {
        setError("Please log in to update tasks.");
        return;
      }

      const response = await apiRequest<{ success: boolean; task: Task }>(
        `/api/tasks/${id}`,
        {
          method: "PUT",
          body: JSON.stringify({ status: "completed" }),
        },
        token
      );

      setTasks((current) =>
        current.map((task) =>
          task._id === id
            ? { ...response.task, assignedTo: task.assignedTo }
            : task
        )
      );

      setUpcomingReminders((previous) =>
        previous.filter((task) => task._id !== id)
      );
      setMissedReminders((previous) =>
        previous.filter((task) => task._id !== id)
      );

      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update task.");
    }
  }
  function startEditingTask(task: Task) {
    setEditingTaskId(task._id);

    const assignedUserId =
      typeof task.assignedTo === "string"
        ? task.assignedTo
        : task.assignedTo._id;

    setEditAssignee(assignedUserId);
  }
  async function saveTaskAssignment(taskId: string) {
    try {
      const token = getToken();

      if (!token || !editAssignee) {
        setError("Please select a team member.");
        return;
      }

      const response = await apiRequest<{ success: boolean; task: Task }>(
        `/api/tasks/${taskId}`,
        {
          method: "PUT",
          body: JSON.stringify({
            assignedTo: editAssignee,
          }),
        },
        token
      );

      setTasks((previousTasks) =>
        previousTasks.map((task) =>
          task._id === taskId ? response.task : task
        )
      );

      setEditingTaskId(null);
      setEditAssignee("");
      setError("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to reassign task."
      );
    }
  }
  async function updateTaskStatus(id: string, status: TaskStatus) {
    try {
      const token = getToken();

      if (!token) {
        setError("Please log in again.");
        return;
      }

      const response = await apiRequest<{ success: boolean; task: Task }>(
        `/api/tasks/${id}`,
        {
          method: "PUT",
          body: JSON.stringify({ status }),
        },
        token
      );

      setTasks((previousTasks) =>
        previousTasks.map((task) =>
          task._id === id
            ? { ...response.task, assignedTo: task.assignedTo }
            : task
        )
      );

      if (status !== "pending") {
        setUpcomingReminders((previous) =>
          previous.filter((task) => task._id !== id)
        );
        setMissedReminders((previous) =>
          previous.filter((task) => task._id !== id)
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update task status.");
    }
  }
  async function deleteTask(id: string) {
    const confirmed = window.confirm("Are you sure you want to delete this task?");

    if (!confirmed) return;

    try {
      const token = getToken();

      if (!token) {
        setError("Please log in again.");
        return;
      }

      await apiRequest(
        `/api/tasks/${id}`,
        { method: "DELETE" },
        token
      );

      setTasks((previousTasks) =>
        previousTasks.filter((task) => task._id !== id)
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete task.");
    }
  }
  async function deleteActivity(id: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this activity?"
    );

    if (!confirmed) return;

    try {
      const token = getToken();

      if (!token) {
        setError("Please log in again.");
        return;
      }

      await apiRequest(
        `/api/activities/${id}`,
        { method: "DELETE" },
        token
      );

      setActivities((previousActivities) =>
        previousActivities.filter((activity) => activity._id !== id)
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete activity."
      );
    }
  }
  async function editActivity(activity: Activity) {
    const newTitle = window.prompt("Edit activity title:", activity.title);

    if (newTitle === null || !newTitle.trim()) return;

    const newDescription = window.prompt(
      "Edit activity description:",
      activity.description
    );

    if (newDescription === null) return;

    try {
      const token = getToken();

      if (!token) {
        setError("Please log in again.");
        return;
      }

      const response = await apiRequest<{
        success: boolean;
        activity: Activity;
      }>(
        `/api/activities/${activity._id}`,
        {
          method: "PUT",
          body: JSON.stringify({
            title: newTitle.trim(),
            description: newDescription.trim(),
          }),
        },
        token
      );

      setActivities((previousActivities) =>
        previousActivities.map((item) =>
          item._id === activity._id ? response.activity : item
        )
      );

      setError("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to edit activity."
      );
    }
  }
      async function addActivity(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      const token = getToken();

      if (!token) {
        setError("Please log in before adding an activity.");
        return;
      }

      const response = await apiRequest<{
        success: boolean;
        activity: Activity;
      }>(
        "/api/activities",
        {
          method: "POST",
          body: JSON.stringify({
            type: activityType,
            title: activityTitle.trim(),
            description: activityDescription.trim(),
          }),
        },
        token
      );

      setActivities((current) =>
        [response.activity, ...current].sort(
          (a, b) => {
            const dateA = new Date(a.activityDate).getTime();
            const dateB = new Date(b.activityDate).getTime();

            return (
              (Number.isFinite(dateB) ? dateB : 0) -
              (Number.isFinite(dateA) ? dateA : 0)
            );
          }
        )
      );

      setActivityTitle("");
      setActivityDescription("");
      setActivityType("call");
      setShowActivityForm(false);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to add activity."
      );
    }
  }

  const priorityStyles = {
    high: "bg-red-50 text-red-700",
    medium: "bg-amber-50 text-amber-700",
    low: "bg-emerald-50 text-emerald-700",
  };

  const statusStyles = {
    pending: "bg-slate-100 text-slate-700",
    "in-progress": "bg-blue-50 text-blue-700",
    completed: "bg-emerald-50 text-emerald-700",
    cancelled: "bg-red-50 text-red-700",
  };

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-8 text-slate-900 md:px-10">
      <div className="mx-auto max-w-7xl space-y-8">
        {loading && (
          <p className="rounded-xl bg-blue-50 p-4 text-sm text-blue-700">
            Loading tasks and activities...
          </p>
        )}

        {error && (
          <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </p>
        )}
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">
              Task Management
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Organize tasks, track progress and manage deadlines.
            </p>
          </div>

          <button
            onClick={() => setShowForm(!showForm)}
            className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            + Create New Task
          </button>
        </header>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total Tasks", value: counts.total },
            { label: "Pending", value: counts.pending },
            { label: "In Progress", value: counts.progress },
            { label: "Completed", value: counts.completed },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <p className="text-sm text-slate-500">{item.label}</p>
              <p className="mt-3 text-3xl font-bold">{item.value}</p>
            </div>
          ))}
        </section>
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5">
            <h2 className="text-lg font-bold text-blue-900">
              Upcoming Reminders
            </h2>
            <p className="mt-1 text-3xl font-bold text-blue-700">
              {upcomingReminders.length}
            </p>

            {upcomingReminders.length === 0 ? (
              <p className="mt-3 text-sm text-blue-700">
                No upcoming reminders.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {upcomingReminders.map((task) => (
                  <li
                    key={task._id}
                    className="rounded-lg border border-blue-200 bg-white p-3"
                  >
                    <p className="font-semibold text-blue-900">{task.title}</p>
                    <p className="mt-1 text-xs text-blue-700">
                      {formatSafeDate(task.reminderAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-orange-200 bg-orange-50 p-5">
            <h2 className="text-lg font-bold text-orange-900">
              Missed Reminders
            </h2>
            <p className="mt-1 text-3xl font-bold text-orange-700">
              {missedReminders.length}
            </p>

            {missedReminders.length === 0 ? (
              <p className="mt-3 text-sm text-orange-700">
                No missed reminders.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {missedReminders.map((task) => (
                  <li
                    key={task._id}
                    className="rounded-lg border border-orange-200 bg-white p-3"
                  >
                    <p className="font-semibold text-orange-900">{task.title}</p>
                    <p className="mt-1 text-xs text-orange-700">
                      {formatSafeDate(task.reminderAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
            <h2 className="text-lg font-bold text-red-900">
              Overdue Tasks
            </h2>
            <p className="mt-1 text-3xl font-bold text-red-700">
              {overdueTasks.length}
            </p>
            <p className="mt-1 text-sm text-red-700">
              Tasks past their due date
            </p>
          </div>
        </section>

        {showForm && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-5 text-xl font-bold">Create a New Task</h2>

            <form onSubmit={addTask} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Task Title
                </label>
                <input
                  required
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Enter task title"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Describe the task"
                  rows={3}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {currentUser?.role === "manager" && (
                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Assign Task To
                    </label>

                    <select
                      required
                      value={selectedAssignee}
                      onChange={(event) => setSelectedAssignee(event.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-4 py-3"
                    >
                      <option value="">Select a team member</option>

                      {teamMembers.map((member) => (
                        <option key={member.id} value={member.id}>
                          {member.name} ({member.email})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Due Date
                  </label>
                  <input
                    required
                    type="date"
                    value={dueDate}
                    onChange={(event) => setDueDate(event.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(event) =>
                      setPriority(event.target.value as TaskPriority)
                    }
                    className="w-full rounded-xl border border-slate-300 px-4 py-3"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Reminder Date & Time
                </label>
                <input
                  type="datetime-local"
                  value={reminderAt}
                  onChange={(event) => setReminderAt(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3"
                />
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
                >
                  Save Task
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-slate-300 px-5 py-3 font-semibold"
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>

        )}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-6 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold">All Tasks</h2>
              <p className="mt-1 text-sm text-slate-500">
                Manage and monitor your assigned work.
              </p>
            </div>

            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm"
            >
              <option value="all">All Tasks</option>
              <option value="pending">Pending</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div className="divide-y divide-slate-100">
            {filteredTasks.map((task) => (
              <article
                key={task._id}
                className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <h3 className="font-semibold">{task.title}</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {task.description}
                  </p>
                  <p className="mt-2 text-xs text-slate-400">
                    Assigned to: {getAssignedUserName(task.assignedTo)} · Due: {formatDueDate(task.dueDate)}
                  </p>

                  {task.reminderAt && (
                    <p className="mt-2 text-xs font-medium text-blue-600">
                      Reminder: {formatSafeDate(task.reminderAt)}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {currentUser?.role === "manager" && (
                    <button
                      onClick={() => startEditingTask(task)}
                      className="rounded-lg border border-indigo-300 px-3 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
                    >
                      Edit Assignment
                    </button>
                  )}
                  {editingTaskId === task._id && (
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={editAssignee}
                        onChange={(event) => setEditAssignee(event.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      >
                        {teamMembers.map((member) => (
                          <option key={member.id} value={member.id}>
                            {member.name}
                          </option>
                        ))}
                      </select>

                      <button
                        onClick={() => saveTaskAssignment(task._id)}
                        className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white"
                      >
                        Save
                      </button>

                      <button
                        onClick={() => setEditingTaskId(null)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${priorityStyles[task.priority]}`}>
                    {task.priority}
                  </span>
                  <select
                    value={task.status}
                    onChange={(e) =>
                      updateTaskStatus(task._id, e.target.value as TaskStatus)
                    }
                    className={`rounded-lg px-3 py-1 text-xs font-semibold ${statusStyles[task.status]}`}
                  >
                    <option value="pending">Pending</option>
                    <option value="in-progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                  {task.status !== "completed" && (
                    <button
                      onClick={() => completeTask(task._id)}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold hover:bg-slate-50"
                    >
                      Complete
                    </button>


                 )}
                 {(
                    currentUser?.role === "manager" ||
                    (
                      typeof task.createdBy === "string"
                        ? task.createdBy === currentUser?.id
                        : task.createdBy?._id === currentUser?.id
                    )
                  ) && (
                    <button
                      onClick={() => deleteTask(task._id)}
                      className="rounded-lg border border-red-300 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </article>
            ))}

            {filteredTasks.length === 0 && (
              <p className="p-10 text-center text-sm text-slate-500">
                No tasks found for this filter.
              </p>
            )}
          </div>
        </section>
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-6 sm:flex-row sm:items-center">
                <div>
                <h2 className="text-xl font-bold">Activity Timeline</h2>
                <p className="mt-1 text-sm text-slate-500">
                    Track calls, meetings, emails and notes.
                </p>
                </div>

                <button
                onClick={() => setShowActivityForm(!showActivityForm)}
                className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                + Add Activity
                </button>
            </div>

            {showActivityForm && (
                <form onSubmit={addActivity} className="space-y-4 border-b border-slate-200 p-6">
                <div>
                    <label className="mb-2 block text-sm font-medium">
                    Activity Type
                    </label>
                    <select
                    value={activityType}
                    onChange={(event) =>
                        setActivityType(event.target.value as ActivityType)
                    }
                    className="w-full rounded-xl border border-slate-300 px-4 py-3"
                    >
                    <option value="call">Call</option>
                    <option value="meeting">Meeting</option>
                    <option value="email">Email</option>
                    <option value="note">Note</option>
                    </select>
                </div>

                <div>
                    <label className="mb-2 block text-sm font-medium">
                    Activity Title
                    </label>
                    <input
                    required
                    value={activityTitle}
                    onChange={(event) => setActivityTitle(event.target.value)}
                    placeholder="Enter activity title"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3"
                    />
                </div>

                <div>
                    <label className="mb-2 block text-sm font-medium">
                    Description
                    </label>
                    <textarea
                    value={activityDescription}
                    onChange={(event) => setActivityDescription(event.target.value)}
                    placeholder="Enter activity details"
                    rows={3}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3"
                    />
                </div>

                <div className="flex gap-3">
                    <button
                    type="submit"
                    className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
                    >
                    Save Activity
                    </button>

                    <button
                    type="button"
                    onClick={() => setShowActivityForm(false)}
                    className="rounded-xl border border-slate-300 px-5 py-3 font-semibold"
                    >
                    Cancel
                    </button>
                </div>
                </form>
            )}

            <div className="divide-y divide-slate-100">
                {activities.map((activity) => (
                <article key={activity._id} className="flex gap-4 p-6">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-50 font-bold text-indigo-700">
                    {activity.type.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-semibold">{activity.title}</h3>
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium capitalize text-slate-600">
                        {activity.type}
                        </span>
                    </div>

                    <p className="mt-1 text-sm text-slate-500">
                        {activity.description}
                    </p>

                    <p className="mt-2 text-xs text-slate-400">
                        {formatSafeDate(activity.activityDate)}
                    </p>
                    {(
                      currentUser?.role === "manager" ||
                      (
                        typeof activity.createdBy === "string"
                          ? activity.createdBy === currentUser?.id
                          : activity.createdBy?._id === currentUser?.id
                      )
                    ) && (
                      <div className="mt-3">
                        <button
                          onClick={() => editActivity(activity)}
                          className="rounded-lg border border-indigo-300 px-3 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteActivity(activity._id)}
                          className="rounded-lg border border-red-300 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                    </div>
                </article>
                ))}

                {activities.length === 0 && (
                <p className="p-8 text-center text-sm text-slate-500">
                    No activities recorded yet.
                </p>
                )}
            </div>
        </section>
      </div>
    </main>
  );
}
