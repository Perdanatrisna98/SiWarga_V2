"use client";

import { useLayoutEffect, useRef } from "react";

export function VillageIllustration() {
  const illustrationRef = useRef<SVGSVGElement>(null);

  useLayoutEffect(() => {
    const lines = illustrationRef.current?.querySelectorAll<SVGGeometryElement>(
      ".auth-village-lines > *",
    );

    lines?.forEach((line, index) => {
      line.setAttribute("pathLength", "1");
      line.style.setProperty("--auth-delay", `${index * 0.045}s`);
    });
  }, []);

  return (
    <svg
      ref={illustrationRef}
      className="w-full overflow-visible"
      viewBox="0 0 540 330"
      role="img"
      aria-label="Ilustrasi rumah dan lingkungan warga saat matahari terbit"
    >
      <circle className="auth-sun" cx="440" cy="58" r="23" />
      <g className="auth-village-lines">
        <path d="M6 290H534" />
        <path d="M28 192 95 128l67 64Z" />
        <rect x="40" y="192" width="110" height="98" />
        <rect x="80" y="236" width="28" height="54" />
        <rect x="50" y="210" width="22" height="22" />
        <path d="M61 210v22M50 221h22M118 210h22v22h-22zM129 210v22M118 221h22" />
        <path d="M170 290V108M154 124h32M182 202 200 160h120l18 42Z" />
        <rect x="190" y="202" width="140" height="88" />
        <path d="M190 202q10 14 20 0t20 0t20 0t20 0t20 0t20 0t20 0" />
        <rect x="205" y="246" width="110" height="14" />
        <rect x="230" y="166" width="60" height="22" />
        <circle cx="222" cy="238" r="5" />
        <circle cx="238" cy="238" r="5" />
        <circle cx="296" cy="238" r="5" />
        <path d="M340 290V110M326 124h28M352 184l65-66 65 66Z" />
        <rect x="365" y="184" width="105" height="106" />
        <rect x="400" y="234" width="34" height="56" />
        <rect x="378" y="206" width="24" height="24" />
        <path d="M390 206v24M378 218h24M417 148a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM446 122h14v28h-14z" />
        <path d="M170 124Q100 142 24 128M170 124q85 32 170 0M340 124q60 16 130-4" />
        <path d="M505 290v-50m0 0q-30-10-42 20m42-20q30-10 42 20m-42-20q-20-30-46-25m46 25q20-30 46-25" />
      </g>
      <text className="auth-village-label" x="260" y="182" textAnchor="middle">
        SIWARGA
      </text>
      <g aria-hidden="true">
        <circle className="auth-smoke auth-smoke-one" cx="457" cy="116" r="5" />
        <circle className="auth-smoke auth-smoke-two" cx="457" cy="116" r="5" />
        <circle className="auth-smoke auth-smoke-three" cx="457" cy="116" r="5" />
      </g>
      <image
        className="auth-bird"
        href="/image/siwarga-flight-mark.png"
        x="45"
        y="60"
        width="42"
        height="22"
        aria-hidden="true"
      />
    </svg>
  );
}
