import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import CardGiftcardRounded from '@mui/icons-material/CardGiftcardRounded';
import ReceiptLongRounded from '@mui/icons-material/ReceiptLongRounded';
import SavingsRounded from '@mui/icons-material/SavingsRounded';
import Logo from '../assets/layer-MC1.svg';
import './LandingPage.css';

const features = [
  {
    Icon: SavingsRounded,
    title: 'Organiza tu natillera',
    description: 'Define las cuotas, registra los aportes y consulta cuánto lleva ahorrado el grupo.',
  },
  {
    Icon: ReceiptLongRounded,
    title: 'Reparte gastos',
    description: 'Anota quién pagó cada gasto y consulta quién le debe a quién después del plan.',
  },
  {
    Icon: CardGiftcardRounded,
    title: 'Sortea el amigo secreto',
    description: 'Agrega invitados, define exclusiones y comparte con cada persona su enlace privado.',
  },
];

export default function LandingPage() {
  if (localStorage.getItem('token')) return <Navigate to="/home" replace />;

  return (
    <div className="vq-landing">
      <header className="vq-landing-bar">
        <div className="vq-landing-shell vq-landing-nav">
          <a className="vq-landing-brand" href="/">
            <img src={Logo} width="44" height="44" alt="" />
            <span>La Vaquichanchi</span>
          </a>
          <nav aria-label="Navegación principal">
            <a className="vq-landing-nav-feature" href="#funciones">Cómo funciona</a>
            <Link className="vq-landing-login" to="/login">Iniciar sesión</Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="vq-landing-shell vq-landing-hero">
          <div className="vq-landing-intro">
            <h1>Las cuentas claras, <em>los planes juntos.</em></h1>
            <p>Organiza tu natillera, divide los gastos del grupo y haz el sorteo del amigo secreto en La Vaquichanchi.</p>
            <Link className="vq-landing-cta" to="/register">
              Crear cuenta gratis <ArrowForwardRounded fontSize="small" aria-hidden="true" />
            </Link>
          </div>

          <div className="vq-landing-preview" aria-label="Ejemplo de seguimiento de una natillera">
            <div className="vq-landing-example">
              <span className="vq-landing-example-caption">Ejemplo de natillera</span>
              <div className="vq-landing-example-heading">
                <div>
                  <h2>Ahorro de diciembre</h2>
                  <p>6 personas · Meta de $1.200.000</p>
                </div>
                <SavingsRounded aria-hidden="true" />
              </div>
              <div className="vq-landing-balance">
                <span>Total ahorrado</span>
                <strong>$840.000</strong>
                <progress value={70} max={100} aria-label="70% de la meta de ahorro" />
              </div>
              <dl className="vq-landing-breakdown">
                <div><dt>Aportes al día</dt><dd>4 de 6</dd></div>
                <div><dt>Próxima cuota</dt><dd>20 dic.</dd></div>
              </dl>
            </div>
          </div>
        </section>

        <section className="vq-landing-features" id="funciones" aria-labelledby="vq-landing-features-title">
          <div className="vq-landing-shell">
            <h2 id="vq-landing-features-title">¿Qué vas a organizar?</h2>
            <div className="vq-landing-grid">
              {features.map(({ Icon, title, description }) => (
                <article key={title}>
                  <div className="vq-landing-feature-icon"><Icon aria-hidden="true" /></div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="vq-landing-shell vq-landing-footer">
        <span>La Vaquichanchi</span>
        <nav aria-label="Información legal">
          <Link to="/terminos">Términos</Link>
          <Link to="/privacidad">Privacidad</Link>
        </nav>
      </footer>
    </div>
  );
}
