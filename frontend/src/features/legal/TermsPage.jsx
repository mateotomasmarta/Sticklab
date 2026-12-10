import { Link } from 'react-router'
import { LegalLayout, LegalSection } from './LegalLayout'
import { LEGAL } from './legalInfo'

/** /terminos: términos y condiciones de uso. */
export function TermsPage() {
  return (
    <LegalLayout title="Términos y condiciones">
      <p className="font-body text-body-lg text-dark-on-surface">
        Estos términos explican cómo se puede usar StickLab. Al crear una cuenta
        los aceptás, junto con la{' '}
        <Link
          to="/privacidad"
          className="text-dark-primary underline focus-visible:outline-2 focus-visible:outline-dark-primary"
        >
          política de privacidad
        </Link>
        .
      </p>

      <LegalSection id="servicio" title="Qué es StickLab">
        <p>
          Una app web para que entrenadores de hockey sobre patines y sobre
          césped planifiquen ejercicios en una pizarra táctica animada, los
          reproduzcan y los exporten a video, PDF o imagen. La ofrece{' '}
          <strong>{LEGAL.owner}</strong>, sin costo.
        </p>
      </LegalSection>

      <LegalSection id="cuenta" title="Tu cuenta">
        <ul>
          <li>Tenés que dar un email tuyo y cuidar tu contraseña.</li>
          <li>
            Sos responsable de lo que se haga con tu cuenta. Si creés que
            alguien entró sin permiso, cambiá la contraseña desde tu perfil.
          </li>
          <li>
            Podés dar de baja tu cuenta cuando quieras desde tu perfil: se borra
            todo lo tuyo al instante.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="contenido" title="Tus ejercicios son tuyos">
        <p>
          Lo que creás en StickLab sigue siendo tuyo. Solo lo guardamos y te lo
          mostramos para darte el servicio; no lo publicamos ni lo usamos para
          otra cosa.
        </p>
        <p>
          Te recomendamos exportar los ejercicios importantes: el servicio es
          gratuito y no podemos garantizar que nunca se pierda nada.
        </p>
      </LegalSection>

      <LegalSection id="uso" title="Uso permitido">
        <p>No está permitido:</p>
        <ul>
          <li>Usar la app para algo ilegal o que dañe a otras personas.</li>
          <li>
            Intentar entrar a cuentas ajenas, sobrecargar el servicio o vulnerar
            su seguridad.
          </li>
          <li>Subir contenido que no tengas derecho a usar.</li>
        </ul>
        <p>
          Si no se respetan estos términos, podemos suspender o dar de baja la
          cuenta, avisándote por email cuando sea posible.
        </p>
      </LegalSection>

      <LegalSection id="garantia" title="Disponibilidad y responsabilidad">
        <p>
          StickLab se ofrece &quot;tal como está&quot;. Hacemos lo posible para
          que funcione bien y sin cortes, pero puede haber interrupciones,
          errores o cambios. En la medida que lo permita la ley, no somos
          responsables por daños que surjan del uso o de no poder usar la app.
          Esto no limita los derechos que te da la Ley 24.240 de Defensa del
          Consumidor.
        </p>
      </LegalSection>

      <LegalSection id="cambios" title="Cambios en los términos">
        <p>
          Podemos cambiar estos términos. Si el cambio es importante, te vamos a
          pedir que los aceptes de nuevo al ingresar; si no estás de acuerdo,
          podés dar de baja tu cuenta.
        </p>
      </LegalSection>

      <LegalSection id="ley" title="Ley aplicable">
        <p>
          Estos términos se rigen por las leyes de la República Argentina. Ante
          cualquier conflicto intervienen los tribunales de {LEGAL.city}, sin
          perjuicio de los que te correspondan como consumidor.
        </p>
      </LegalSection>

      <LegalSection id="contacto" title="Contacto">
        <p>
          Escribinos a <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>.
        </p>
      </LegalSection>
    </LegalLayout>
  )
}
