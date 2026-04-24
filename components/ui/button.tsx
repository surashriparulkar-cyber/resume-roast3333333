import { cn } from "@/lib/utils";
import { ButtonHTMLAttributes } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary";
}

export function Button({ className, variant = "primary", ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "px-4 py-2 rounded-lg font-medium transition-colors",
        variant === "primary" && "bg-red-500 text-white hover:bg-red-600",
        variant === "secondary" && "bg-gray-100 text-gray-900 hover:bg-gray-200",
        className
      )}
      {...props}
    />
  );
}
