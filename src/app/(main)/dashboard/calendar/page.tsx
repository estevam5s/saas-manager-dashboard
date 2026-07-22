import { CalendarBoard } from "./_components/calendar-board";
import { SaasCalendar } from "./_components/saas-calendar";

export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <CalendarBoard />
      <SaasCalendar />
    </div>
  );
}
