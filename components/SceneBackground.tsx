"use client";
import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";

const VapeScene = dynamic(() => import("./VapeScene"), { ssr: false });

export default function SceneBackground() {
  const progress = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.current = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0">
      <VapeScene progress={progress} />
    </div>
  );
}