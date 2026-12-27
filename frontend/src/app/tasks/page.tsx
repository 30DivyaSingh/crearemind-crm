
"use client";

import { useState } from "react";

type TaskStatus = "pending" | "in-progress" | "completed" | "cancelled";
type TaskPriority = "low" | "medium" | "high";
type ActivityType = "call" | "meeting" | "email" | "note";

type Activity = {
  _id: string;
  type: ActivityType;
  title: string;
  description: string;
  activityDate: string;
};

type Task = {
  _id: string;
  title: string;
  description: string;
  assignedTo: string | { _id: string; name: string };
  dueDate: string;
  reminderAt?: string | null;
  priority: TaskPriority;
  status: TaskStatus;
};

const initialTasks: Task[] = [
  {
    _id: "1",
    title: "Follow up with new customer",
    description: "Contact the customer regarding their enquiry.",
    assignedTo: "Sales Representative",
    dueDate: "2026-12-26",
    priority: "high",
    status: "pending",
  },
  {
    _id: "2",
    title: "Prepare sales proposal",
    description: "Prepare and review the quotation.",
    assignedTo: "Sales Representative",
    dueDate: "2026-12-27",
    priority: "medium",
    status: "in-progress",
  },
  {
    _id: "3",
    title: "Update customer information",
    description: "Verify and update customer details.",
    assignedTo: "Sales Representative",
    dueDate: "2026-12-29",
    priority: "low",
    status: "completed",
  },
];
const initialActivities: Activity[] = [
  {
    _id: "1",
    type: "call",
    title: "Customer Follow-up Call",
    description: "Discussed the customer's requirements and pricing.",
    activityDate: "2026-12-23T10:30:00",
  },
  {
    _id: "2",
    type: "meeting",
    title: "Client Business Meeting",
    description: "Discussed the proposal and next steps.",
    activityDate: "2026-12-23T12:00:00",
  },
  {
    _id: "3",
    type: "email",
    title: "Proposal Sent",
    description: "Sent the updated business proposal to the client.",
    activityDate: "2026-12-23T14:00:00",
  },
];

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [activities, setActivities] = useState<Activity[]>(initialActivities);
  const [showActivityForm, setShowActivityForm] = useState(false);
  const [activityType, setActivityType] = useState<ActivityType>("call");
  const [activityTitle, setActivityTitle] = useState("");
  const [activityDescription, setActivityDescription] = useState("");
  const [filter, setFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");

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
  const upcomingReminders = tasks.filter(
    (task) =>
        task.status !== "completed" &&
        new Date(task.dueDate + "T00:00:00") >= new Date(new Date().toDateString())
    );

    const overdueTasks = tasks.filter(
    (task) =>
        task.status !== "completed" &&
        new Date(task.dueDate + "T00:00:00") < new Date(new Date().toDateString())
    );

  function addTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const newTask: Task = {
      _id: Date.now().toString(),
      title: title.trim(),
      description: description.trim(),
      assignedTo: "You",
      dueDate,
      priority,
      status: "pending",
    };

    setTasks((current) => [newTask, ...current]);
    setTitle("");
    setDescription("");
    setDueDate("");
    setPriority("medium");
    setShowForm(false);
  }

  function completeTask(id: string) {
    setTasks((current) =>
      current.map((task) =>
        task._id === id ? { ...task, status: "completed" } : task
      )
    );
  }
  function addActivity(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const newActivity: Activity = {
        _id: Date.now().toString(),
        type: activityType,
        title: activityTitle.trim(),
        description: activityDescription.trim(),
        activityDate: new Date().toISOString(),
    };

    setActivities((current) =>
        [newActivity, ...current].sort(
        (a, b) =>
            new Date(b.activityDate).getTime() -
            new Date(a.activityDate).getTime()
        )
    );

    setActivityTitle("");
    setActivityDescription("");
    setActivityType("call");
    setShowActivityForm(false);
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
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-indigo-600">
              CREAREMIND CRM / Member 4
            </p>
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
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5">
                <h2 className="text-lg font-bold text-blue-900">
                Upcoming Reminders
                </h2>
                <p className="mt-1 text-3xl font-bold text-blue-700">
                {upcomingReminders.length}
                </p>
                <p className="mt-1 text-sm text-blue-700">
                Tasks due today or later
                </p>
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
                    Assigned to: {typeof task.assignedTo === "string" ? task.assignedTo : task.assignedTo.name} · Due: {task.dueDate}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${priorityStyles[task.priority]}`}>
                    {task.priority}
                  </span>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[task.status]}`}>
                    {task.status}
                  </span>
                  {task.status !== "completed" && (
                    <button
                      onClick={() => completeTask(task._id)}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold hover:bg-slate-50"
                    >
                      Complete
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
                        {new Date(activity.activityDate).toISOString().replace("T", " ").slice(0, 16)}
                    </p>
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
