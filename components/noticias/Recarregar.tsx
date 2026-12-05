"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Enquanto a primeira busca de notícias roda, recarrega a página algumas vezes. */
export function Recarregar({ segundos = 4, vezes = 8 }: { segundos?: number; vezes?: number }) {
  const router = useRouter();
  useEffect(() => {
    let feitas = 0;
    const id = setInterval(() => {
      feitas += 1;
      router.refresh();
      if (feitas >= vezes) clearInterval(id);
    }, segundos * 1000);
    return () => clearInterval(id);
  }, [router, segundos, vezes]);
  return null;
}
