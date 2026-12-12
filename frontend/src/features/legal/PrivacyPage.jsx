import { Link } from 'react-router'
import { LegalLayout, LegalSection } from './LegalLayout'
import { LEGAL, STORAGE_KEYS } from './legalInfo'

/** /privacidad: política de privacidad y de cookies (Ley 25.326 de Argentina). */
export function PrivacyPage() {
  return (
    <LegalLayout title="Política de privacidad">
      <p className="font-body text-body-lg text-dark-on-surface">
        En StickLab guardamos solo lo necesario para que puedas armar, guardar y
        compartir tus ejercicios. No vendemos tus datos, no mostramos publicidad
        y no te seguimos por internet.
      </p>

      <LegalSection id="responsable" title="Quién es responsable">
        <p>
          El responsable de tus datos es <strong>{LEGAL.owner}</strong>. Para
          cualquier consulta sobre tus datos escribinos a{' '}
          <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>.
        </p>
      </LegalSection>

      <LegalSection id="datos" title="Qué datos guardamos">
        <ul>
          <li>
            <strong>Tu cuenta:</strong> nombre, email y contraseña. La
            contraseña se guarda cifrada (BCrypt): nadie, ni nosotros, puede
            leerla.
          </li>
          <li>
            <strong>Tu trabajo:</strong> los ejercicios (ficha, dibujo,
            animación y miniatura) y las sesiones de entrenamiento que creás.
          </li>
          <li>
            <strong>La aceptación de estos textos:</strong> la fecha en que
            aceptaste los términos y esta política, y qué versión.
          </li>
        </ul>
        <p>
          No pedimos datos de los jugadores. Si escribís nombres de personas en
          tus ejercicios, lo hacés bajo tu responsabilidad.
        </p>
        <p>
          Los videos, PDF e imágenes que exportás se generan en tu dispositivo y
          no pasan por nuestros servidores.
        </p>
      </LegalSection>

      <LegalSection id="finalidad" title="Para qué los usamos">
        <p>
          Solo para darte el servicio: identificarte al ingresar, guardar tu
          trabajo y mostrártelo. No los usamos para publicidad ni los
          compartimos con nadie para que los use con otros fines.
        </p>
      </LegalSection>

      <LegalSection id="proveedores" title="Dónde se guardan">
        <p>
          Usamos estos proveedores para que la app funcione, que pueden tener
          sus servidores fuera de Argentina (por ejemplo, en Estados Unidos):
        </p>
        <ul>
          <li>Vercel, que publica la app web.</li>
          <li>Render, que corre el servidor de la app.</li>
          <li>
            Neon, la base de datos donde se guarda tu cuenta y tu trabajo.
          </li>
          <li>
            Google, solo si elegís ingresar con Google: nos confirma tu nombre y
            tu email, y guardamos el identificador de tu cuenta de Google para
            reconocerte la próxima vez. No recibimos tu contraseña de Google ni
            otros datos de tu cuenta.
          </li>
        </ul>
        <p>
          Como cualquier servidor, pueden registrar datos técnicos de cada
          conexión (como la dirección IP) por seguridad, según sus propias
          políticas. Toda la comunicación viaja cifrada (HTTPS).
        </p>
      </LegalSection>

      <LegalSection id="plazo" title="Cuánto tiempo los guardamos">
        <p>
          Mientras tengas la cuenta. Si la das de baja desde tu{' '}
          <Link to="/perfil">perfil</Link>, se borran al instante tu cuenta, tus
          ejercicios y tus sesiones, y no se pueden recuperar. Las copias de
          seguridad de los proveedores pueden conservarlos unos días más hasta
          que se renuevan.
        </p>
      </LegalSection>

      <LegalSection id="derechos" title="Tus derechos">
        <p>
          Podés ver y corregir tus datos y borrar tu cuenta cuando quieras desde
          tu perfil, o pedirlo escribiendo a{' '}
          <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>. Te respondemos
          dentro de los plazos de la Ley 25.326 de Protección de los Datos
          Personales.
        </p>
        <p>
          El titular de los datos personales tiene la facultad de ejercer el
          derecho de acceso a los mismos en forma gratuita a intervalos no
          inferiores a seis meses, salvo que se acredite un interés legítimo al
          efecto conforme lo establecido en el artículo 14, inciso 3 de la Ley
          Nº 25.326.
        </p>
        <p>
          La Agencia de Acceso a la Información Pública, en su carácter de
          Órgano de Control de la Ley Nº 25.326, tiene la atribución de atender
          las denuncias y reclamos que interpongan quienes resulten afectados en
          sus derechos por incumplimiento de las normas vigentes en materia de
          protección de datos personales.
        </p>
      </LegalSection>

      <LegalSection id="cookies" title="Cookies y datos en tu navegador">
        <p>
          <strong>StickLab no usa cookies</strong> ni herramientas de
          estadísticas, publicidad o seguimiento. Las fuentes y los íconos
          vienen con la app, sin pedir nada a otros sitios.
        </p>
        <p>
          La única excepción es el botón &quot;Continuar con Google&quot; de la
          pantalla de ingreso: lo carga Google desde sus servidores y Google
          puede usar sus propias cookies, según su política de privacidad. Si
          ingresás con tu email y contraseña, no interviene.
        </p>
        <p>
          Para funcionar, la app guarda unos pocos datos en el almacenamiento de
          tu navegador (localStorage). Son necesarios y no salen de tu
          dispositivo, salvo el token de la sesión, que se manda al servidor
          para identificarte:
        </p>
        <ul>
          {STORAGE_KEYS.map((item) => (
            <li key={item.key}>
              <strong className="font-mono text-body-md">{item.key}</strong>:{' '}
              {item.purpose}
            </li>
          ))}
        </ul>
        <p>
          Se borran al cerrar sesión (la sesión) o cuando borrás los datos del
          sitio en tu navegador.
        </p>
      </LegalSection>

      <LegalSection id="menores" title="Menores de edad">
        <p>
          StickLab es para entrenadores. Si sos menor de 18 años, usala con
          permiso de tu madre, padre o tutor.
        </p>
      </LegalSection>

      <LegalSection id="cambios" title="Cambios en esta política">
        <p>
          Si la cambiamos de forma importante, te lo vamos a avisar al ingresar
          y te vamos a pedir que la aceptes de nuevo.
        </p>
      </LegalSection>
    </LegalLayout>
  )
}
