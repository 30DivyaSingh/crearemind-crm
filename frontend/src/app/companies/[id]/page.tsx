
"use client";

import { getToken as readToken, getUser } from "@/services/session";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import StateMessage from "@/components/ui/StateMessage";
import { apiRequest } from "@/services/api";

const fields = [
  { name: "name", label: "Company name", type: "text", required: true },
  { name: "industry", label: "Industry", type: "text" },
  { name: "website", label: "Website", type: "text" },
  { name: "email", label: "Email", type: "email" },
  { name: "phone", label: "Phone", type: "tel" },
  { name: "address", label: "Address", type: "text" },
] as const;

type Company = Partial<Record<(typeof fields)[number]["name"], string>>;

type Activity = {
  _id: string;
  type: "call" | "meeting" | "email" | "note";
  title: string;
  description: string;
  activityDate: string;
  createdBy?: string | { _id: string; name: string; email: string };
  relatedCompany?: string | { _id: string };
};

const getToken = () => readToken() ?? undefined;

function formatActivityDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

  return date.toLocaleString("en-IN");
}

function sortActivities(activities: Activity[]) {
  return [...activities].sort((a, b) => {
    const dateA = new Date(a.activityDate).getTime();
    const dateB = new Date(b.activityDate).getTime();

    return (
      (Number.isFinite(dateB) ? dateB : 0) -
      (Number.isFinite(dateA) ? dateA : 0)
    );
  });
}

