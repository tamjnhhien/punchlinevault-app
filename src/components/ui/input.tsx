import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/* 16px text on touch layouts stops iOS from zooming into the field. */
const field =
  "w-full rounded-md border border-control bg-background px-3 text-base placeholder:text-muted focus-visible:border-ring focus-visible:outline-1 focus-visible:outline-offset-0 aria-invalid:border-danger md:text-sm";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(field, "h-11 md:h-9", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(field, "field-sizing-content min-h-20 resize-none py-2.5 leading-relaxed", className)}
      {...props}
    />
  );
}

export function NativeSelect({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(field, "h-11 md:h-9", className)} {...props} />;
}

export function Label({ className, ...props }: ComponentProps<"label">) {
  return <label className={cn("mb-1.5 block text-sm font-medium", className)} {...props} />;
}

export function FieldError({ id, children }: { id: string; children?: string }) {
  return children ? (
    <p id={id} role="alert" className="mt-1.5 text-sm text-danger">
      {children}
    </p>
  ) : null;
}
