"use client";

import { type ComponentProps, memo } from "react";
import { Streamdown } from "streamdown";
import { cn } from "@/lib/utils";

export type ResponseProps = ComponentProps<typeof Streamdown>;

export const Response = memo(function Response({
  className,
  ...props
}: ResponseProps) {
  return (
    <Streamdown
      className={cn("chat-markdown min-w-0 w-full", className)}
      {...props}
    />
  );
});
