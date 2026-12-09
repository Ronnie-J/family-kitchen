import type { ComponentType, SVGProps } from "react";

/**
 * Icons for the shopping catalogue categories (copied from kitchen-dashboard src/icons/shopping.tsx).
 * 24×24, round lines, stroke width 2, colour = currentColor.
 */
function Icon({ children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      {children}
    </svg>
  );
}

type I = (p: SVGProps<SVGSVGElement>) => React.JSX.Element;

/** Carrot with top. */
const Groent: I = (p) => (
  <Icon {...p}>
    <path d="M14.5 9.5 5 19c-.6.6-1.6 0-1.3-.8L8.5 7.5a3 3 0 0 1 4.9-1l1.1 1.1a3 3 0 0 1 0 4.2" />
    <path d="M14 6.5c0-2 1-3.5 3-4M15.5 8c1.5-1 3.5-1 5 .5M15 7.5 19 3.5" />
    <path d="M8 13l2 2M10.5 10.5l1.5 1.5" />
  </Icon>
);
/** Apple with leaf. */
const Frugt: I = (p) => (
  <Icon {...p}>
    <path d="M12 7.5c-1.5-1-5-1.5-6.5 1.5S5 17 7.5 19.5c1.5 1.5 3 1 4.5.5 1.5.5 3 1 4.5-.5C19 17 20 12 18.5 9S13.5 6.5 12 7.5Z" />
    <path d="M12 7.5c0-2 .5-3.5 2-4.5" />
    <path d="M13 5c1.5-1.5 3.5-1.5 4.5-1-.5 1.5-2.5 2.5-4.5 1Z" />
  </Icon>
);
/** Milk carton and egg. */
const Mejeri: I = (p) => (
  <Icon {...p}>
    <path d="M6 9 8 6V3h5v3l2 3v11a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V9Z" />
    <path d="M6 9h9M8 6h5" />
    <path d="M19 14c1.2 0 2 1.6 2 3.3S20.1 21 19 21s-2-1.9-2-3.7.8-3.3 2-3.3Z" />
  </Icon>
);
/** Loaf of bread. */
const Brod: I = (p) => (
  <Icon {...p}>
    <path d="M4 11a4 4 0 0 1 3-6.8h10A4 4 0 0 1 20 11v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8Z" />
    <path d="M9 9.5l1.5 1.5M13 9.5l1.5 1.5M9 14l1.5 1.5M13 14l1.5 1.5" />
  </Icon>
);
/** Fish. */
const Kod: I = (p) => (
  <Icon {...p}>
    <path d="M3 12c3-4.5 8-6 12.5-3.5L20 6v12l-4.5-2.5C11 18 6 16.5 3 12Z" />
    <circle cx="8" cy="11" r="0.6" fill="currentColor" />
    <path d="M11 9.5c.7 1.5.7 3.5 0 5" />
  </Icon>
);
/** Tin can. */
const Kolonial: I = (p) => (
  <Icon {...p}>
    <ellipse cx="12" cy="5.5" rx="6" ry="2" />
    <path d="M6 5.5v13c0 1.1 2.7 2 6 2s6-.9 6-2v-13" />
    <path d="M6 10c0 1.1 2.7 2 6 2s6-.9 6-2M6 15c0 1.1 2.7 2 6 2s6-.9 6-2" />
  </Icon>
);
/** Spice shaker. */
const Krydderier: I = (p) => (
  <Icon {...p}>
    <path d="M8 8h8v11a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V8Z" />
    <path d="M8.5 8 9 4.5a1.5 1.5 0 0 1 1.5-1.3h3a1.5 1.5 0 0 1 1.5 1.3L15.5 8" />
    <path d="M11 5.5h0M13 5.5h0" />
    <path d="M10.5 13h3" />
  </Icon>
);
/** Bottle (ketchup/dressing). */
const Saucer: I = (p) => (
  <Icon {...p}>
    <path d="M10 2.5h4V6l2.5 3.5a3 3 0 0 1 .5 1.7V20a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 20v-8.8a3 3 0 0 1 .5-1.7L10 6V2.5Z" />
    <path d="M7 13h10v4H7z" />
  </Icon>
);
/** Snowflake. */
const Frost: I = (p) => (
  <Icon {...p}>
    <path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6" />
    <path d="m9.5 4 2.5 2 2.5-2M9.5 20l2.5-2 2.5 2M4 10.5l3-.5 1-3M20 13.5l-3 .5-1 3M4 13.5l3 .5 1 3M20 10.5l-3-.5-1-3" />
  </Icon>
);
/** Steaming cup. */
const Drikke: I = (p) => (
  <Icon {...p}>
    <path d="M4 10h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-5Z" />
    <path d="M17 11.5h1.5a2.5 2.5 0 0 1 0 5H16.5" />
    <path d="M8 3.5c-.8 1 .8 2 0 3M12 3.5c-.8 1 .8 2 0 3" />
  </Icon>
);
/** Wrapped sweet. */
const Snacks: I = (p) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M8.6 9.8 4 8l1 4-1 4 4.6-1.8M15.4 9.8 20 8l-1 4 1 4-4.6-1.8" />
    <path d="M10.5 10.5c1 .5 2 1.8 2.5 3" />
  </Icon>
);
/** Spray bottle. */
const Rengoring: I = (p) => (
  <Icon {...p}>
    <path d="M8 10h7l1 3v7a1.5 1.5 0 0 1-1.5 1.5h-6A1.5 1.5 0 0 1 7 20v-7l1-3Z" />
    <path d="M9 10V7h5v3" />
    <path d="M9 4.5h6l1.5 2.5H14M14 4.5V7" />
    <path d="M19 4.5h1.5M19 7h2M19 9.5h1.5" />
  </Icon>
);
/** Toothbrush. */
const Pleje: I = (p) => (
  <Icon {...p}>
    <path d="M4 20 15 9" />
    <path d="M14 10l-2.5-2.5L17 2a1.8 1.8 0 0 1 2.5 0l.5.5a1.8 1.8 0 0 1 0 2.5L14 10Z" />
    <path d="M14.5 4.5l1 1M16.5 2.5l1 1M17 7l1 1" />
  </Icon>
);

/** Icon and colour per category id (ids from src/lib/shoppingCatalog.ts). */
export const shoppingCategoryIcons: Record<string, { Icon: ComponentType<SVGProps<SVGSVGElement>>; color: string }> = {
  groent: { Icon: Groent, color: "#D9774F" },
  frugt: { Icon: Frugt, color: "#B3412F" },
  mejeri: { Icon: Mejeri, color: "#2F8DC4" },
  brod: { Icon: Brod, color: "#A8641B" },
  kod: { Icon: Kod, color: "#2F6E68" },
  kolonial: { Icon: Kolonial, color: "#7A6A3A" },
  krydderier: { Icon: Krydderier, color: "#B3412F" },
  saucer: { Icon: Saucer, color: "#C04F68" },
  frost: { Icon: Frost, color: "#1F72A3" },
  drikke: { Icon: Drikke, color: "#6B4A2F" },
  snacks: { Icon: Snacks, color: "#C04F68" },
  rengoring: { Icon: Rengoring, color: "#2F7A5B" },
  pleje: { Icon: Pleje, color: "#3F8F5F" },
};
