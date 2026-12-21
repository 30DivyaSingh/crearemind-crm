import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import SearchBar from "@/components/ui/SearchBar";
import StateMessage from "@/components/ui/StateMessage";

export default function Home() {
  return (
    <div className="flex flex-col items-start gap-4 p-6">
      <SearchBar placeholder="Search..." />
      <Card title="Total Leads (sample)" value={25} />
      <Button>Export</Button>
      <StateMessage message="No records found" />
    </div>
  );
}