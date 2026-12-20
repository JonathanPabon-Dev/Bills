import { cva } from "class-variance-authority";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground hover:bg-primary/90",
        accent:
          "rounded-full bg-accent font-semibold text-accent-foreground hover:bg-accent/85",
        success: "bg-success text-success-foreground hover:bg-success/90",
        danger: "bg-danger text-danger-foreground hover:bg-danger/90",
        outline: "border border-border bg-field text-foreground hover:bg-muted",
        ghost: "text-foreground hover:bg-muted",
        muted: "bg-muted text-foreground hover:bg-border",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-9 rounded-md px-3 md:h-8",
        md: "h-10 px-4 py-2",
        lg: "h-11 rounded-md px-5",
        icon: "size-10 md:size-9",
        iconSm: "size-9 md:size-8",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);
