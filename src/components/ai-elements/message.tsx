import type { UIMessage } from "ai";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps, HTMLAttributes } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export type MessageProps = HTMLAttributes<HTMLDivElement> & {
  from: UIMessage["role"];
};

export const Message = ({ className, from, ...props }: MessageProps) => (
  <div
    className={cn(
      "group flex w-full min-w-0 flex-col",
      from === "user" ? "is-user items-end" : "is-assistant items-start",
      className,
    )}
    {...props}
  />
);

const messageContentVariants = cva(
  "min-w-0 text-sm leading-relaxed sm:text-base",
  {
    variants: {
      variant: {
        contained: [
          "max-w-[90%] rounded-xl border px-4 py-3",
          "group-[.is-user]:bg-secondary",
          "group-[.is-assistant]:bg-card",
        ],
        flat: [
          "group-[.is-user]:max-w-[90%]",
          "sm:group-[.is-user]:max-w-[80%]",
          "group-[.is-user]:rounded-xl",
          "group-[.is-user]:border",
          "group-[.is-user]:bg-secondary",
          "group-[.is-user]:px-4",
          "group-[.is-user]:py-3",
          "group-[.is-assistant]:w-full",
          "group-[.is-assistant]:text-foreground",
        ],
      },
    },
    defaultVariants: {
      variant: "flat",
    },
  },
);

export type MessageContentProps = HTMLAttributes<HTMLDivElement> &
  VariantProps<typeof messageContentVariants>;

export const MessageContent = ({
  children,
  className,
  variant,
  ...props
}: MessageContentProps) => (
  <div
    className={cn(messageContentVariants({ variant }), className)}
    {...props}
  >
    {children}
  </div>
);

export type MessageAvatarProps = ComponentProps<typeof Avatar> & {
  src: string;
  name?: string;
};

export const MessageAvatar = ({
  src,
  name,
  className,
  ...props
}: MessageAvatarProps) => (
  <Avatar className={cn("size-8 border", className)} {...props}>
    <AvatarImage src={src} alt="" />
    <AvatarFallback className="bg-secondary text-xs">
      {name?.slice(0, 2).toUpperCase() || "ME"}
    </AvatarFallback>
  </Avatar>
);
