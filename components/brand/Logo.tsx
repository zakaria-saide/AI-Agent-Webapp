"use client";

import { twMerge } from "tailwind-merge";
import Image from "next/image";

export function Logo({ className }: { className?: string }) {
  return (
    <div
      className={twMerge(
        "content-stretch flex items-center relative shrink-0",
        className,
      )}
      data-name="Logo"
    >
      <div className="size-full relative shrink-0" data-name="image 2">
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <Image
            alt="Mowajih Logo"
            className="object-contain w-full h-full"
            src="/assets/image-7.png"
            fill
          />
        </div>
      </div>
    </div>
  );
}
