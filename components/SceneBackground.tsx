"use client";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { supabase } from "@/lib/supabase";

const VapeScene = dynamic(() => import("./VapeScene"), { ssr: false });

export default function SceneBackground() {
  const progress = useRef(0);
  const pointer = useRef({ x: 0, y: 0 });
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("settings")
      .select("logo_url")
      .eq("id", 1)
      .single()
      .then(({ data }) => setLogoUrl(data?.logo_url ?? null));
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.current = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
    };
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0">
      <VapeScene progress={progress} pointer={pointer} logoUrl={logoUrl} />
    </div>
  );
}