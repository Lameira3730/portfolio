import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import './bento-refinement.css';
import profileBackground from '../imagesphoto/CVphotoback.png';
import profilePerson from '../imagesphoto/CVphotonoback.png';
import cvFile from '../CV/Goncalo_Lameira_CV.pdf';

const Arrow = () => <svg className="arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 13 13 3"/><path d="M6 3h7v7"/></svg>;
const projects = [
  { id: '01', type: 'Projeto académico', title: 'Digital Badge Platform', description: 'Badges digitais, competências e percursos de aprendizagem numa plataforma Web e Mobile.', kind: 'badge', href: 'https://pint-microsite-m58y.onrender.com/#home' },
  { id: '02', type: 'Projeto pessoal', title: 'Git-explain', description: 'CLI com IA que resume diffs e commits Git para facilitar a revisão de código.', kind: 'cli', href: 'https://github.com/Lameira3730/git-explain' },
  { id: '03', type: 'Projeto pessoal', title: 'Portefólio pessoal', description: 'Website pessoal para apresentar os meus projetos e o meu percurso em desenvolvimento Web.', kind: 'portfolio', href: 'https://github.com/Lameira3730/portfolio' },
  { id: '04', type: 'Projeto pessoal', title: 'Lnkbox', description: 'CVs interativos e páginas de perfil com editor visual, publicação por URL e exportação de PDF compatível com ATS.', kind: 'linkbox', href: 'https://github.com/Lameira3730/lnkbox' },
];

