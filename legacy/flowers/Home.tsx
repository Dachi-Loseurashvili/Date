"use client";

import { useState } from "react";
import { ConfirmationScreen } from "@/legacy/flowers/components/ConfirmationScreen";
import { DatePlanner } from "@/legacy/flowers/components/DatePlanner";
import { InvitationCard } from "@/legacy/flowers/components/InvitationCard";
import { MusicPlayer } from "@/legacy/flowers/components/MusicPlayer";
import type { FLOWERS_COPY, FATE_WHEEL_OPTIONS } from "@/legacy/flowers/lib/content";
import type { DatePlan, DateType } from "@/legacy/flowers/lib/plan";

type Screen = "invitation" | "planner" | "confirmation";

export default function Home({ copy, dateOptions, fateOptions }: {
  copy: typeof FLOWERS_COPY;
  dateOptions: readonly DateType[];
  fateOptions: typeof FATE_WHEEL_OPTIONS;
}) {
  const [screen, setScreen] = useState<Screen>("invitation");
  const [confirmedPlan, setConfirmedPlan] = useState<DatePlan | null>(null);
  const [webhookConfigured, setWebhookConfigured] = useState(false);

  function handlePlanComplete(plan: DatePlan, configured: boolean) {
    setConfirmedPlan(plan);
    setWebhookConfigured(configured);
    setScreen("confirmation");
  }

  function resetFlow() {
    setConfirmedPlan(null);
    setWebhookConfigured(false);
    setScreen("invitation");
  }

  return (
    <main className="date-bg relative flex min-h-svh items-center justify-center overflow-x-hidden px-4 py-6 sm:px-6">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-purple-400 via-fuchsia-300 to-sky-300" />
      <section className="relative w-full max-w-md transition-all duration-300 ease-out sm:max-w-[31.5rem]">
        <div className="mx-auto mb-4 w-full max-w-[16rem] lg:absolute lg:-left-[18rem] lg:top-0 lg:mx-0 lg:mb-0">
          <MusicPlayer />
        </div>

        {screen === "invitation" ? (
          <InvitationCard copy={copy.invitation} onAccept={() => setScreen("planner")} />
        ) : null}

        {screen === "planner" ? (
          <DatePlanner copy={copy.planner} dateOptions={dateOptions} fateOptions={fateOptions} onComplete={handlePlanComplete} />
        ) : null}

        {screen === "confirmation" && confirmedPlan ? (
          <ConfirmationScreen
            copy={copy.confirmation}
            configured={webhookConfigured}
            onReset={resetFlow}
            plan={confirmedPlan}
          />
        ) : null}
      </section>
    </main>
  );
}
