export default function Card({ title, value }: { title: string; value: string | number }) {
  return (
    <div className="rounded-lg border p-4 shadow-sm">
      <p className="text-sm opacity-70">{title}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </div>
  );
}