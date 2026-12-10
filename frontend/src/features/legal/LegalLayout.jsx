import { useEffect } from 'react'
import { Link, useLocation } from 'react-router'
import { Icon } from '../../components/Icon'
import { LogoMark } from '../../components/Logo'
import { LEGAL } from './legalInfo'

/**
 * Página legal (privacidad, términos): se ve con o sin sesión. Arriba el logo y "Volver al inicio", el
 * título y la fecha de la versión; abajo, links a la otra página.
 */
export function LegalLayout({ title, children }) {
  const { hash } = useLocation()
  // Con #seccion (por ejemplo, /privacidad#cookies) va a esa sección; si no, arriba.
  useEffect(() => {
    const target =
      hash && document.getElementById(decodeURIComponent(hash.slice(1)))
    if (target) target.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [hash])

  return (
    <div className="min-h-dvh bg-dark-surface">
      <header className="border-b border-dark-outline-variant">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-gutter-md px-page-margin py-3">
          <Link
            to="/"
            className="flex items-center gap-2 rounded-md font-display text-title-lg text-dark-on-surface focus-visible:outline-2 focus-visible:outline-dark-primary"
          >
            <LogoMark size="sm" />
            StickLab
          </Link>
          <Link
            to="/"
            className="flex items-center gap-1 rounded-md px-2 py-1 font-label text-label-lg text-dark-primary hover:underline focus-visible:outline-2 focus-visible:outline-dark-primary"
          >
            <Icon name="arrow_back" className="text-[20px]" />
            Volver al inicio
          </Link>
        </div>
      </header>

      <main
        id="contenido"
        className="mx-auto flex max-w-3xl flex-col gap-gutter-lg px-page-margin py-gutter-xl"
      >
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-display-lg-mobile text-dark-on-surface sm:text-display-lg">
            {title}
          </h1>
          <p className="font-body text-body-md text-dark-on-surface-variant">
            Última actualización: {LEGAL.updated}
          </p>
        </div>
        {children}
      </main>

      <footer className="border-t border-dark-outline-variant">
        <nav
          aria-label="Páginas legales"
          className="mx-auto flex max-w-3xl flex-wrap gap-x-gutter-lg gap-y-2 px-page-margin py-gutter-md"
        >
          <LegalLink to="/privacidad">Política de privacidad</LegalLink>
          <LegalLink to="/privacidad#cookies">Cookies</LegalLink>
          <LegalLink to="/terminos">Términos y condiciones</LegalLink>
        </nav>
      </footer>
    </div>
  )
}

function LegalLink({ to, children }) {
  return (
    <Link
      to={to}
      className="rounded-sm font-label text-label-lg text-dark-primary hover:underline focus-visible:outline-2 focus-visible:outline-dark-primary"
    >
      {children}
    </Link>
  )
}

/** Sección con título (h2) y párrafos o listas, con el estilo de las páginas legales. */
export function LegalSection({ id, title, children }) {
  return (
    <section
      id={id}
      aria-labelledby={id && `${id}-titulo`}
      className="flex scroll-mt-4 flex-col gap-gutter-sm font-body text-body-lg text-dark-on-surface-variant [&_a]:text-dark-primary [&_a]:underline [&_li]:ml-5 [&_li]:list-disc [&_strong]:font-semibold [&_strong]:text-dark-on-surface"
    >
      <h2
        id={id && `${id}-titulo`}
        className="font-headline text-headline-md text-dark-on-surface"
      >
        {title}
      </h2>
      {children}
    </section>
  )
}
