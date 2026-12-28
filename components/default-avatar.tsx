import Image from "next/image";

import { cn } from "@/lib/utils";

// Shown wherever a user or doctor has no photo, or the photo fails to load.
// alt is empty because the person's name is always written next to it.
export default function DefaultAvatar({ className }: { className?: string }) {
  return (
    <Image
      src="/default-avatar.svg"
      alt=""
      width={96}
      height={96}
      unoptimized
      className={cn("shrink-0 object-cover", className)}
    />
  );
}
