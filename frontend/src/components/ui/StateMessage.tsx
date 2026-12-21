export default function StateMessage({ message }: { message: string }) {
  return <p className="rounded border border-dashed p-6 text-center">{message}</p>;
}