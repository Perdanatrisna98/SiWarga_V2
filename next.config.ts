import type { NextConfig } from "next";
import os from "node:os";

// Ambil semua IPv4 non-internal dari laptop (Wi-Fi, Ethernet, dll).
// Ini membuat akses dev dari HP tetap diizinkan meskipun IP laptop berubah.
const localAddresses = Object.values(os.networkInterfaces())
  .flatMap((interfaces) => interfaces ?? [])
  .filter((item) => item.family === "IPv4" && !item.internal)
  .map((item) => item.address);

// Sertakan IP persis dan wildcard subnet (contoh: 192.168.101.*)
const allowedDevOrigins = [
  ...new Set(
    localAddresses.flatMap((address) => [
      address,
      address.replace(/\.\d+$/, ".*"),
    ]),
  ),
];

const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
let configuredAppHost: string | undefined;
let configuredAppHostname: string | undefined;

if (configuredAppUrl) {
  try {
    const parsedAppUrl = new URL(configuredAppUrl);
    if (parsedAppUrl.protocol === "http:" || parsedAppUrl.protocol === "https:") {
      configuredAppHost = parsedAppUrl.host;
      configuredAppHostname = parsedAppUrl.hostname;
    }
  } catch {
    // Abaikan URL yang belum valid; konfigurasi Midtrans akan memvalidasinya.
  }
}

const nextConfig: NextConfig = {
  // ffmpeg-static resolves its binary relative to its installed package path.
  // Keep it external so Next does not move the entry point into .next bundles.
  serverExternalPackages: ["ffmpeg-static"],
  experimental: {
    agentFeedback: true,
    serverActions: {
      bodySizeLimit: "6mb",
      // Dev Tunnels pada setup ini mengirim Origin lokal tetapi meneruskan
      // x-forwarded-host publik. Izinkan localhost hanya saat development,
      // serta host publik yang dikonfigurasi untuk tunnel.
      allowedOrigins: [
        ...(process.env.NODE_ENV === "development"
          ? ["localhost:3000", "127.0.0.1:3000"]
          : []),
        ...(configuredAppHost ? [configuredAppHost] : []),
      ],
    },
  },
  allowedDevOrigins: configuredAppHostname
    ? [...new Set([...allowedDevOrigins, configuredAppHostname])]
    : allowedDevOrigins,
};

export default nextConfig;
