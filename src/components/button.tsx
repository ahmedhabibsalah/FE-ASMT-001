import type { ComponentProps } from "react";

const VARIANTS = {
  primary: "bg-blue-700 text-white enabled:hover:bg-blue-800",
  secondary:
    "border border-slate-300 bg-white text-slate-800 enabled:hover:bg-slate-100",
  danger: "bg-red-700 text-white enabled:hover:bg-red-800",
};

interface ButtonProps extends ComponentProps<"button"> {
  variant?: keyof typeof VARIANTS;
}

export function Button({
  variant = "primary",
  type = "button",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`rounded-md px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
