"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

// These sizes match the existing card layouts, not the viewport. Leave the
// Next.js optimizer in place: it negotiates WebP and caches resized variants.
export const DASHBOARD_THUMBNAIL_SIZES = {
  progress: "(min-width: 640px) 194px, 170px",
  journeyCarousel: "300px",
  grid: "(min-width: 1800px) 20vw, 320px",
  journeySteps: "278px",
} as const;

type ThumbnailProps = {
  src?: string | null;
  fallbackSrc: string;
  alt: string;
  sizes: string;
  className: string;
  important?: boolean;
  carousel?: boolean;
};

// Match the existing Next image allowlist without rewriting Cloudinary paths,
// versions, transformations, or query parameters. Invalid input must not throw
// during next/image render (onError only covers requests).
function usableSource(value: string | null | undefined, fallback: string): string {
  const src = typeof value === "string" ? value.trim() : "";
  if (src.startsWith("/") && !src.startsWith("//") && !src.includes("\\")) return src;
  try {
    const url = new URL(src);
    if ((url.protocol === "https:" || url.protocol === "http:") &&
        url.hostname === "res.cloudinary.com" && !url.username && !url.password &&
        !url.port) return src;
  } catch {
    // Missing/malformed source: use the existing local fallback.
  }
  return fallback;
}

export default function DashboardThumbnail(props: ThumbnailProps) {
  // A new source gets fresh loading/error state even when the card is reused.
  const src = usableSource(props.src, props.fallbackSrc);
  return <ThumbnailContent key={src} {...props} src={src} />;
}

function ThumbnailContent({
  src,
  fallbackSrc,
  alt,
  sizes,
  className,
  important = false,
  carousel = false,
}: ThumbnailProps & { src: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [fallbackFailed, setFallbackFailed] = useState(false);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [nativeLazy, setNativeLazy] = useState(false);

  // Native lazy loading alone can eagerly fetch many horizontal neighbors.
  // IntersectionObserver observes the actual clipped, scrollable viewport.
  useEffect(() => {
    if (!carousel || visible) return;
    const element = containerRef.current;
    if (!element) return;
    if (typeof IntersectionObserver === "undefined") {
      // Older browsers still get the native lazy image and a stable layout.
      setNativeLazy(true);
      setVisible(true);
      return;
    }
    let active = true;
    const observer = new IntersectionObserver((entries) => {
      if (active && entries.some((entry) => entry.isIntersecting)) {
        setVisible(true);
        observer.disconnect();
      }
    }, { root: null, rootMargin: "0px", threshold: 0 });
    observer.observe(element);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [carousel, visible]);

  const imageSrc = failedSrc === src ? fallbackSrc : src;
  const unavailable = fallbackFailed || (failedSrc === src && src === fallbackSrc);
  const loaded = loadedSrc === imageSrc;
  const shouldMount = !carousel || visible;

  return (
    <div ref={containerRef} className={`absolute inset-0 ${className} overflow-hidden`}>
      {!loaded && (
        <div
          className="absolute inset-0 bg-[#E5E7EB]"
          role={unavailable ? "img" : undefined}
          aria-label={unavailable ? `${alt} (image unavailable)` : undefined}
          aria-hidden={unavailable ? undefined : true}
        />
      )}
      {shouldMount && !unavailable && (
        <Image
          key={imageSrc}
          src={imageSrc}
          alt={alt}
          fill
          sizes={sizes}
          loading={(!carousel && important) || (carousel && !nativeLazy) ? "eager" : "lazy"}
          fetchPriority={important ? "high" : "auto"}
          className={`${className} ${loaded ? "" : "opacity-0"}`}
          onLoad={() => setLoadedSrc(imageSrc)}
          onError={() => {
            if (imageSrc === fallbackSrc) setFallbackFailed(true);
            else setFailedSrc(src);
          }}
        />
      )}
    </div>
  );
}
