import React from "react";

import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "flex h-10 w-full rounded-md border bg-transparent px-3 py-2 text-base transition-colors",
        "bg-[#1a1a1a] border-[#444] text-[#e0e0e0]",
        "placeholder:text-[#888]",
        "focus:outline-none focus:border-[#0084ff] focus:ring-2 focus:ring-[#0084ff]/20",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "selection:bg-[#0084ff]/30 selection:text-[#e0e0e0]",
        "file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-[#e0e0e0]",
        "md:text-sm",
        className
      )}
      {...props}
    />
  );
}

export { Input };
