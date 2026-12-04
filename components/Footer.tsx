import { whatsappLink, WHATSAPP_NUMBER, SOCIALS, CONTACT, LEGAL_NOTICE } from "@/lib/config";

const socialList = [
  { key: "instagram", label: "Instagram" },
  { key: "tiktok", label: "TikTok" },
  { key: "facebook", label: "Facebook" },
] as const;

export default function Footer({
  storeName,
  logoUrl,
  tagline,
}: {
  storeName: string;
  logoUrl: string | null;
  tagline: string;
}) {
  const socials = socialList.filter((s) => SOCIALS[s.key]);

  return (
    <footer id="contacto" className="border-t border-white/10 bg-zinc-950/90 px-6 pb-8 pt-14">
      <div className="mx-auto grid max-w-6xl gap-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-3">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt={storeName} className="h-10 w-10 rounded-xl object-contain" />
            ) : (
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-fuchsia-500 to-cyan-400 font-black text-black">
                {storeName.charAt(0)}
              </div>
            )}
            <span className="text-lg font-bold">{storeName}</span>
          </div>
          {tagline && <p className="mt-4 text-sm text-zinc-400">{tagline}</p>}
        </div>

        <div>
          <p className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-300">Tienda</p>
          <ul className="space-y-2 text-sm text-zinc-400">
            <li><a href="/#inicio" className="transition hover:text-fuchsia-400">Inicio</a></li>
            <li><a href="/#productos" className="transition hover:text-fuchsia-400">Productos</a></li>
            <li>
              <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="transition hover:text-fuchsia-400">
                Contacto
              </a>
            </li>
          </ul>
        </div>

        <div>
          <p className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-300">Contacto</p>
          <ul className="space-y-2 text-sm text-zinc-400">
            <li>
              <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="transition hover:text-[#25D366]">
                💬 WhatsApp +{WHATSAPP_NUMBER}
              </a>
            </li>
            {CONTACT.email && <li>✉️ {CONTACT.email}</li>}
            {CONTACT.horario && <li>🕐 {CONTACT.horario}</li>}
            {CONTACT.zona && <li>📍 {CONTACT.zona}</li>}
          </ul>
          {socials.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {socials.map((s) => (
                <a
                  key={s.key}
                  href={SOCIALS[s.key]}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-white/10 px-4 py-1.5 text-xs text-zinc-300 transition hover:border-fuchsia-500 hover:text-fuchsia-400"
                >
                  {s.label}
                </a>
              ))}
            </div>
          )}
        </div>

        <div>
          <p className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-300">Medios de pago</p>
          <div className="flex flex-wrap gap-2 text-xs text-zinc-300">
            <span className="rounded-lg border border-white/10 px-3 py-2">💳 Mercado Pago</span>
            <span className="rounded-lg border border-white/10 px-3 py-2">💵 Efectivo</span>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-12 max-w-6xl border-t border-white/10 pt-6 text-center text-xs text-zinc-500">
        <p>© {new Date().getFullYear()} {storeName}. Todos los derechos reservados.</p>
        {LEGAL_NOTICE && <p className="mt-1">{LEGAL_NOTICE}</p>}
      </div>
    </footer>
  );
}