"use client";

import { useState } from "react";
import type { StatusPost } from "@/api/types";
import { Logo } from "@/components/Logo";

/** The post's picture, or its Malayalam tag when there is none to show. */
export function PostImage({ post, className, small }: { post: Pick<StatusPost, "imageUrl" | "tag">; className?: string; small?: boolean }) {
  const [failed, setFailed] = useState<string | null>(null);
  if (post.imageUrl && failed !== post.imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- any web address is allowed, which next/image cannot be set up for
      <img src={post.imageUrl} alt="" loading="lazy" onError={() => setFailed(post.imageUrl)} className={`w-full bg-leaf-soft object-cover ${className}`} />
    );
  }
  if (small) return <div className={`grid place-items-center bg-leaf ${className}`}><Logo className="size-6" /></div>;
  return (
    <div className={`grid w-full place-items-center bg-leaf p-4 text-center text-white ${className}`}>
      <span lang="ml" className="line-clamp-2 text-xl leading-snug font-semibold">{post.tag.ml}</span>
    </div>
  );
}
