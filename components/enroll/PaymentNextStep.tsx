"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ACADEMY } from "@/data/academy";
import { cn, formatMoney } from "@/lib/format";
import { verifyCheckout } from "@/lib/payments";
import { useStore } from "@/lib/store";
import type { EnrollmentRequest } from "@/types";

// Обяснява на родителя какво означава текущият статус на плащането и каква е следващата стъпка.
// Особено важно за „в_проверка“: Stripe е приел плащането, но финалното потвърждение
// идва от сървъра (webhook) — родителят не трябва да плаща повторно.

interface Step {
  tone: "ok" | "wait" | "action";
  title: string;
  lines: string[];
}

function describe(r: EnrollmentRequest): Step {
  const phone = ACADEMY.phones[0];
  const contact = `${phone?.value ?? ""} или ${ACADEMY.email}`;
  if (r.paymentStatus === "платено") {
    return {
      tone: "ok",
      title: "Плащането е потвърдено",
      lines: [
        `Получихме ${formatMoney(r.amount)}. Не е нужно да правите нищо повече за плащането.`,
        "Следваща стъпка: проверяваме документите и ви изпращаме графика и групата на имейла.",
      ],
    };
  }
  if (r.paymentStatus === "в_проверка") {
    return r.paymentMethod === "card"
      ? {
          tone: "wait",
          title: "Плащането с карта се потвърждава",
          lines: [
            "Платежният оператор прие плащането, но окончателното потвърждение към нашата система още не е пристигнало.",
            "Моля, не плащайте повторно — ако сумата е удържана, тя е при нас.",
            `Статусът обикновено се сменя до няколко минути. Ако до 1 работен ден не стане „Платено“, свържете се с нас: ${contact}.`,
          ],
        }
      : {
          tone: "wait",
          title: "Сверяваме банковия превод",
          lines: [
            `Платежното е прикачено. Сверяваме превода по основание „${r.paymentReference}“.`,
            "Банковите преводи пристигат до 1–2 работни дни. Ще ви уведомим по имейл, когато го потвърдим.",
          ],
        };
  }
  return r.paymentMethod === "card"
    ? {
        tone: "action",
        title: "Мястото е резервирано — остава плащането",
        lines: ["Завършете плащането с карта, за да потвърдим записването. Ако предпочитате, можете да платите и по банков път."],
      }
    : {
        tone: "action",
        title: "Очакваме банковия превод",
        lines: [`Наредете превода с основание „${r.paymentReference}“ и изпратете платежното на ${ACADEMY.email}.`],
      };
}

export function PaymentNextStep({ r }: { r: EnrollmentRequest }) {
  const { dispatch } = useStore();
  const [checking, setChecking] = useState(false);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const step = describe(r);
  const canRecheck = r.paymentMethod === "card" && r.paymentStatus === "в_проверка" && !!r.checkoutSessionId;

  return (
    <div
      role="status"
      className={cn(
        "mt-5 rounded-2xl p-4 ring-1",
        step.tone === "ok" ? "bg-mint-soft ring-ok/30" : step.tone === "wait" ? "bg-lavender-soft ring-violet/25" : "bg-lime-soft ring-lime/50",
      )}
    >
      <p className="flex items-center gap-2 font-bold text-ink">
        <span
          aria-hidden
          className={cn("size-2.5 rounded-full", step.tone === "ok" ? "bg-ok" : step.tone === "wait" ? "animate-pulse bg-violet" : "bg-lime-chip-ink")}
        />
        {step.title}
      </p>
      <ul className="mt-2 space-y-1.5 text-[15px] text-ink">
        {step.lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      {canRecheck && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button
            size="sm"
            variant="secondary"
            disabled={checking}
            onClick={async () => {
              setChecking(true);
              const status = await verifyCheckout(r.checkoutSessionId!);
              dispatch({ type: "payment", id: r.id, status });
              setCheckedAt(new Date().toLocaleTimeString("bg-BG", { hour: "2-digit", minute: "2-digit" }));
              setChecking(false);
            }}
          >
            {checking ? "Проверявам…" : "Провери статуса отново"}
          </Button>
          {checkedAt && <span className="text-sm text-ink-3">Последна проверка: {checkedAt}</span>}
        </div>
      )}
    </div>
  );
}
