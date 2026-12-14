import type { SVGProps } from "react";
import type { IconDefinition } from "./icon-catalog";

type IconGlyphProps = Omit<SVGProps<SVGSVGElement>, "width" | "height" | "strokeWidth"> & {
  icon: IconDefinition;
  size?: number | string;
  strokeWidth?: number;
};

/** Renders the original 3marh icon drawings from the single icon catalog. */
export function IconGlyph({ icon, size = 24, strokeWidth = 1.75, ...props }: IconGlyphProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {icon.accent?.map((d, index) => (
        <path key={`accent-${index}`} d={d} fill="currentColor" fillOpacity={0.13} stroke="none" />
      ))}
      {icon.paths.map((d, index) => (
        <path key={`path-${index}`} d={d} />
      ))}
      {icon.circles?.map(([cx, cy, r], index) => (
        <circle key={`circle-${index}`} cx={cx} cy={cy} r={r} />
      ))}
      {icon.solid?.map((d, index) => (
        <path key={`solid-${index}`} d={d} fill="currentColor" stroke="none" />
      ))}
      {icon.dots?.map(([cx, cy, r], index) => (
        <circle key={`dot-${index}`} cx={cx} cy={cy} r={r} fill="currentColor" stroke="none" />
      ))}
    </svg>
  );
}
