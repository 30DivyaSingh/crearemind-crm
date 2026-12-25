type Item = { label: string; value: number };

export default function BarChart({ title, data }: { title: string; data: Item[] }) {
  const max = Math.max(...data.map((item) => item.value), 1);

  return (
    <div className="rounded-lg border p-4">
      <h3 className="mb-3 font-semibold">{title}</h3>
      {data.map((item) => (
        <div key={item.label} className="mb-2">
          <div className="flex justify-between text-sm">
            <span>{item.label}</span>
            <span>{item.value.toLocaleString("en-IN")}</span>
          </div>
          <div
            className="h-3 rounded bg-slate-700"
            style={{ width: `${(item.value / max) * 100}%` }}
          />
        </div>
      ))}
    </div>
  );
}