import { AnimatedNumber } from "../../components/ui/AnimatedNumber";
import { priceFlowSpec, type LbCurrency } from "./format";

export function PriceFlow({
  value,
  currency = "TWD",
  className,
}: {
  value: number | null | undefined;
  currency?: LbCurrency;
  className?: string;
}) {
  if (value == null || !Number.isFinite(value) || value < 0) {
    return <span className="text-ink-4">—</span>;
  }
  if (value === 0) {
    return <span className={className}>免費</span>;
  }
  const spec = priceFlowSpec(value, currency);
  return (
    <AnimatedNumber
      locales="en-US"
      value={spec.value}
      prefix={spec.prefix}
      format={spec.format}
      className={className}
    />
  );
}
