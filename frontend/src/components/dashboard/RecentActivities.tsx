import { recentActivities } from "@/services/sampleData";

export default function RecentActivities() {
  return (
    <div className="mt-6 rounded-lg border p-4">
      <h3 className="mb-3 font-semibold">Recent Activities</h3>
      <ul>
        {recentActivities.map((activity) => (
          <li key={activity.id} className="flex justify-between gap-4 border-b py-2">
            <span>{activity.text}</span>
            <span className="text-sm opacity-70">{activity.date}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}