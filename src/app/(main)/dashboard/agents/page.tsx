import { AgentsConsole } from "./_components/agents-console";

export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <AgentsConsole />
    </div>
  );
}
