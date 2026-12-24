import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { SkipLink } from "@/components/layout/skip-link";
import { Button } from "@/components/ui/button";
import { machines } from "@/lib/excaval/seed-data";
import { COMPANY_PROFILE, SERVICES } from "@/lib/excaval/company-content";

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
      <SkipLink />
      <header className="sticky top-0 z-30 bg-accent-500 px-4 text-ink lg:px-8">
        <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-4">
          <span className="text-figure font-black">EXCAVAL</span>
          <nav aria-label="Secciones" className="hidden items-center gap-6 md:flex">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} className="inline-flex min-h-12 items-center text-body font-semibold underline-offset-4 hover:underline">
                {link.label}
              </a>
            ))}
          </nav>
          <Button render={<a href={TEL} />} nativeButton={false}>
            <Phone aria-hidden /> Llamar
          </Button>
        </div>
      </header>

      <main id="contenido" tabIndex={-1} className="flex-1 outline-none">
        <section className="bg-accent-500 px-3 pb-3 lg:px-8 lg:pb-8">
          <div className="mx-auto grid max-w-6xl overflow-hidden rounded-lg border-[3px] border-ink text-ink lg:grid-cols-[1.1fr_1fr]">
            <div className="flex flex-col justify-center gap-5 px-4 py-7 lg:p-12">
              <h1 className="text-hero font-black tracking-[-.02em] text-balance lg:text-[64px]">
                {COMPANY_PROFILE.tagline}
              </h1>
              <p className="max-w-[44ch] text-section font-semibold">
                Excavadoras, retroexcavadoras, volquetas, rodillos, cargadores y motoniveladoras en el oriente antioqueño, con o sin operario.
              </p>
              <Button
                render={<a href={COTIZAR} target="_blank" rel="noopener noreferrer" />}
                nativeButton={false}
                size="lg"
                className="w-full sm:w-fit"
              >
                <MessageCircle aria-hidden /> Cotizar por WhatsApp
              </Button>
            </div>
            <div className="relative aspect-[4/3] border-t-[3px] border-ink lg:aspect-auto lg:min-h-[460px] lg:border-t-0 lg:border-l-[3px]">
              <Image
                src="/Maquinas/maquina_1.jpeg"
                alt="Máquina de la flota de Excaval trabajando en obra"
                fill
                loading="eager"
                fetchPriority="high"
                sizes="(max-width: 1024px) 100vw, 560px"
                className="object-cover"
              />
            </div>
          </div>
        </section>

        <section id="maquinas" className="scroll-mt-20 px-3 py-12 lg:px-8 lg:py-16">
          <div className="mx-auto max-w-6xl">
            <h2 className="px-1 text-title font-extrabold text-ink">Nuestras máquinas</h2>
            <p className="mt-1 px-1 text-body text-text-2">Toca una para preguntar por ella en WhatsApp.</p>
            <ul className="mt-5 divide-y divide-divider overflow-hidden rounded-lg bg-paper lg:grid lg:grid-cols-2 lg:gap-px lg:divide-y-0 lg:bg-divider">
              {machines.map((m) => (
                <li key={m.code} className="lg:bg-paper">
                  <a
                    href={whatsappHref(`Hola, quiero cotizar el alquiler de la ${m.name}.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="focus-inset flex h-full min-h-20 items-center gap-3 px-4 py-4 transition-colors duration-150 hover:bg-accent-100 active:bg-accent-100"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-section font-bold text-ink">{m.name}</span>
                      <span className="mt-0.5 block text-body text-text-2">{m.publicDescription}</span>
                    </span>
                    <ChevronRight aria-hidden className="h-6 w-6 shrink-0 text-text-3" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="servicio" className="scroll-mt-20 bg-paper px-4 py-12 lg:px-8 lg:py-16">
          <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1fr_2fr]">
            <h2 className="text-title font-extrabold text-ink">Cómo trabajamos</h2>
            <dl className="divide-y divide-divider">
              {SERVICES.map((s) => (
                <div key={s.title} className="py-5 first:pt-0 last:pb-0">
                  <dt className="text-section font-bold text-ink">{s.title}</dt>
                  <dd className="mt-1 max-w-[62ch] text-body text-text-2">{s.body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="contacto" className="scroll-mt-20 bg-ink px-4 py-12 text-paper lg:px-8 lg:py-16">
          <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="text-title font-extrabold text-accent-500">Cuéntanos qué necesita tu obra</h2>
              <ul className="mt-4 flex flex-col text-body">
                <li>
                  <a href={TEL} className="inline-flex min-h-12 items-center gap-3 underline-offset-4 hover:underline">
                    <Phone aria-hidden className="h-5 w-5 text-accent-500" /> {COMPANY_PROFILE.phone}
                  </a>
                </li>
                <li>
                  <a href={`mailto:${COMPANY_PROFILE.email}`} className="inline-flex min-h-12 items-center gap-3 underline-offset-4 hover:underline">
                    <Mail aria-hidden className="h-5 w-5 text-accent-500" /> {COMPANY_PROFILE.email}
                  </a>
                </li>
                <li className="flex min-h-12 items-center gap-3">
                  <MapPin aria-hidden className="h-5 w-5 shrink-0 text-accent-500" /> {COMPANY_PROFILE.address}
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
