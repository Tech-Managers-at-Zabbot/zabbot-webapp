/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import React, { useEffect, useId, useRef, useState } from "react";

// Generic Table Component
interface Column {
  key: string;
  header: string;
  width?: string;
  align?: "left" | "center" | "right";
  render?: (value: any, row: any) => React.ReactNode;
}

interface TableProps {
  columns: Column[];
  data: any[];
  headerBackground?: string;
  headerTextColor?: string;
  rowBackground?: string;
  alternateRowBackground?: string;
  borderColor?: string;
  className?: string;
  horizontalScrollLabel?: string;
}

const Table: React.FC<TableProps> = ({
  columns,
  data,
  headerBackground = "#FFFBEA",
  headerTextColor = "#1F2937",
  rowBackground = "#FFFFFF",
  alternateRowBackground = "#F9FAFB",
  borderColor = "#E5E7EB",
  className = "",
  horizontalScrollLabel,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const scrollHintId = useId();
  const [scrollHint, setScrollHint] = useState<"left" | "right" | null>(null);

  useEffect(() => {
    if (!horizontalScrollLabel) return;
    const container = scrollRef.current;
    const table = tableRef.current;
    if (!container || !table) return;

    const updateScrollHint = () => {
      const overflow = container.scrollWidth - container.clientWidth;
      const remaining = overflow - container.scrollLeft;
      setScrollHint(overflow <= 1 ? null : remaining > 1 ? "right" : container.scrollLeft > 1 ? "left" : null);
    };
    updateScrollHint();
    container.addEventListener("scroll", updateScrollHint, { passive: true });
    window.addEventListener("resize", updateScrollHint);
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateScrollHint) : null;
    observer?.observe(container);
    observer?.observe(table);
    return () => {
      container.removeEventListener("scroll", updateScrollHint);
      window.removeEventListener("resize", updateScrollHint);
      observer?.disconnect();
    };
  }, [horizontalScrollLabel]);
  const getAlignment = (align?: string) => {
    switch (align) {
      case "center":
        return "text-center";
      case "right":
        return "text-right";
      default:
        return "text-left";
    }
  };

  return (
    <>
      {horizontalScrollLabel && scrollHint && (
        <p className="mb-2 flex items-center justify-end gap-1 text-sm text-[#4A5565]" id={scrollHintId}>
          {scrollHint === "right" ? "Scroll right to see more" : "Scroll left to see earlier columns"}
          <span aria-hidden="true">{scrollHint === "right" ? "→" : "←"}</span>
        </p>
      )}
      <div
        ref={scrollRef}
        className={`w-full border-[#FEF3C6] border rounded-lg overflow-x-auto ${horizontalScrollLabel ? "min-w-0" : ""} ${className}`}
        tabIndex={horizontalScrollLabel && scrollHint ? 0 : undefined}
        role={horizontalScrollLabel ? "region" : undefined}
        aria-label={horizontalScrollLabel}
        aria-describedby={horizontalScrollLabel && scrollHint ? scrollHintId : undefined}
      >
        <table
          ref={tableRef}
          className="w-full rounded-full border-collapse"
          style={{ fontFamily: "Lexend" }}
        >
          {/* Table Header */}
          <thead className="bg-red-900 rounded-lg">
            <tr style={{ backgroundColor: headerBackground }}>
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={`px-6 py-4 font-[500] text-base ${getAlignment(
                    column.align
                  )}`}
                  style={{
                    color: headerTextColor,
                    width: column.width,
                    borderBottom: `1px solid ${borderColor}`,
                  }}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>

          {/* Table Body */}
          <tbody>
            {data.map((row, rowIndex) => (
              <tr
                key={rowIndex}
                style={{
                  backgroundColor:
                    rowIndex % 2 === 0 ? rowBackground : alternateRowBackground,
                }}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`px-6 py-5 text-[15px] font-[400] text-[#4B5563] ${getAlignment(
                      column.align
                    )}`}
                    style={{
                      borderBottom: `1px solid ${borderColor}`,
                    }}
                  >
                    {column.render
                      ? column.render(row[column.key], row)
                      : row[column.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
};

export default Table;
