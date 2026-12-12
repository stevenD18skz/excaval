import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Blueprint } from "@/components/shared/blueprint";
import { Plate } from "@/components/shared/plate";
import { HazardTape } from "@/components/layout/hazard-tape";
import { SectionLabel } from "@/components/shared/section-label";
import { machines } from "@/lib/excaval/seed-data";
import {
  COMPANY_PROFILE,
  GALLERY,
  MISSION,
  SERVICES,
  VALUES,
  VISION,
} from "@/lib/excaval/company-content";

const NAV_LINKS = [
  { href: "#servicios", label: "Servicios" },
  { href: "#maquinas", label: "Máquinas" },
  { href: "#trabajos", label: "Trabajos" },
  { href: "#nosotros", label: "Nosotros" },
  { href: "#contacto", label: "Contacto" },
];

function whatsappHref(text: string): string {
  return `https://wa.me/${COMPANY_PROFILE.whatsapp}?text=${encodeURIComponent(text)}`;
}

export default function PublicoPage() {
  return (
    <div className="flex flex-1 flex-col">
      {/* Header público */}
      <header className="sticky top-0 z-30 bg-ink">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 lg:px-8">
          <div className="flex items-center gap-2.5">
            <span className="font-heading text-lg font-semibold tracking-[.14em] text-accent-500">
              EXCAVAL
            </span>
            <span className="hidden h-4 w-px bg-ink-line sm:block" />
            <span className="hidden text-label font-semibold text-text-on-dark sm:block">
              Rionegro · Antioquia
            </span>
          </div>
          <nav className="hidden items-center gap-5 md:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="inline-flex min-h-12 items-center text-meta font-semibold text-text-on-dark hover:text-accent-500"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <Button
            render={<a href={`tel:${COMPANY_PROFILE.phone.replace(/\s+/g, "")}`} />}
            nativeButton={false}
            className="min-h-10 gap-1.5"
          >
            <Phone className="h-3.5 w-3.5" strokeWidth={1.8} />
            Llamar
          </Button>
        </div>
      </header>
      <HazardTape />

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-divider px-4 py-14 lg:px-8 lg:py-20">
          <div className="mx-auto flex max-w-6xl flex-col gap-10 lg:flex-row lg:items-center">
            <div className="flex-1">
              <span className="inline-flex items-center gap-1.5 border border-ink bg-accent-100 px-2.5 py-1 text-label font-semibold text-accent-ink">
                Alquiler de maquinaria pesada
              </span>
              <h1 className="mt-3.5 max-w-xl font-heading text-title leading-[1.05] font-semibold text-ink sm:text-hero lg:text-hero">
                {COMPANY_PROFILE.tagline}
              </h1>
              <p className="mt-4 max-w-lg text-body leading-[1.5] text-text-2">
                {MISSION}
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Button
                  render={
                    <a
                      href={whatsappHref(
                        "Hola, quiero cotizar el alquiler de una máquina para un proyecto."
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                    />
                  }
                  nativeButton={false}
                  className="min-h-12 gap-2 px-5 text-body"
                >
                  Solicitar cotización
                  <ArrowRight className="h-4 w-4" strokeWidth={1.8} />
                </Button>
                <Button
                  render={<a href="#maquinas" />}
                  nativeButton={false}
                  variant="outline"
                  className="min-h-12 px-5 text-body"
                >
                  Ver las máquinas
                </Button>
              </div>
            </div>

            <Blueprint className="w-full max-w-md self-start overflow-hidden border border-ink lg:max-w-sm">
              <div className="relative aspect-[4/3] w-full">
                <Image
                  src="/Maquinas/maquina_1.jpeg"
                  alt="Máquina de la flota Excaval en operación"
                  fill
                  priority
                  sizes="(max-width: 1024px) 90vw, 420px"
                  className="object-cover"
                />
              </div>
            </Blueprint>
          </div>
        </section>

        {/* Servicios */}
        <section id="servicios" className="px-4 py-12 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <SectionLabel>Qué hacemos</SectionLabel>
            <h2 className="mt-3 max-w-2xl font-heading text-figure leading-[1.1] font-semibold text-ink lg:text-title">
              Maquinaria lista para tu obra, con o sin operario.
            </h2>

            <div className="mt-8 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {SERVICES.map((s) => (
                <div key={s.code} className="flex flex-col gap-3 border border-divider p-4">
                  <Plate variant="dark" className="h-7 w-fit px-2">
                    {s.code}
                  </Plate>
                  <h3 className="text-body font-semibold text-ink">{s.title}</h3>
                  <p className="text-meta leading-[1.4] text-text-2">{s.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Catálogo de máquinas */}
        <section id="maquinas" className="border-t border-divider px-4 py-12 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <SectionLabel>Nuestra flota</SectionLabel>
            <h2 className="mt-3 max-w-2xl font-heading text-figure leading-[1.1] font-semibold text-ink lg:text-title">
              Excavadoras, retroexcavadoras, volquetas, rodillos, cargadores y motoniveladoras.
            </h2>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {machines.map((m) => (
                <Blueprint key={m.code} className="flex flex-col border border-ink">
                  <div className="relative aspect-[4/3] w-full border-b border-ink">
                    <Image
                      src={m.photo}
                      alt={m.name}
                      fill
                      sizes="(max-width: 1024px) 90vw, 33vw"
                      className="object-cover"
                    />
                    {m.status === "AVAILABLE" ? (
                      <span className="absolute top-2 left-2 border border-ink bg-accent-500 px-2 py-[3px] text-label font-semibold text-ink">
                        Disponible ahora
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-1 flex-col gap-2.5 p-3.5">
                    <div className="flex items-center gap-2">
                      <Plate variant="dark">
                        {m.code}
                      </Plate>
                      <span className="text-label text-text-3">{m.type}</span>
                    </div>
                    <h3 className="text-section font-semibold text-ink">{m.name}</h3>
                    <p className="text-label leading-[1.4] text-text-2">
                      {m.publicDescription}
                    </p>
                    <dl className="mt-1 flex flex-col border-t border-dashed border-divider-dash pt-2.5">
                      {m.specs.slice(0, 3).map((spec) => (
                        <div
                          key={spec.label}
                          className="flex items-center justify-between py-1 text-label"
                        >
                          <dt className="text-text-3">{spec.label}</dt>
                          <dd className="font-heading font-semibold text-ink">{spec.value}</dd>
                        </div>
                      ))}
                    </dl>
                    <a
                      href={whatsappHref(
                        `Hola, quiero cotizar el alquiler de la ${m.name} (${m.code}).`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 flex min-h-12 items-center justify-center gap-1.5 border border-ink bg-paper text-meta font-semibold text-ink hover:bg-surface"
                    >
                      Cotizar esta máquina
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.8} />
                    </a>
                  </div>
                </Blueprint>
              ))}
            </div>
          </div>
        </section>

        {/* Galería de trabajos */}
        <section id="trabajos" className="border-t border-divider px-4 py-12 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <SectionLabel>Trabajos realizados</SectionLabel>
            <h2 className="mt-3 max-w-2xl font-heading text-figure leading-[1.1] font-semibold text-ink lg:text-title">
              Proyectos donde ya hemos trabajado.
            </h2>

            <div className="mt-8 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {GALLERY.map((g) => (
                <div key={g.id} className="border border-divider">
                  <div className="relative aspect-square w-full border-b border-divider">
                    <Image
                      src={g.photo}
                      alt={g.title}
                      fill
                      sizes="(max-width: 1024px) 45vw, 25vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="p-2.5">
                    <p className="truncate text-meta font-semibold text-ink">
                      {g.title}
                    </p>
                    <p className="truncate text-label text-text-3">{g.location}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Nosotros: misión / visión / valores */}
        <section id="nosotros" className="border-t border-divider px-4 py-12 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <SectionLabel>Quiénes somos</SectionLabel>
            <h2 className="mt-3 max-w-2xl font-heading text-figure leading-[1.1] font-semibold text-ink lg:text-title">
              Cumplimiento y mantenimiento, obra tras obra.
            </h2>

            <div className="mt-8 grid gap-3.5 lg:grid-cols-2">
              <Blueprint tone="dark" className="bg-ink p-5 text-paper">
                <span className="text-label font-semibold text-accent-500">
                  Misión
                </span>
                <p className="mt-2 text-meta leading-[1.5] text-text-on-dark">{MISSION}</p>
              </Blueprint>
              <Blueprint className="border border-ink bg-surface p-5">
                <span className="text-label font-semibold text-ink">
                  Visión
                </span>
                <p className="mt-2 text-meta leading-[1.5] text-text-2">{VISION}</p>
              </Blueprint>
            </div>

            <div className="mt-8 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {VALUES.map((v) => (
                <div key={v.title} className="flex flex-col gap-2.5 border border-divider p-4">
                  <Check className="h-5 w-5 text-accent-800" strokeWidth={1.8} />
                  <h3 className="text-body font-semibold text-ink">{v.title}</h3>
                  <p className="text-label leading-[1.4] text-text-2">{v.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Contacto */}
        <section id="contacto" className="border-t border-divider px-4 py-14 lg:px-8">
          <div className="mx-auto flex max-w-6xl flex-col gap-4 border border-ink bg-surface p-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-heading text-figure font-semibold text-ink">
                Cuéntanos qué necesita tu obra.
              </h2>
              <p className="mt-1 text-meta text-text-3">
                Respondemos cotizaciones el mismo día.
              </p>
              <div className="mt-3 flex flex-col gap-1.5 text-meta text-text-2">
                <span className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-accent-800" strokeWidth={1.6} />
                  {COMPANY_PROFILE.phone}
                </span>
                <span className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-accent-800" strokeWidth={1.6} />
                  {COMPANY_PROFILE.email}
                </span>
                <span className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-accent-800" strokeWidth={1.6} />
                  {COMPANY_PROFILE.address}
                </span>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2.5">
              <Button
                render={
                  <a
                    href={whatsappHref("Hola, quiero cotizar el alquiler de una máquina.")}
                    target="_blank"
                    rel="noopener noreferrer"
                  />
                }
                nativeButton={false}
                className="min-h-12 gap-2 px-5 text-body"
              >
                Escribir por WhatsApp
                <ArrowRight className="h-4 w-4" strokeWidth={1.8} />
              </Button>
              <Button
                render={<a href={`tel:${COMPANY_PROFILE.phone.replace(/\s+/g, "")}`} />}
                nativeButton={false}
                variant="outline"
                className="min-h-12 gap-2 px-5 text-body"
              >
                <Phone className="h-4 w-4" strokeWidth={1.8} />
                Llamar ahora
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-ink-line bg-ink">
        <HazardTape />
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 py-5 sm:flex-row sm:items-center lg:px-8">
          <span className="font-heading text-section font-semibold tracking-[.14em] text-accent-500">
            EXCAVAL
          </span>
          <span className="text-label text-text-on-dark">
            Alquiler de maquinaria pesada · {COMPANY_PROFILE.address}
          </span>
          <Link
            href="/login"
            className="inline-flex min-h-12 items-center text-meta font-semibold text-text-on-dark hover:text-accent-500"
          >
            Administración
          </Link>
        </div>
      </footer>
    </div>
  );
}
