"use client";

interface PointsBadgeProps {
  points: number;
  size?: "sm" | "md";
}

export const PointsBadge = ({ points, size = "md" }: PointsBadgeProps) => {
  const colorClass =
    points === 3
      ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300"
      : points === 1
      ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
      : "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300";

  const sizeClass = size === "sm" ? "text-xs px-2 py-0.5" : "text-sm px-2 py-1";

  return (
    <span className={`font-bold rounded ${colorClass} ${sizeClass}`}>
      {points === 3 && "⭐ "}
      {points === 1 && "✅ "}
      {points === 0 && "❌ "}
      +{points}
    </span>
  );
};