function ProjectCard({ project }) {
  const content = <><div className="project-top"><span>{project.id}</span></div><div className="project-copy"><p className="project-type">{project.type}</p><h3>{project.title}</h3><p>{project.description}</p></div><div className="project-action">Ver projeto <Arrow /></div></>;
  return <a className={`tile project-card project-card--${project.kind}`} href={project.href} target="_blank" rel="noreferrer">{content}</a>;
}
function App() {
  const [theme, setTheme] = useState('dark');
  const [activeSection, setActiveSection] = useState('inicio');
  const [headerPulses, setHeaderPulses] = useState({ title: 1, availability: 1, location: 1, cv: 1 });
  const [heroVisible, setHeroVisible] = useState(false);
  const [heroReady, setHeroReady] = useState(false);
  const [contactStatus, setContactStatus] = useState('idle');
  const [contactError, setContactError] = useState('');
  const [sending, setSending] = useState(false);
  const [contactSlow, setContactSlow] = useState(false);
  const [captchaToken, setCaptchaToken] = useState('');
  const photoRef = useRef(null);
  const captchaRef = useRef(null);
  const captchaWidgetRef = useRef(null);
  const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY;
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return undefined;
    const sections = [...document.querySelectorAll('.canvas'), document.getElementById('contacto')].filter(Boolean);
    document.documentElement.classList.add('motion-ready');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.target.classList.contains('canvas')) entry.target.classList.toggle('is-visible', entry.isIntersecting);
        if (entry.isIntersecting) setActiveSection(entry.target.id);
        if (entry.target.id === 'inicio') setHeroVisible(entry.isIntersecting);
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -7% 0px' });
    sections.forEach((section) => observer.observe(section));
    return () => {
      observer.disconnect();
      document.documentElement.classList.remove('motion-ready');
    };
  }, []);
  useEffect(() => {
    if (!heroVisible) {
      setHeroReady(false);
      return undefined;
    }
    const timer = window.setTimeout(() => setHeroReady(true), 1250);
    return () => window.clearTimeout(timer);
  }, [heroVisible]);
  useEffect(() => {
    const photo = photoRef.current;
    if (!photo || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let frame;
    const setPointer = (x, y) => {
      photo.style.setProperty('--photo-bg-x', `${x * -9}px`);
      photo.style.setProperty('--photo-bg-y', `${y * -9}px`);
      photo.style.setProperty('--photo-person-x', `${x * 16}px`);
      photo.style.setProperty('--photo-person-y', `${y * 14}px`);
      photo.style.setProperty('--photo-tilt-x', `${y * -1.1}deg`);
      photo.style.setProperty('--photo-tilt-y', `${x * 1.1}deg`);
      photo.style.setProperty('--photo-person-tilt-x', `${y * -1.7}deg`);
      photo.style.setProperty('--photo-person-tilt-y', `${x * 1.7}deg`);
    };
    const onPointerMove = (event) => {
      const bounds = photo.getBoundingClientRect();
      setPointer((event.clientX - bounds.left) / bounds.width - .5, (event.clientY - bounds.top) / bounds.height - .5);
    };
    const onPointerLeave = () => setPointer(0, 0);
    const updateScroll = () => {
      frame = undefined;
      const bounds = photo.getBoundingClientRect();
      const offset = Math.max(-1, Math.min(1, (window.innerHeight * .5 - (bounds.top + bounds.height * .5)) / window.innerHeight));
      photo.style.setProperty('--photo-bg-scroll', `${offset * -10}px`);
      photo.style.setProperty('--photo-person-scroll', `${offset * 15}px`);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(updateScroll);
    };
    photo.addEventListener('pointermove', onPointerMove);
    photo.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('scroll', onScroll, { passive: true });
    updateScroll();
    return () => {
      photo.removeEventListener('pointermove', onPointerMove);
      photo.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !heroReady) {
      setHeaderPulses({ title: 1, availability: 1, location: 1, cv: 1 });
      return undefined;
    }
    const cards = ['title', 'availability', 'location', 'cv'];
    const timers = new Set();
    const schedule = (callback, delay) => {
      const timer = window.setTimeout(() => {
        timers.delete(timer);
        callback();
      }, delay);
      timers.add(timer);
    };
    const pulse = (card) => {
      const scale = Math.random() > .5
        ? 1.02 + Math.random() * .025
        : .965 + Math.random() * .02;
      setHeaderPulses((current) => ({ ...current, [card]: Number(scale.toFixed(3)) }));
      schedule(() => setHeaderPulses((current) => ({ ...current, [card]: 1 })), 1450);
      schedule(() => pulse(card), 2100 + Math.random() * 3600);
    };
    cards.forEach((card, index) => schedule(() => pulse(card), 500 + index * 260 + Math.random() * 1800));
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [heroReady]);
  useEffect(() => {
    if (!turnstileSiteKey || !captchaRef.current) return undefined;
    let cancelled = false;
    const renderCaptcha = () => {
      if (cancelled || !window.turnstile || !captchaRef.current || captchaWidgetRef.current !== null) return;
      captchaWidgetRef.current = window.turnstile.render(captchaRef.current, {
        sitekey: turnstileSiteKey,
        callback: (token) => setCaptchaToken(token),
        'expired-callback': () => setCaptchaToken(''),
        'error-callback': () => setCaptchaToken(''),
      });
    };
    let script = document.querySelector('script[data-turnstile]');
    if (!script) {
      script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.dataset.turnstile = 'true';
      document.head.appendChild(script);
    }
    script.addEventListener('load', renderCaptcha);
    if (window.turnstile) renderCaptcha();
    return () => {
      cancelled = true;
      script.removeEventListener('load', renderCaptcha);
    };
  }, [turnstileSiteKey]);
  const sendContact = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    setSending(true);
    setContactSlow(false);
    setContactStatus('idle');
    setContactError('');
    const slowTimer = window.setTimeout(() => setContactSlow(true), 3500);
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());
    try {
      const useVercelContact = Boolean(turnstileSiteKey);
      if (useVercelContact && !captchaToken) {
        throw new Error('Confirma o CAPTCHA antes de enviar.');
      }
      const response = await fetch(useVercelContact ? '/api/contact' : 'https://formsubmit.co/ajax/goncalo.lameira@gmail.com', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(useVercelContact ? { ...payload, turnstileToken: captchaToken } : payload),
      });
      const result = await response.json().catch(() => null);
      const explicitlyRejected = result?.success === false || result?.success === 'false' || result?.ok === false;
      if (!response.ok || explicitlyRejected || result?.error) {
        const detail = result?.message || result?.error || '';
        const detailText = typeof detail === 'string' ? detail : '';
        if (/activation|activate form/i.test(detailText)) {
          throw new Error('Falta ativar o formulário. Abre o email enviado pelo FormSubmit e clica em “Activate Form”; depois tenta novamente.');
        }
        if (/server error|internal server error|\b500\b/i.test(detailText) || response.status >= 500) {
          throw new Error('O serviço de email está temporariamente com um erro no servidor. Tenta novamente mais tarde.');
        }
        throw new Error(detailText || 'O serviço recusou o envio.');
      }
      setContactStatus('sent');
      form.reset();
      if (useVercelContact && window.turnstile && captchaWidgetRef.current !== null) {
        window.turnstile.reset(captchaWidgetRef.current);
        setCaptchaToken('');
      }
    } catch (error) {
      console.error('Contact form submission failed:', error);
      if (turnstileSiteKey && window.turnstile && captchaWidgetRef.current !== null) {
        window.turnstile.reset(captchaWidgetRef.current);
        setCaptchaToken('');
      }
      setContactError(error instanceof TypeError
        ? 'Não foi possível ligar ao serviço de email. Verifica a ligação e tenta novamente.'
        : error.message || 'O serviço de email recusou o envio.');
      setContactStatus('error');
    } finally {
      window.clearTimeout(slowTimer);
      setSending(false);
      setContactSlow(false);
    }
  };
  return <div className="app-shell" data-theme={theme}>
    <a className="skip" href="#conteudo">Saltar para o conteúdo</a>
    <nav className="side-nav" aria-label="Navegação entre secções">
      <a href="#inicio" className={activeSection === 'inicio' ? 'active' : ''} aria-label="Início"><span></span><i>Início</i></a>
      <a href="#trabalho" className={activeSection === 'trabalho' ? 'active' : ''} aria-label="Projetos"><span></span><i>Projetos</i></a>
      <a href="#contacto" className={activeSection === 'contacto' ? 'active' : ''} aria-label="Contacto"><span></span><i>Contacto</i></a>
      <button className="side-theme" type="button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}>{theme === 'dark' ? '◐' : '◑'}</button>
    </nav>
    <main id="conteudo">
      <section className="canvas" id="inicio" aria-labelledby="hero-title">
        <div className={`bento hero-grid${headerPulses.title !== 1 ? ' hero-grid--title' : ''}${headerPulses.availability !== 1 ? ' hero-grid--availability' : ''}${headerPulses.location !== 1 ? ' hero-grid--location' : ''}${headerPulses.cv !== 1 ? ' hero-grid--cv' : ''}`} style={{ '--title-pulse-scale': headerPulses.title, '--availability-pulse-scale': headerPulses.availability, '--location-pulse-scale': headerPulses.location, '--cv-pulse-scale': headerPulses.cv }}>
          <article className="tile glass hero-title"><h1 id="hero-title">Gonçalo<br />Lameira.</h1><p>Computer Engineering Student | Software Engineering | Full Stack Development | AI &amp; Emerging Technologies</p><a className="button" href="#trabalho">Ver projetos <Arrow /></a></article>
          <article ref={photoRef} className="tile hero-photo"><img className="hero-photo__background" src={profileBackground} alt="" aria-hidden="true"/><img className="hero-photo__person" src={profilePerson} alt="Retrato de Gonçalo Lameira"/></article>
          <article className="tile availability"><span className="signal"></span><p className="label">Formação</p><strong>3.º ano de<br />Engenharia Informática.</strong><small>2026</small></article>
          <article className="tile location"><p className="label">Base</p><strong>Vale de Cambra<br /><span>/ Viseu</span></strong></article>
          <a className="tile cv-card" href={cvFile} target="_blank" rel="noreferrer" aria-label="Abrir currículo de Gonçalo Lameira"><strong className="cv-card__title">CV</strong><span className="cv-card__open">Abrir currículo <Arrow /></span></a>
        </div>
      </section>
      <section className="canvas projects-section" id="trabalho" aria-labelledby="projects-title">
        <div className="section-title"><p className="label">Projetos · 01</p><h2 id="projects-title">Ideias transformadas em experiências.</h2></div>
        <div className="bento projects-grid">{projects.map((project) => <ProjectCard key={project.id} project={project} />)}</div>
      </section>
      <section className="canvas contact-section" id="contacto" aria-labelledby="contact-title">
        <div className="section-title"><p className="label">Contacto · 02</p><h2 id="contact-title">Vamos conversar.</h2></div>
        <div className="bento contact-grid">
          <div className="tile contact-links">
            <p className="label">Contacto direto</p>
            <h3>Uma ideia<br />em mente?</h3>
            <p className="contact-intro">Estou disponível para conversar sobre projetos e oportunidades.</p>
            <a className="contact-email" href="mailto:goncalo.lameira@gmail.com">goncalo.lameira@gmail.com <Arrow /></a>
            <div className="contact-socials"><a href="https://www.linkedin.com/in/gon%C3%A7alo-lameira-414406158/" target="_blank" rel="noreferrer">LinkedIn <Arrow /></a><a href="https://github.com/Lameira3730" target="_blank" rel="noreferrer">GitHub <Arrow /></a></div>
          </div>
          <form className="tile contact-form" onSubmit={sendContact}>
            <label>Nome<input name="name" autoComplete="name" maxLength="120" required /></label>
            <label>Email<input name="email" type="email" autoComplete="email" maxLength="254" required /></label>
            <label className="contact-message">Mensagem<textarea name="message" rows="4" maxLength="5000" required /></label>
            <input type="hidden" name="_subject" value="Nova mensagem do portefólio" />
            <input className="contact-honeypot" name="_honey" tabIndex="-1" autoComplete="off" aria-hidden="true" />
            {turnstileSiteKey && <div className="contact-captcha" ref={captchaRef} aria-label="Verificação anti-spam" />}
            <button className="button" type="submit" disabled={sending}>{sending ? 'A enviar…' : <>Enviar mensagem <Arrow /></>}</button>
            <p className={`contact-feedback contact-feedback--${contactStatus}`} role="status" aria-live="polite">{contactStatus === 'sent' ? 'Mensagem enviada. Obrigado pelo contacto.' : contactStatus === 'error' ? `${contactError} A mensagem continua no formulário.` : sending ? contactSlow ? 'O serviço está a demorar mais do que o habitual. Mantém esta página aberta…' : 'A enviar a tua mensagem…' : ''}</p>
          </form>
        </div>
      </section>
    </main>
  </div>;
}
createRoot(document.getElementById('root')).render(<App />);
