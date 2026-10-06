"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import { BACKEND_URL } from "@shared/lib/config";

type OptimizedImageProps = Omit<ImageProps, "src"> & {
  src: string;
  fallbackClassName?: string;
};

export default function OptimizedImage({
  src,
  alt,
  className,
  fallbackClassName,
  ...props
}: OptimizedImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={fallbackClassName ?? `bg-gray-100 ${className ?? ""}`}
        aria-label={alt}
        role="img"
      />
    );
  }

  const isLocal = src.startsWith("/") && !src.startsWith("//");

  if (isLocal) {
    return (
      <Image
        src={src}
        alt={alt}
        className={className}
        onError={() => setFailed(true)}
        {...props}
      />
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
      unoptimized={!src.includes(BACKEND_URL)}
      {...props}
    />
  );
}
