import { ChevronDown } from "lucide-react";
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type NativeSelectProps = ComponentPropsWithoutRef<"select"> & {
  compact?: boolean;
  leadingIcon?: ReactNode;
};

export const NativeSelect = forwardRef<HTMLSelectElement, NativeSelectProps>(
  ({ compact, leadingIcon, className, children, ...props }, ref) => (
    <div className={cn("group relative min-w-0", compact ? "shrink-0" : "w-full")}>
      {leadingIcon && (
        <span aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 muted group-has-[:disabled]:opacity-60">
          {leadingIcon}
        </span>
      )}
      <select
        ref={ref}
        className={cn(
          "field-control cursor-pointer appearance-none pe-10",
          compact && "min-h-10 rounded-full py-1.5 pe-9 text-sm",
          leadingIcon && "ps-9",
          className
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 muted group-has-[:disabled]:opacity-60" />
    </div>
  )
);

NativeSelect.displayName = "NativeSelect";
