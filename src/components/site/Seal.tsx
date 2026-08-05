import Image from "next/image";

/**
 * Official RDC 8 – IMS mark. The white badge keeps it legible on the dark
 * footer as well as the white header.
 */
export default function Seal({
  className = "h-11 w-11",
}: {
  className?: string;
}) {
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white p-0.5 ring-1 ring-slate-200/70 ${className}`}
    >
      <Image
        src="/images/rdc8-mark.png"
        alt="Regional Development Council VIII seal"
        width={96}
        height={96}
        className="h-full w-full object-contain"
        priority
      />
    </span>
  );
}
