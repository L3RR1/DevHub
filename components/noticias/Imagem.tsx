"use client";
/* eslint-disable @next/next/no-img-element -- imagens de sites externos, sem otimização do Next */

import { useEffect, useRef, useState } from "react";

/** Imagem de outro site que some se não carregar (alguns sites bloqueiam o uso fora deles). */
export function Imagem({ src, className, largura, altura }: { src: string; className: string; largura?: number; altura?: number }) {
  const ref = useRef<HTMLImageElement>(null);
  const [falhou, setFalhou] = useState(false);
  useEffect(() => {
    // O erro pode ter acontecido antes da hidratação.
    const img = ref.current;
    if (img?.complete && img.naturalWidth === 0) setFalhou(true);
  }, []);
  if (falhou) return null;
  return (
    <img
      ref={ref}
      src={src}
      alt=""
      className={className}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      width={largura}
      height={altura}
      onError={() => setFalhou(true)}
    />
  );
}
