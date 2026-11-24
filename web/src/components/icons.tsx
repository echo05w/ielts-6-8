import type { SVGProps } from "react";

/** Small line-icon set (24x24, 1.75 stroke). Decorative by default: pass a title where an icon stands alone. */
const PATHS: Record<string, string> = {
  home: "M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10M10 19.5v-5h4v5",
  route: "M6 4v9a4 4 0 0 0 4 4h4a4 4 0 0 1 4 4M6 4a2 2 0 1 0 0-.01M18 21a2 2 0 1 0 0-.01",
  pen: "M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20ZM14 7l3 3",
  users: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14a6.5 6.5 0 0 1 3.5 6",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20.5a7.5 7.5 0 0 1 15 0",
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  book: "M5 4.5A1.5 1.5 0 0 1 6.5 3H19v16H6.5A1.5 1.5 0 0 0 5 20.5v-16ZM5 20.5A1.5 1.5 0 0 0 6.5 22H19M9 7.5h6",
  headphones: "M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H5.5A1.5 1.5 0 0 1 4 18.5V14ZM20 14h-3v6h1.5a1.5 1.5 0 0 0 1.5-1.5V14Z",
  mic: "M12 15a3.5 3.5 0 0 0 3.5-3.5V6a3.5 3.5 0 0 0-7 0v5.5A3.5 3.5 0 0 0 12 15ZM6 11.5a6 6 0 0 0 12 0M12 17.5V21M9 21h6",
  notebook: "M6 3h12v18H6zM9 3v18M12 8h3.5M12 12h3.5",
  check: "M4 12.5l5 5L20 6.5",
  clipboard: "M9 4h6v3H9zM7 5.5H5.5v15h13v-15H17M9 13l2 2 4-4.5",
  send: "M21 3 3 10.5l6.5 2.5L12 20l2-5.5L21 3ZM9.5 13l11-10",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3 2",
  arrow: "M5 12h14M13 6l6 6-6 6",
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, className, title, ...rest }: { name: IconName; className?: string; title?: string } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className ?? "h-6 w-6"}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      {...rest}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
