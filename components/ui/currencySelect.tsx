import type { CurrencyOption } from "@/lib/currency";
import type { ComponentProps } from "react";
import { NativeSelect } from "./nativeSelect";

type CurrencySelectProps = ComponentProps<"select"> & {
  options: CurrencyOption[];
  placeholder?: string;
};

export default function CurrencySelect({
  options,
  placeholder,
  ...props
}: CurrencySelectProps) {
  return (
    <NativeSelect {...props}>
      {placeholder && <option value="" disabled>{placeholder}</option>}
      {options.map(({ code, label }) => <option key={code} value={code}>{label}</option>)}
    </NativeSelect>
  );
}
