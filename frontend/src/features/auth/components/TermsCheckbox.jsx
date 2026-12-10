import { useId } from 'react'
import { Link } from 'react-router'
import { Icon } from '../../../components/Icon'

/**
 * "Leí y acepto los términos y la política de privacidad": casilla sin marcar, con los dos textos en
 * links que se abren en otra pestaña (así no se pierde lo escrito).
 */
export function TermsCheckbox({ checked, onChange, error }) {
  const errorId = useId()
  return (
    <div className="flex flex-col gap-1">
      <label className="flex cursor-pointer items-start gap-3 font-body text-body-md text-dark-on-surface">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded-sm border-dark-outline bg-dark-surface-container-high text-verde-cesped focus:ring-2 focus:ring-dark-primary focus:ring-offset-0"
        />
        <span>
          Leí y acepto los{' '}
          <LegalLink to="/terminos">términos y condiciones</LegalLink> y la{' '}
          <LegalLink to="/privacidad">política de privacidad</LegalLink>.
        </span>
      </label>
      {error && (
        <p
          id={errorId}
          className="flex items-center gap-1 pl-8 font-body text-body-md text-dark-error"
        >
          <Icon name="error" className="text-[16px]" />
          {error}
        </p>
      )}
    </div>
  )
}

function LegalLink({ to, children }) {
  return (
    <Link
      to={to}
      target="_blank"
      rel="noopener"
      className="rounded-sm text-dark-primary underline focus-visible:outline-2 focus-visible:outline-dark-primary"
    >
      {children}
      <span className="sr-only"> (se abre en otra pestaña)</span>
    </Link>
  )
}
