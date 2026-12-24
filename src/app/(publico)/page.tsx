import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { MachineGlyph, machineShape } from "@/components/icons/excaval-icon";
import { Brand } from "@/components/layout/brand";
import { HazardTape } from "@/components/layout/hazard-tape";
import { SkipLink } from "@/components/layout/skip-link";
import { Button } from "@/components/ui/button";
import { machines } from "@/lib/excaval/seed-data";
import { COMPANY_PROFILE, SERVICES } from "@/lib/excaval/company-content";
import { DATOS_EMPRESA } from "@/lib/sitio";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const NAV_LINKS = [
  { href: "#maquinas", label: "Máquinas" },
  { href: "#servicio", label: "Cómo trabajamos" },
  { href: "#contacto", label: "Contacto" },
];

const TEL = `tel:${COMPANY_PROFILE.phone.replace(/\s+/g, "")}`;

function whatsappHref(text: string): string {
  return `https://wa.me/${COMPANY_PROFILE.whatsapp}?text=${encodeURIComponent(text)}`;
}

const COTIZAR = whatsappHref("Hola, quiero cotizar el alquiler de una máquina para un proyecto.");

/** Portada: quien llega quiere saber qué máquinas hay y escribir. Nada más. */
export default function PublicoPage() {
  return (
    <div className="flex flex-1 flex-col bg-surface">
      <script
        type="application/ld+json"
        // El "<" se escapa para que ningún texto pueda cerrar la etiqueta.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(DATOS_EMPRESA).replace(/</g, "\\u003c") }}
      />
      <SkipLink />
      <header className="sticky top-0 z-30 bg-ink px-4 text-paper lg:px-8">
        <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-4">
          <Brand />
          <nav aria-label="Secciones" className="hidden items-center gap-6 md:flex">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} className="inline-flex min-h-12 items-center text-body font-medium text-text-on-dark underline-offset-4 hover:text-paper hover:underline">
                {link.label}
              </a>
            ))}
          </nav>
          <Button render={<a href={TEL} />} nativeButton={false} variant="accent">
            <Phone aria-hidden /> Llamar
          </Button>
        </div>
      </header>

      <main id="contenido" tabIndex={-1} className="flex-1 outline-none">
        <section className="bg-ink px-4 pt-6 pb-10 text-paper lg:px-8 lg:py-16">
          <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-14">
            <div className="flex flex-col gap-5">
              <h1 className="text-hero leading-none font-bold text-balance lg:text-[80px]">
                {COMPANY_PROFILE.tagline}
              </h1>
              <p className="max-w-[46ch] text-body text-text-on-dark">
                Excavadoras, retroexcavadoras, volquetas, rodillos, cargadores y motoniveladoras en el oriente antioqueño, con o sin operario.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  render={<a href={COTIZAR} target="_blank" rel="noopener noreferrer" />}
                  nativeButton={false}
                  size="lg"
                  variant="accent"
                >
                  <MessageCircle aria-hidden /> Cotizar por WhatsApp
                </Button>
                <Button render={<a href="#maquinas" />} nativeButton={false} size="lg" variant="ghost" className="border-text-on-dark text-paper hover:bg-ink-soft active:bg-ink-line">
                  Ver las máquinas
                </Button>
              </div>
            </div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-lg lg:aspect-[5/4]">
              <Image
                src="/Maquinas/maquina_1.jpeg"
                alt="Retroexcavadora CASE 580M junto a un montón de tierra en una obra"
                fill
                loading="eager"
                fetchPriority="high"
                sizes="(max-width: 1024px) 100vw, 560px"
                className="object-cover"
              />
            </div>
          </div>
        </section>

        <HazardTape />

        <section id="maquinas" className="scroll-mt-20 px-4 py-12 lg:px-8 lg:py-16">
          <div className="mx-auto max-w-6xl">
            <h2 className="text-title font-bold text-ink">Nuestras máquinas</h2>
            <p className="mt-1 text-body text-text-2">Toca una para preguntar por ella en WhatsApp.</p>
            <ul className="mt-5 grid gap-2.5 lg:grid-cols-2 lg:gap-3">
              {machines.map((m) => (
                <li key={m.code}>
                  <a
                    href={whatsappHref(`Hola, quiero cotizar el alquiler de la ${m.name}.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="grid h-full min-h-20 grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1.5 lg:gap-y-0.5 rounded-lg bg-paper px-4 py-4 shadow-card transition-colors duration-150 hover:bg-surface active:bg-surface-strong"
                  >
                    <MachineGlyph shape={machineShape(m)} className="h-9 w-[58px] text-ink lg:row-span-2 lg:h-11 lg:w-[70px]" />
                    <h3 className="text-figure leading-tight font-bold text-ink lg:self-end">{m.name}</h3>
                    <ChevronRight aria-hidden className="h-6 w-6 text-text-3 lg:row-span-2" />
                    <p className="col-span-3 text-body text-text-2 lg:col-span-1 lg:col-start-2 lg:self-start">{m.publicDescription}</p>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="servicio" className="scroll-mt-20 bg-paper px-4 py-12 lg:px-8 lg:py-16">
          <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1fr_2fr]">
            <h2 className="text-title font-bold text-ink">Cómo trabajamos</h2>
            <ul className="divide-y divide-divider">
              {SERVICES.map((s) => (
                <li key={s.title} className="py-5 first:pt-0 last:pb-0">
                  <h3 className="text-figure leading-tight font-bold text-ink">{s.title}</h3>
                  <p className="mt-1 max-w-[62ch] text-body text-text-2">{s.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="contacto" className="scroll-mt-20 bg-ink px-4 py-12 text-paper lg:px-8 lg:py-16">
          <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="text-title font-bold text-paper">Cuéntanos qué necesita tu obra</h2>
              <ul className="mt-4 flex flex-col text-body">
                <li>
                  <a href={TEL} className="inline-flex min-h-12 items-center gap-3 underline-offset-4 hover:underline">
                    <Phone aria-hidden className="h-5 w-5 text-text-on-dark" /> {COMPANY_PROFILE.phone}
                  </a>
                </li>
                <li>
                  <a href={`mailto:${COMPANY_PROFILE.email}`} className="inline-flex min-h-12 items-center gap-3 underline-offset-4 hover:underline">
                    <Mail aria-hidden className="h-5 w-5 text-text-on-dark" /> {COMPANY_PROFILE.email}
                  </a>
                </li>
                <li className="flex min-h-12 items-center gap-3">
                  <MapPin aria-hidden className="h-5 w-5 shrink-0 text-text-on-dark" /> {COMPANY_PROFILE.address}
                </li>
              </ul>
            </div>
            <Button
              render={<a href={COTIZAR} target="_blank" rel="noopener noreferrer" />}
              nativeButton={false}
              size="lg"
              variant="accent"
              className="w-full lg:w-fit lg:justify-self-end"
            >
              <MessageCircle aria-hidden /> Cotizar por WhatsApp
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t border-ink-line bg-ink px-4 text-text-on-dark lg:px-8">
        <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-4">
          <span className="text-meta">EXCAVAL, Rionegro, Antioquia</span>
          <Link href="/login" className="inline-flex min-h-12 items-center text-meta font-semibold underline-offset-4 hover:underline">
            Entrar a la administración
          </Link>
        </div>
      </footer>
    </div>
  );
}
