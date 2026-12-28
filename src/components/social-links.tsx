import { Instagram } from "lucide-react";
import { SOCIAL_LINKS } from "@/lib/site";

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5 2.59 2.59 0 0 1-2.59-2.59 2.59 2.59 0 0 1 3.37-2.47V9.7a5.68 5.68 0 0 0-6.46 5.62A5.67 5.67 0 0 0 9.86 21a5.68 5.68 0 0 0 5.68-5.68V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3a4.3 4.3 0 0 1-3.24-1.48Z" />
    </svg>
  );
}

const ICONS = { instagram: Instagram, tiktok: TikTokIcon } as const;

/** Enlaces a las redes de Lorena (los mismos que van en sameAs para Google). */
export function SocialLinks({ className = "" }: { className?: string }) {
  return (
    <ul className={`flex items-center justify-center gap-3 ${className}`}>
      {SOCIAL_LINKS.map((social) => {
        const Icon = ICONS[social.id];
        return (
          <li key={social.id}>
            <a
              href={social.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${social.label} de Lorena Bahos (${social.handle})`}
              className="grid h-11 w-11 place-items-center rounded-full border border-foreground/15 text-foreground/70 transition hover:border-gold hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              <Icon className="h-[18px] w-[18px]" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
