import { cn } from "@/lib/utils";
import type { CurrencyOption } from "@/lib/currency";
import type { ComponentProps } from "react";

type CurrencySelectProps = ComponentProps<"select"> & {
  options: CurrencyOption[];
  placeholder?: string;
};

export default function CurrencySelect({
  options,
  placeholder,
  className,
  ...props
}: CurrencySelectProps) {
  return (
    <select
      className={cn(
        "h-10 w-full min-w-0 rounded-md border border-gray-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-950 disabled:opacity-50 dark:border-gray-800 dark:bg-gray-950 dark:focus:ring-gray-300",
        className
      )}
      {...props}
    >
      {placeholder && <option value="" disabled>{placeholder}</option>}
      {options.map(({ code, label }) => <option key={code} value={code}>{label}</option>)}
    </select>
  );
}
