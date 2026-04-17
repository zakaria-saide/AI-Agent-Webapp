import imgImage2 from "../../imports/image-7.png";
import { twMerge } from 'tailwind-merge';

export function Logo({ className }: { className?: string }) {
  return (
    <div className={twMerge("content-stretch flex items-center relative shrink-0", className)} data-name="Logo">
      <div className="size-full relative shrink-0" data-name="image 2">
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <img alt="Mowajih Logo" className="object-contain w-full h-full" src={imgImage2} />
        </div>
      </div>
    </div>
  );
}