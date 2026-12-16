import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Arrow from '../components/Arrow.jsx';
import { MapCard } from '../components/LocationMapCard.jsx';
import ProjectCard from '../components/ProjectCard.jsx';
import { formationLPath, formationLOvershootPath, formationRectPath, journeyStages, locationMaps, projects } from '../data/portfolio.js';
import profileBackground from '../assets/images/CVphotoback.png';
import profilePerson from '../assets/images/CVphotonoback.png';
import cvFile from '../assets/documents/Goncalo_Lameira_CV.pdf';
import '../styles/global.css';
import '../styles/portfolio.css';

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
  const [locationMapsOpen, setLocationMapsOpen] = useState(false);
  const [locationMapsHovered, setLocationMapsHovered] = useState(false);
  const [locationMapsActivated, setLocationMapsActivated] = useState(false);
  const [locationMapsReturning, setLocationMapsReturning] = useState(false);
  const [locationMapsClosing, setLocationMapsClosing] = useState(false);
  const locationWrapRef = useRef(null);
  const heroGridRef = useRef(null);
  const formationMorphRef = useRef(null);
  const formationMorphStateRef = useRef('closed');
  const heroLayoutBeforeRef = useRef(null);
  const heroLayoutTimerRef = useRef(null);
  const locationReturnTimerRef = useRef(null);
  const locationCloseTimerRef = useRef(null);
  const focusMapAfterOpenRef = useRef(false);
  const photoRef = useRef(null);
  const captchaRef = useRef(null);
  const captchaWidgetRef = useRef(null);
  const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY;
  const captureHeroLayout = () => {
    const grid = heroGridRef.current;
    if (!grid || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    heroLayoutBeforeRef.current = new Map([...grid.children].map((element) => [element, element.getBoundingClientRect()]));
  };
  const closeLocationMaps = () => {
    if (!locationMapsOpen && !locationMapsHovered) return;
    captureHeroLayout();
    setLocationMapsOpen(false);
    setLocationMapsHovered(false);
    setLocationMapsClosing(true);
    setLocationMapsReturning(true);
    window.clearTimeout(locationReturnTimerRef.current);
    window.clearTimeout(locationCloseTimerRef.current);
    locationCloseTimerRef.current = window.setTimeout(() => {
      captureHeroLayout();
      setLocationMapsClosing(false);
      window.clearTimeout(locationReturnTimerRef.current);
      locationReturnTimerRef.current = window.setTimeout(() => setLocationMapsReturning(false), 320);
    }, 260);
  };
  const leaveLocationMaps = () => {
    if (!locationMapsOpen && locationMapsHovered) closeLocationMaps();
    else setLocationMapsHovered(false);
  };
  const enterLocationMaps = () => {
    if (!locationMapsHovered) captureHeroLayout();
    window.clearTimeout(locationReturnTimerRef.current);
    window.clearTimeout(locationCloseTimerRef.current);
    setLocationMapsClosing(false);
    setLocationMapsReturning(false);
    setLocationMapsHovered(true);
    setLocationMapsActivated(true);
  };
  useLayoutEffect(() => {
    const expanded = locationMapsOpen || locationMapsHovered || locationMapsClosing;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (expanded && !locationMapsClosing && formationMorphStateRef.current !== 'open') {
      formationMorphStateRef.current = 'open';
      if (!reducedMotion) formationMorphRef.current?.beginElement();
    } else if (!expanded && formationMorphStateRef.current !== 'closed') {
      formationMorphStateRef.current = 'closed';
      if (!reducedMotion) formationMorphRef.current?.beginElement();
    }
    const before = heroLayoutBeforeRef.current;
    const grid = heroGridRef.current;
    heroLayoutBeforeRef.current = null;
    if (!before || !grid || reducedMotion) return undefined;
    const moved = [...grid.children].flatMap((element) => {
      const previous = before.get(element);
      if (!previous) return [];
      const next = element.getBoundingClientRect();
      const keepPhotoSize = element.classList.contains('hero-photo');
      const sx = !keepPhotoSize && next.width ? previous.width / next.width : 1;
      const sy = !keepPhotoSize && next.height ? previous.height / next.height : 1;
      const dx = previous.left - next.left + (previous.width - next.width) / 2;
      const dy = previous.top - next.top + (previous.height - next.height) / 2;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) return [];
      element.style.transition = 'none';
      element.style.translate = `${dx}px ${dy}px`;
      element.style.scale = `${sx} ${sy}`;
      element.style.willChange = 'translate, scale';
      return [element];
    });
    if (!moved.length) return undefined;
    void grid.offsetWidth;
    window.clearTimeout(heroLayoutTimerRef.current);
    window.requestAnimationFrame(() => moved.forEach((element) => {
      element.style.transition = 'translate 320ms cubic-bezier(.22, .72, .2, 1), scale 320ms cubic-bezier(.22, .72, .2, 1)';
      element.style.translate = '0 0';
      element.style.scale = '1 1';
    }));
    heroLayoutTimerRef.current = window.setTimeout(() => moved.forEach((element) => {
      element.style.transition = '';
      element.style.translate = '';
      element.style.scale = '';
      element.style.willChange = '';
    }), 380);
    return undefined;
  }, [locationMapsOpen, locationMapsHovered, locationMapsClosing]);
  useEffect(() => {
    if (!locationMapsOpen || !focusMapAfterOpenRef.current) return;
    focusMapAfterOpenRef.current = false;
    window.requestAnimationFrame(() => locationWrapRef.current?.querySelector('.location-map-caption a')?.focus());
  }, [locationMapsOpen]);
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sections = [...document.querySelectorAll('.canvas')];
    if (!reducedMotion) document.documentElement.classList.add('motion-ready');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.target.classList.contains('canvas')) entry.target.classList.toggle('is-visible', entry.isIntersecting);
        if (entry.target.classList.contains('journey-item')) entry.target.classList.toggle('is-visible', entry.isIntersecting);
        if (entry.target.classList.contains('canvas') && entry.isIntersecting) setActiveSection(entry.target.id);
        if (entry.target.id === 'inicio') setHeroVisible(entry.isIntersecting);
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -7% 0px' });
    sections.forEach((section) => observer.observe(section));
    if (!reducedMotion) document.querySelectorAll('.journey-item').forEach((item) => observer.observe(item));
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
    let gyroActive = false;
    let gyroPermissionRequested = false;
    let gyroBaseline = null;
    const touchDevice = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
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
      if (event.pointerType === 'touch' && gyroActive) return;
      const bounds = photo.getBoundingClientRect();
      setPointer((event.clientX - bounds.left) / bounds.width - .5, (event.clientY - bounds.top) / bounds.height - .5);
    };
    const onPointerLeave = (event) => {
      if (event.pointerType === 'touch' && gyroActive) return;
      setPointer(0, 0);
    };
    const onDeviceOrientation = (event) => {
      if (event.beta === null || event.gamma === null) return;
      gyroActive = true;
      if (!gyroBaseline) {
        gyroBaseline = { beta: event.beta, gamma: event.gamma };
        return;
      }
      const x = clamp((event.gamma - gyroBaseline.gamma) / 30, -.5, .5);
      const y = clamp((event.beta - gyroBaseline.beta) / 30, -.5, .5);
      setPointer(x, y);
    };
    const onPhotoTap = () => {
      if (!touchDevice || gyroPermissionRequested) return;
      gyroPermissionRequested = true;
      const Orientation = window.DeviceOrientationEvent;
      if (!Orientation) return;
      const enableGyroscope = () => {
        window.addEventListener('deviceorientation', onDeviceOrientation);
      };
      if (typeof Orientation.requestPermission === 'function') {
        Orientation.requestPermission().then((permission) => {
          if (permission === 'granted') enableGyroscope();
        }).catch(() => {});
      } else {
        enableGyroscope();
      }
    };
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
    photo.addEventListener('click', onPhotoTap);
    photo.addEventListener('pointermove', onPointerMove);
    photo.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('scroll', onScroll, { passive: true });
    updateScroll();
    return () => {
      photo.removeEventListener('click', onPhotoTap);
      photo.removeEventListener('pointermove', onPointerMove);
      photo.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('deviceorientation', onDeviceOrientation);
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
    <svg className="shape-defs" aria-hidden="true" focusable="false"><defs><clipPath id="formation-l-shape" clipPathUnits="objectBoundingBox"><path d={formationLPath}><animate ref={formationMorphRef} attributeName="d" dur="320ms" begin="indefinite" fill="freeze" calcMode="spline" keyTimes="0;.7;1" keySplines=".12 .95 .25 1;.35 0 .65 1" values={locationMapsOpen || locationMapsHovered || locationMapsClosing ? `${formationRectPath};${formationLOvershootPath};${formationLPath}` : `${formationLPath};${formationLOvershootPath};${formationRectPath}`} /></path></clipPath></defs></svg>
    <a className="skip" href="#conteudo">Saltar para o conteúdo</a>
    <nav className="side-nav" aria-label="Navegação entre secções">
      <a href="#inicio" className={activeSection === 'inicio' ? 'active' : ''} aria-current={activeSection === 'inicio' ? 'location' : undefined} onClick={() => setActiveSection('inicio')} aria-label="Início"><span></span><i>Início</i></a>
      <a href="#sobre" className={activeSection === 'sobre' ? 'active' : ''} aria-current={activeSection === 'sobre' ? 'location' : undefined} onClick={() => setActiveSection('sobre')} aria-label="Sobre mim e percurso"><span></span><i>Sobre</i></a>
      <a href="#trabalho" className={activeSection === 'trabalho' ? 'active' : ''} aria-current={activeSection === 'trabalho' ? 'location' : undefined} onClick={() => setActiveSection('trabalho')} aria-label="Projetos"><span></span><i>Projetos</i></a>
      <a href="#contacto" className={activeSection === 'contacto' ? 'active' : ''} aria-current={activeSection === 'contacto' ? 'location' : undefined} onClick={() => setActiveSection('contacto')} aria-label="Contacto"><span></span><i>Contacto</i></a>
      <button className="side-theme" type="button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}>{theme === 'dark' ? '◐' : '◑'}</button>
    </nav>
    <main id="conteudo">
      <section className="canvas" id="inicio" aria-labelledby="hero-title">
        <div ref={heroGridRef} className={`bento hero-grid${headerPulses.title !== 1 ? ' hero-grid--title' : ''}${headerPulses.availability !== 1 ? ' hero-grid--availability' : ''}${headerPulses.location !== 1 ? ' hero-grid--location' : ''}${headerPulses.cv !== 1 ? ' hero-grid--cv' : ''}`} style={{ '--title-pulse-scale': headerPulses.title, '--availability-pulse-scale': headerPulses.availability, '--location-pulse-scale': headerPulses.location, '--cv-pulse-scale': headerPulses.cv }}>
          <article className="tile glass hero-title"><h1 id="hero-title">Gonçalo<br />Lameira.</h1><p>Computer Engineering Student | Software Engineering | Full Stack Development | AI &amp; Emerging Technologies</p><a className="button" href="#trabalho">Ver projetos <Arrow /></a></article>
          <article ref={photoRef} className="tile hero-photo"><img className="hero-photo__background" src={profileBackground} alt="" aria-hidden="true"/><img className="hero-photo__person" src={profilePerson} alt="Retrato de Gonçalo Lameira"/></article>
          <article className="tile availability"><span className="signal"></span><p className="label">Formação</p><strong>3.º ano de<br />Engenharia Informática.</strong><small>2026</small></article>
          <div ref={locationWrapRef} className={`location-wrap${locationMapsOpen || locationMapsHovered || locationMapsClosing ? ' is-open' : ''}${locationMapsClosing ? ' is-closing' : ''}${locationMapsReturning ? ' is-returning' : ''}`} onPointerEnter={(event) => { if (event.pointerType === 'mouse') enterLocationMaps(); }} onPointerLeave={(event) => { if (event.pointerType === 'mouse') leaveLocationMaps(); }} onKeyDown={(event) => { if (event.key === 'Escape') { closeLocationMaps(); document.activeElement?.blur(); } }}>
            {(locationMapsOpen || locationMapsHovered || locationMapsClosing) ? <div className="location-maps" id="location-maps" role="group" aria-label="Mapas de Vale de Cambra e Viseu" onClick={(event) => { if (!event.target.closest('a')) closeLocationMaps(); }}>
              {locationMaps.map((place) => <MapCard key={place.id} place={place} theme={theme} enabled={locationMapsActivated} />)}
              <div className="location-map-credit">© OpenMapTiles · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a></div>
            </div> : <button className="tile location" type="button" aria-expanded={false} onClick={(event) => { captureHeroLayout(); window.clearTimeout(locationCloseTimerRef.current); window.clearTimeout(locationReturnTimerRef.current); setLocationMapsClosing(false); setLocationMapsReturning(false); if (event.detail === 0) focusMapAfterOpenRef.current = true; setLocationMapsOpen(true); setLocationMapsActivated(true); }}>
              <span className="label">Base</span><strong>Vale de Cambra<br /><span>/ Viseu</span></strong>
            </button>}
          </div>
          <a className="tile cv-card" href={cvFile} target="_blank" rel="noreferrer" aria-label="Abrir currículo de Gonçalo Lameira"><strong className="cv-card__title">CV</strong><span className="cv-card__open">Abrir currículo <Arrow /></span></a>
        </div>
      </section>
      <section className="canvas about-section" id="sobre" aria-labelledby="about-title">
        <div className="section-title"><p className="label">Sobre mim · 01</p><h2 id="about-title">Quem sou e o que construo.</h2></div>
        <div className="bento about-bento">
          <article className="tile about-intro">
            <p className="label">Sobre mim</p>
            <h3>Gosto de perceber como as coisas funcionam e de as construir.</h3>
            <p className="about-summary">Sou estudante de Engenharia Informática, interessado em desenvolvimento full stack e inteligência artificial. É nos projetos pessoais e académicos que ponho essas áreas em prática.</p>
          </article>
          <article className="tile about-journey">
            <div className="journey-heading"><p className="label">Percurso</p></div>
            <ol className="journey-list">
              {journeyStages.map((stage) => <li className="journey-item" key={stage.id}><span className="journey-point" aria-hidden="true"/><div><span className="journey-period">{stage.period}</span><h3>{stage.title}</h3><p>{stage.detail}</p></div></li>)}
            </ol>
          </article>
        </div>
      </section>
      <section className="canvas projects-section" id="trabalho" aria-labelledby="projects-title">
        <div className="section-title"><p className="label">Projetos · 02</p><h2 id="projects-title">Ideias transformadas em experiências.</h2></div>
        <div className="bento projects-grid">{projects.map((project) => <ProjectCard key={project.id} project={project} />)}</div>
      </section>
      <section className="canvas contact-section" id="contacto" aria-labelledby="contact-title">
        <div className="section-title"><p className="label">Contacto · 03</p><h2 id="contact-title">Vamos conversar.</h2></div>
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

export default App;
