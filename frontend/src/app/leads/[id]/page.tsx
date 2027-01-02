
"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import StateMessage from "@/components/ui/StateMessage";
import { apiRequest } from "@/services/api";
import ConvertLead from "./ConvertLead";
import { getToken as readToken, getUser } from "@/services/session";

const fields = [
  { name: "name", label: "Lead name", type: "text" },
  { name: "email", label: "Email", type: "email" },
  { name: "phone", label: "Phone", type: "tel" },
  { name: "companyName", label: "Company name", type: "text" },
  { name: "source", label: "Source", type: "text" },
] as const;

type Lead = Partial<
  Record<(typeof fields)[number]["name"] | "notes" | "status", string>
>;

type Activity = {
  _id: string;
  type: "call" | "meeting" | "email" | "note";
  title: string;
  description: string;
  activityDate: string;
  createdBy?: string | { _id: string; name: string; email: string };
  relatedLead?: string | { _id: string };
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

export default function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [lead, setLead] = useState<Lead | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const [activities, setActivities] = useState<Activity[]>([]);
  const [activityLoading, setActivityLoading] = useState(true);
  const [activityLoadError, setActivityLoadError] = useState("");
  const [currentUser, setCurrentUser] = useState<ReturnType<typeof getUser>>(null);

  const [showActivityForm, setShowActivityForm] = useState(false);
  const [activityType, setActivityType] =
    useState<Activity["type"]>("call");
  const [activityTitle, setActivityTitle] = useState("");
  const [activityDescription, setActivityDescription] = useState("");
  const [activityError, setActivityError] = useState("");
  const [activityBusy, setActivityBusy] = useState(false);

  const [editingActivityId, setEditingActivityId] =
    useState<string | null>(null);
  const [editActivityTitle, setEditActivityTitle] = useState("");
  const [editActivityDescription, setEditActivityDescription] = useState("");
  const [editActivityType, setEditActivityType] =
    useState<Activity["type"]>("call");

  useEffect(() => {
    let isMounted = true;

    setCurrentUser(getUser());
    setLead(null);
    setError("");
    setActivities([]);
    setActivityLoading(true);
    setActivityLoadError("");

    async function loadLead() {
      try {
        const result = await apiRequest<{ data: Lead }>(
          `/api/leads/${id}`,
          {},
          getToken()
        );

        if (isMounted) {
          setLead(result.data);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error ? err.message : "Could not load the lead."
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

        const leadActivities = result.activities.filter((activity) =>
          typeof activity.relatedLead === "string"
            ? activity.relatedLead === id
            : activity.relatedLead?._id === id
        );

        setActivities(sortActivities(leadActivities));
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

    loadLead();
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
      const result = await apiRequest<{
        data: Lead;
        duplicates: { name: string }[];
      }>(
        `/api/leads/${id}`,
        { method: "PATCH", body: JSON.stringify(data) },
        getToken()
      );

      setLead(result.data);

      const names = result.duplicates.map((d) => d.name).join(", ");

      setMessage(
        names
          ? `Changes saved. Possible duplicate of: ${names}`
          : "Changes saved."
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save the changes."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleArchive() {
    if (!window.confirm("Archive this lead?")) return;

    setBusy(true);
    setError("");

    try {
      await apiRequest(`/api/leads/${id}`, { method: "DELETE" }, getToken());
      router.push("/leads");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not archive the lead."
      );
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
            title: activityTitle.trim(),
            description: activityDescription.trim(),
            relatedLead: id,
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

  async function handleUpdateActivity(activityId: string) {
    if (!editActivityTitle.trim()) {
      setActivityError("Activity title cannot be empty.");
      return;
    }

    setActivityBusy(true);
    setActivityError("");

    try {
      const response = await apiRequest<{ activity: Activity }>(
        `/api/activities/${activityId}`,
        {
          method: "PUT",
          body: JSON.stringify({
            type: editActivityType,
            title: editActivityTitle.trim(),
            description: editActivityDescription.trim(),
          }),
        },
        getToken()
      );

      setActivities((previous) =>
        sortActivities(
          previous.map((activity) =>
            activity._id === activityId ? response.activity : activity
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
    if (!window.confirm("Delete this activity?")) return;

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

  return (
    <div className="max-w-3xl p-6">
      <Link href="/leads" className="underline">
        Back to leads
      </Link>

      <h2 className="my-4 text-2xl font-bold">Lead Details</h2>

      {!lead ? (
        <StateMessage message={error || "Loading lead..."} />
      ) : (
        <>
          <form onSubmit={handleSave} className="space-y-3">
            {fields.map((field) => (
              <label key={field.name} className="block">
                {field.label}
                <input
                  name={field.name}
                  type={field.type}
                  required={field.name === "name"}
                  defaultValue={lead[field.name] ?? ""}
                  className="mt-1 w-full rounded border px-3 py-2"
                />
              </label>
            ))}

            {lead.status === "Converted" ? (
              <p>Status: Converted</p>
            ) : (
              <label className="block">
                Status
                <select
                  name="status"
                  defaultValue={lead.status}
                  className="mt-1 w-full rounded border bg-transparent px-3 py-2"
                >
                  {["New", "Contacted", "Qualified"].map((s) => (
                    <option key={s} value={s} className="text-black">
                      {s}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="block">
              Notes
              <textarea
                name="notes"
                rows={3}
                maxLength={1000}
                defaultValue={lead.notes ?? ""}
                className="mt-1 w-full rounded border px-3 py-2"
              />
            </label>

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
              <form
                onSubmit={handleAddActivity}
                className="mb-6 space-y-3"
              >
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
                  onChange={(event) =>
                    setActivityDescription(event.target.value)
                  }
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
                No activities recorded for this lead yet.
              </p>
            ) : (
              <div className="space-y-4">
                {activities.map((activity) => {
                  const isCreator =
                    typeof activity.createdBy === "string"
                      ? activity.createdBy === currentUser?.id
                      : activity.createdBy?._id === currentUser?.id;

                  const canManageActivity =
                    currentUser?.role === "manager" || isCreator;

                  return (
                    <article
                      key={activity._id}
                      className="border-l-2 border-blue-500 pl-4"
                    >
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

                      {editingActivityId === activity._id && (
                        <div className="mt-3 space-y-3 rounded border p-3">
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
                            className="w-full rounded border px-3 py-2"
                          />

                          <textarea
                            value={editActivityDescription}
                            onChange={(event) =>
                              setEditActivityDescription(event.target.value)
                            }
                            placeholder="Description"
                            rows={3}
                            className="w-full rounded border px-3 py-2"
                          />

                          <div className="flex gap-3">
                            <button
                              type="button"
                              disabled={activityBusy}
                              onClick={() =>
                                handleUpdateActivity(activity._id)
                              }
                              className="rounded bg-blue-600 px-3 py-2 text-white disabled:opacity-50"
                            >
                              {activityBusy ? "Saving..." : "Save"}
                            </button>

                            <button
                              type="button"
                              disabled={activityBusy}
                              onClick={() => {
                                setEditingActivityId(null);
                                setActivityError("");
                              }}
                              className="rounded border px-3 py-2"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}

                      {canManageActivity &&
                        editingActivityId !== activity._id && (
                          <div className="mt-3 flex gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingActivityId(activity._id);
                                setEditActivityTitle(activity.title);
                                setEditActivityDescription(
                                  activity.description || ""
                                );
                                setEditActivityType(activity.type);
                                setActivityError("");
                              }}
                              className="text-sm text-blue-600 underline"
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              disabled={activityBusy}
                              onClick={() =>
                                handleDeleteActivity(activity._id)
                              }
                              className="text-sm text-red-600 underline disabled:opacity-50"
                            >
                              Delete
                            </button>
                          </div>
                        )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {lead?.status === "Qualified" && (
        <ConvertLead
          leadId={id}
          defaultTitle={`${lead.companyName || lead.name} deal`}
        />
      )}
    </div>
  );
}
