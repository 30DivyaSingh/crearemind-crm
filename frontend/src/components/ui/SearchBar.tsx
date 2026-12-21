export default function SearchBar({ placeholder }: { placeholder: string }) {
  return (
    <input
      type="search"
      aria-label={placeholder}
      placeholder={placeholder}
      className="w-full max-w-sm rounded border px-3 py-2"
    />
  );
}