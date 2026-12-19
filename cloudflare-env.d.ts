import type { D1Database } from "@cloudflare/workers-types";

declare global {
  interface CloudflareEnv {
    DB: D1Database;
    NEXT_PUBLIC_PROPERTY_NAME?: string;
    NEXT_PUBLIC_LOCATION_AREA?: string;
    NEXT_PUBLIC_ADMIN_WHATSAPP?: string;
    NEXT_PUBLIC_INSTAGRAM?: string;
    NEXT_PUBLIC_BANK_ACCOUNT?: string;
  }
}

export {};