export default function CompanyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [company, setCompany] = useState<Company | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const [activities, setActivities] = useState<Activity[]>([]);
  const [activityLoading, setActivityLoading] = useState(true);
  const [activityLoadError, setActivityLoadError] = useState("");
  const [currentUser, setCurrentUser] = useState<ReturnType<typeof getUser>>(null);

  const [showActivityForm, setShowActivityForm] = useState(false);
  const [activityType, setActivityType] = useState<Activity["type"]>("call");
  const [activityTitle, setActivityTitle] = useState("");
  const [activityDescription, setActivityDescription] = useState("");
  const [activityError, setActivityError] = useState("");
  const [activityBusy, setActivityBusy] = useState(false);

  const [editingActivityId, setEditingActivityId] = useState<string | null>(null);
  const [editActivityType, setEditActivityType] = useState<Activity["type"]>("call");
  const [editActivityTitle, setEditActivityTitle] = useState("");
  const [editActivityDescription, setEditActivityDescription] = useState("");

  useEffect(() => {
    let isMounted = true;

    setCurrentUser(getUser());
    setCompany(null);
    setError("");
    setActivities([]);
    setActivityLoading(true);
    setActivityLoadError("");

    async function loadCompany() {
      try {
        const result = await apiRequest<{ data: Company }>(
          `/api/companies/${id}`,
          {},
          getToken()
        );

        if (isMounted) {
          setCompany(result.data);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load the company."
          );
        }
      }
    }

    async function loadActivities() {
      try {
        const result = await apiRequest<{ activities: Activity[] }>(
          "/api/activities",
          {},
          getToken()
        );

        if (!isMounted) return;

        const companyActivities = result.activities.filter((activity) =>
          typeof activity.relatedCompany === "string"
            ? activity.relatedCompany === id
            : activity.relatedCompany?._id === id
        );

        setActivities(sortActivities(companyActivities));
      } catch (err) {
        if (isMounted) {
          setActivityLoadError(
            err instanceof Error
              ? err.message
              : "Could not load the activity timeline."
          );
        }
      } finally {
        if (isMounted) {
          setActivityLoading(false);
        }
      }
    }

    loadCompany();
    loadActivities();

    return () => {
      isMounted = false;
    };
  }, [id]);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    const data = Object.fromEntries(new FormData(event.currentTarget));

    try {
      await apiRequest(
        `/api/companies/${id}`,
        { method: "PATCH", body: JSON.stringify(data) },
        getToken()
      );
      setMessage("Changes saved.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save the changes."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleAddActivity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActivityBusy(true);
    setActivityError("");

    try {
      const response = await apiRequest<{ activity: Activity }>(
        "/api/activities",
        {
          method: "POST",
          body: JSON.stringify({
            type: activityType,
            title: activityTitle,
            description: activityDescription,
            relatedCompany: id,
          }),
        },
        getToken()
      );

      setActivities((previous) =>
        sortActivities([response.activity, ...previous])
      );

      setActivityTitle("");
      setActivityDescription("");
      setActivityType("call");
      setShowActivityForm(false);
    } catch (err) {
      setActivityError(
        err instanceof Error ? err.message : "Could not add the activity."
      );
    } finally {
      setActivityBusy(false);
    }
  }

  function startEditingActivity(activity: Activity) {
    setEditingActivityId(activity._id);
    setEditActivityType(activity.type);
    setEditActivityTitle(activity.title);
    setEditActivityDescription(activity.description || "");
    setActivityError("");
  }

  function cancelEditingActivity() {
    setEditingActivityId(null);
    setActivityError("");
  }

  async function handleUpdateActivity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editingActivityId) return;

    setActivityBusy(true);
    setActivityError("");

    try {
      const response = await apiRequest<{ activity: Activity }>(
        `/api/activities/${editingActivityId}`,
        {
          method: "PUT",
          body: JSON.stringify({
            type: editActivityType,
            title: editActivityTitle,
            description: editActivityDescription,
          }),
        },
        getToken()
      );

      setActivities((previous) =>
        sortActivities(
          previous.map((activity) =>
            activity._id === editingActivityId ? response.activity : activity
          )
        )
      );

      setEditingActivityId(null);
    } catch (err) {
      setActivityError(
        err instanceof Error ? err.message : "Could not update the activity."
      );
    } finally {
      setActivityBusy(false);
    }
  }

  async function handleDeleteActivity(activityId: string) {
    if (!window.confirm("Delete this activity? This action cannot be undone.")) {
      return;
    }

    setActivityBusy(true);
    setActivityError("");

    try {
      await apiRequest(
        `/api/activities/${activityId}`,
        { method: "DELETE" },
        getToken()
      );

      setActivities((previous) =>
        previous.filter((activity) => activity._id !== activityId)
      );

      if (editingActivityId === activityId) {
        setEditingActivityId(null);
      }
    } catch (err) {
      setActivityError(
        err instanceof Error ? err.message : "Could not delete the activity."
      );
    } finally {
      setActivityBusy(false);
    }
  }

  function canManageActivity(activity: Activity) {
    const creatorId =
      typeof activity.createdBy === "string"
        ? activity.createdBy
        : activity.createdBy?._id;

    return currentUser?.role === "manager" || creatorId === currentUser?.id;
  }

  async function handleArchive() {
    if (!window.confirm("Archive this company?")) return;

    setBusy(true);
    setError("");

    try {
      await apiRequest(`/api/companies/${id}`, { method: "DELETE" }, getToken());
      router.push("/companies");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not archive the company."
      );
      setBusy(false);
    }
  }

  return (
    <div className="max-w-md p-6">
      <Link href="/companies" className="underline">
        Back to companies
      </Link>

      <h2 className="my-4 text-2xl font-bold">Company Details</h2>

      {!company ? (
        <StateMessage message={error || "Loading company..."} />
      ) : (
        <>
          <form onSubmit={handleSave} className="space-y-3">
            {fields.map((field) => (
              <label key={field.name} className="block">
                {field.label}
                <input
                  name={field.name}
                  type={field.type}
                  required={"required" in field}
                  defaultValue={company[field.name] ?? ""}
                  className="mt-1 w-full rounded border px-3 py-2"
                />
              </label>
            ))}

            {error && (
              <p role="alert" className="text-red-500">
                {error}
              </p>
            )}

            {message && (
              <p role="status" className="text-green-500">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="rounded bg-blue-600 px-4 py-2 text-white"
            >
              Save changes
            </button>

            <button
              type="button"
              onClick={handleArchive}
              disabled={busy}
              className="ml-4 rounded bg-red-600 px-4 py-2 text-white"
            >
              Archive
            </button>
          </form>

          <section className="mt-8 rounded-xl border p-5">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-bold">Activity Timeline</h3>

              <button
                type="button"
                onClick={() => {
                  setShowActivityForm(!showActivityForm);
                  setActivityError("");
                }}
                className="rounded bg-blue-600 px-4 py-2 text-white"
              >
                {showActivityForm ? "Cancel" : "Add Activity"}
              </button>
            </div>

            {activityError && (
              <p role="alert" className="mb-4 text-red-500">
                {activityError}
              </p>
            )}

            {showActivityForm && (
              <form onSubmit={handleAddActivity} className="mb-6 space-y-3">
                <select
                  value={activityType}
                  onChange={(event) =>
                    setActivityType(event.target.value as Activity["type"])
                  }
                  className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-gray-900"
                >
                  <option value="call">Call</option>
                  <option value="meeting">Meeting</option>
                  <option value="email">Email</option>
                  <option value="note">Note</option>
                </select>

                <input
                  value={activityTitle}
                  onChange={(event) => setActivityTitle(event.target.value)}
                  placeholder="Activity title"
                  required
                  className="w-full rounded border px-3 py-2"
                />

                <textarea
                  value={activityDescription}
                  onChange={(event) => setActivityDescription(event.target.value)}
                  placeholder="Description (optional)"
                  rows={3}
                  className="w-full rounded border px-3 py-2"
                />

                <button
                  type="submit"
                  disabled={activityBusy}
                  className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
                >
                  {activityBusy ? "Saving..." : "Save Activity"}
                </button>
              </form>
            )}

            {activityLoading ? (
              <p className="text-gray-500">Loading activities...</p>
            ) : activityLoadError ? (
              <p role="alert" className="text-red-500">
                Could not load the Activity Timeline: {activityLoadError}
              </p>
            ) : activities.length === 0 ? (
              <p className="text-gray-500">
                No activities recorded for this company yet.
              </p>
            ) : (
              <div className="space-y-4">
                {activities.map((activity) => (
                  <article
                    key={activity._id}
                    className="border-l-2 border-blue-500 pl-4"
                  >
                    {editingActivityId === activity._id ? (
                      <form
                        onSubmit={handleUpdateActivity}
                        className="space-y-3"
                      >
                        <select
                          value={editActivityType}
                          onChange={(event) =>
                            setEditActivityType(
                              event.target.value as Activity["type"]
                            )
                          }
                          className="w-full rounded border px-3 py-2"
                        >
                          <option value="call">Call</option>
                          <option value="meeting">Meeting</option>
                          <option value="email">Email</option>
                          <option value="note">Note</option>
                        </select>

                        <input
                          value={editActivityTitle}
                          onChange={(event) =>
                            setEditActivityTitle(event.target.value)
                          }
                          placeholder="Activity title"
                          required
                          className="w-full rounded border px-3 py-2"
                        />

                        <textarea
                          value={editActivityDescription}
                          onChange={(event) =>
                            setEditActivityDescription(event.target.value)
                          }
                          placeholder="Description (optional)"
                          rows={3}
                          className="w-full rounded border px-3 py-2"
                        />

                        <div className="flex gap-2">
                          <button
                            type="submit"
                            disabled={activityBusy}
                            className="rounded bg-blue-600 px-3 py-2 text-white disabled:opacity-50"
                          >
                            {activityBusy ? "Saving..." : "Save"}
                          </button>

                          <button
                            type="button"
                            onClick={cancelEditingActivity}
                            disabled={activityBusy}
                            className="rounded border px-3 py-2"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-blue-50 px-2 py-1 text-sm font-medium text-blue-700">
                            {activity.type.toUpperCase()}
                          </span>

                          <h4 className="font-semibold">{activity.title}</h4>
                        </div>

                        <p className="mt-1 text-sm text-gray-500">
                          {formatActivityDate(activity.activityDate)}
                        </p>

                        {activity.description && (
                          <p className="mt-2 whitespace-pre-wrap">
                            {activity.description}
                          </p>
                        )}

                        {canManageActivity(activity) && (
                          <div className="mt-3 flex gap-2">
                            <button
                              type="button"
                              onClick={() => startEditingActivity(activity)}
                              disabled={activityBusy}
                              className="rounded border border-blue-600 px-3 py-1 text-sm text-blue-600 disabled:opacity-50"
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteActivity(activity._id)}
                              disabled={activityBusy}
                              className="rounded border border-red-600 px-3 py-1 text-sm text-red-600 disabled:opacity-50"
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
