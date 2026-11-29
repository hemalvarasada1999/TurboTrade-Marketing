import type { ComponentType, SVGProps } from "react";
import { Facebook, Instagram, Linkedin } from "lucide-react";

import { TelegramIcon, WhatsAppIcon, XIcon } from "@/lib/socialIcons";

/* ══════════════ SOCIAL PROFILES ══════════════
   Profile URLs and the WhatsApp number come from VITE_* env vars (.env locally,
   Project Settings → Environment Variables on Vercel), like the details in
   company.ts. vite.config.ts fails the build if any is missing. The footer
   renders this list, so nothing else needs touching when a handle changes.
   The icons are in socialIcons.tsx. */

type IconProps = SVGProps<SVGSVGElement>;

const env = import.meta.env;

/* Click-to-chat for the floating button. wa.me wants the number in full
   international form with digits only, so the env value may be written any
   way ("+91 98765 43210"). The optional message pre-fills the visitor's first
   message; they can edit it before sending. */
const whatsappMessage = env.VITE_WHATSAPP_MESSAGE?.trim();
export const WHATSAPP_CHAT_URL =
  `https://wa.me/${env.VITE_WHATSAPP_NUMBER.replace(/\D/g, "")}` +
  (whatsappMessage ? `?text=${encodeURIComponent(whatsappMessage)}` : "");

export type SocialLink = {
  label: string;
  href: string;
  Icon: ComponentType<IconProps>;
};

export const SOCIAL_LINKS: readonly SocialLink[] = [
  { label: "X", href: env.VITE_SOCIAL_X_URL, Icon: XIcon },
  { label: "Instagram", href: env.VITE_SOCIAL_INSTAGRAM_URL, Icon: Instagram },
  { label: "Facebook", href: env.VITE_SOCIAL_FACEBOOK_URL, Icon: Facebook },
  { label: "LinkedIn", href: env.VITE_SOCIAL_LINKEDIN_URL, Icon: Linkedin },
  { label: "Telegram", href: env.VITE_SOCIAL_TELEGRAM_URL, Icon: TelegramIcon },
  {
    label: "WhatsApp Channel",
    href: env.VITE_SOCIAL_WHATSAPP_CHANNEL_URL,
    Icon: WhatsAppIcon,
  },
];
