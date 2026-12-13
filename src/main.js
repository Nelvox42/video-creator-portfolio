import '@fontsource/anton/latin-400.css';
import './style.css';
import { projects } from './projects.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  createIcons,
  ArrowLeft, ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Copy,
  X,
} from 'lucide';

gsap.registerPlugin(ScrollTrigger);
createIcons({ icons: { ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, Copy, X } });

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;

function initPageMotion() {
  if (reducedMotion) return;

  gsap.timeline({ defaults: { ease: 'power4.out' } })
    .from('.line > span', { yPercent: 115, duration: 1.35, stagger: 0.11, delay: 0.2 })
    .from('.reveal', { opacity: 0, y: 20, duration: 0.8, stagger: 0.12 }, '-=0.75');

  gsap.to('.hero-media', {
    yPercent: 15,
    ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });
  gsap.to('.hero-copy', {
    yPercent: -22,
    opacity: 0.25,
    ease: 'none',
    scrollTrigger: { trigger: '.hero', start: '45% top', end: 'bottom top', scrub: true },
  });
  gsap.to('.orbit-word', {
    xPercent: -32,
    ease: 'none',
    scrollTrigger: { trigger: '.manifesto', start: 'top bottom', end: 'bottom top', scrub: 1 },
  });
  gsap.from('.manifesto-text', {
    y: 100,
    opacity: 0,
    rotation: 2,
    duration: 1.2,
    ease: 'expo.out',
    scrollTrigger: { trigger: '.manifesto-text', start: 'top 82%' },
  });
  gsap.from('.about-copy', {
    y: 60,
    opacity: 0,
    duration: 1,
    scrollTrigger: { trigger: '.about-copy', start: 'top 88%' },
  });
  document.querySelectorAll('.project').forEach((project, index) => {
    gsap.from(project, {
      y: index % 2 ? 130 : 90,
      rotation: index % 2 ? 1.2 : -0.8,
      opacity: 0,
      duration: 1.25,
      ease: 'power3.out',
      scrollTrigger: { trigger: project, start: 'top 88%' },
    });
  });
  gsap.from('.process li', {
    y: 50,
    opacity: 0,
    stagger: 0.12,
    duration: 0.8,
    scrollTrigger: { trigger: '.process ol', start: 'top 85%' },
  });
}

async function initFluid() {
  const canvas = document.querySelector('#fluid');
  if (reducedMotion || !canvas) return;

  try {
    const { createFluidScene } = await import('./fluid.js');
    const fluid = createFluidScene(canvas);
    gsap.to(fluid.blob.position, {
      x: -1.5,
      y: 0.5,
      ease: 'none',
      scrollTrigger: { trigger: '.works', start: 'top bottom', end: 'bottom top', scrub: 1.3 },
    });
    const handlePageHide = (event) => {
      if (event.persisted) return;
      fluid.destroy();
      window.removeEventListener('pagehide', handlePageHide);
    };
    window.addEventListener('pagehide', handlePageHide);
  } catch (error) {
    canvas.hidden = true;
    console.warn('WebGL background unavailable; continuing with the static layout.', error);
  }
}

const menuButton = document.querySelector('.menu-btn');
const menu = document.querySelector('.menu');
const menuLinks = [...menu.querySelectorAll('a')];
const main = document.querySelector('main');
const brand = document.querySelector('.brand');

function setMenu(open, returnFocus = true) {
  menu.classList.toggle('open', open);
  menuButton.classList.toggle('active', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
  menu.setAttribute('aria-hidden', String(!open));
  menu.inert = !open;
  main.inert = open;
  brand.inert = open;
  document.querySelector('.quick-nav').inert = open;
  document.querySelector('.contact-nav').inert = open;
  document.body.classList.toggle('menu-open', open);

  if (open) {
    requestAnimationFrame(() => menuLinks[0].focus());
  } else if (returnFocus) {
    menuButton.focus();
  }
}

menuButton.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
menuLinks.forEach((link) => link.addEventListener('click', () => setMenu(false, false)));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.classList.contains('open')) {
    setMenu(false);
    return;
  }
  if (event.key !== 'Tab' || !menu.classList.contains('open')) return;

  const focusable = [menuButton, ...menuLinks];
  const current = focusable.indexOf(document.activeElement);
  const next = event.shiftKey
    ? (current <= 0 ? focusable.length - 1 : current - 1)
    : (current + 1) % focusable.length;
  event.preventDefault();
  focusable[next].focus();
});

const dialog = document.querySelector('#project-dialog');
const dialogImage = dialog.querySelector('.dialog-media img');
const dialogTitle = dialog.querySelector('#dialog-title');
const dialogKicker = dialog.querySelector('.dialog-kicker');
const dialogIntro = dialog.querySelector('.dialog-intro');
const dialogFacts = dialog.querySelector('.dialog-facts');
const dialogIdea = dialog.querySelector('[data-field="idea"]');
const dialogApproach = dialog.querySelector('[data-field="approach"]');
let projectTrigger = null;

function renderFacts(facts) {
  dialogFacts.replaceChildren(...facts.map(([label, value]) => {
    const row = document.createElement('div');
    const term = document.createElement('dt');
    const description = document.createElement('dd');
    term.textContent = label;
    description.textContent = value;
    row.append(term, description);
    return row;
  }));
}

const cards = [...document.querySelectorAll('[data-project]')];
const heroImage = document.querySelector('.hero-media img');
const featured = document.querySelector('.featured');
const player = dialog.querySelector('video');
const watch = dialog.querySelector('.watch');
const nextCase = dialog.querySelector('.dialog-next');
let selected = 0;
let activeCase = 0;
const projectAt = index => projects[cards[index].dataset.project];

function selectProject(step) {
  selected = (selected + step + cards.length) % cards.length;
  const image = cards[selected].querySelector('img');
  heroImage.src = image.src;
  heroImage.alt = image.alt;
  if (!reducedMotion) gsap.fromTo(heroImage, { opacity: 0.35, scale: 1.04 }, { opacity: 1, scale: 1, duration: 0.65, overwrite: true });
  featured.querySelector('span').textContent = projectAt(selected).title;
  document.querySelector('.count b').textContent = String(selected + 1).padStart(2, '0');
  document.querySelector('.track i').style.transform = `translateX(${selected * 100}%)`;
}

document.querySelector('.previous').addEventListener('click', () => selectProject(-1));
document.querySelector('.next').addEventListener('click', () => selectProject(1));
featured.addEventListener('click', () => openProject(selected, featured));

function resetPlayer() {
  player.pause();
  player.removeAttribute('src');
  player.load();
  player.hidden = true;
}

function openProject(index, trigger) {
  activeCase = index;
  const project = projectAt(index);
  if (trigger) projectTrigger = trigger;
  const sourceImage = cards[index].querySelector('img');
  resetPlayer();
  dialogImage.src = sourceImage.src;
  dialogImage.alt = sourceImage.alt;
  dialogImage.hidden = Boolean(project.video);
  if (project.video) {
    player.poster = sourceImage.src;
    player.src = project.video;
    player.hidden = false;
    player.setAttribute('aria-label', project.title);
  }
  watch.hidden = !project.watchUrl;
  if (project.watchUrl) watch.href = project.watchUrl;
  nextCase.textContent = `下一部  /  ${projectAt((index + 1) % cards.length).title}  →`;
  dialogTitle.textContent = project.title;
  dialogKicker.textContent = project.kicker;
  dialogIntro.textContent = project.intro;
  dialogIdea.textContent = project.idea;
  dialogApproach.textContent = project.approach;
  renderFacts(project.facts);
  cursor.classList.remove('view');
  document.body.classList.add('dialog-open');
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  dialog.querySelector('.dialog-close').focus({ preventScroll: true });
}

cards.forEach((button, index) => button.addEventListener('click', () => openProject(index, button)));
nextCase.addEventListener('click', () => openProject((activeCase + 1) % cards.length));
dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener('close', () => {
  resetPlayer();
  document.body.classList.remove('dialog-open');
  cursor.classList.remove('view');
  projectTrigger?.focus();
});

const cursor = document.querySelector('.cursor');
if (finePointer && !reducedMotion) {
  document.documentElement.classList.add('custom-cursor');
  const moveX = gsap.quickTo(cursor, 'x', { duration: 0.16, ease: 'power2.out' });
  const moveY = gsap.quickTo(cursor, 'y', { duration: 0.16, ease: 'power2.out' });
  window.addEventListener('pointermove', (event) => {
    moveX(event.clientX);
    moveY(event.clientY);
  });
  document.querySelectorAll('.cursor-view').forEach((element) => {
    element.addEventListener('mouseenter', () => cursor.classList.add('view'));
    element.addEventListener('mouseleave', () => cursor.classList.remove('view'));
  });
  document.querySelectorAll('.magnetic').forEach((element) => {
    element.addEventListener('pointermove', (event) => {
      const bounds = element.getBoundingClientRect();
      gsap.to(element, {
        x: (event.clientX - bounds.left - bounds.width / 2) * 0.22,
        y: (event.clientY - bounds.top - bounds.height / 2) * 0.22,
        duration: 0.35,
      });
    });
    element.addEventListener('pointerleave', () => {
      gsap.to(element, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1,.35)' });
    });
  });
}

let copyTimer;
async function copyEmail(button) {
  const email = button.dataset.email;
  let copied = false;
  try {
    await navigator.clipboard.writeText(email);
    copied = true;
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = email;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.append(textarea);
    textarea.select();
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    } finally {
      textarea.remove();
      button.focus({ preventScroll: true });
    }
  }

  const label = button.querySelector('span');
  label.textContent = copied ? '已复制' : '复制失败，请手动复制';
  clearTimeout(copyTimer);
  copyTimer = window.setTimeout(() => { label.textContent = '复制邮箱'; }, 1800);
}

document.querySelector('.copy-email').addEventListener('click', (event) => copyEmail(event.currentTarget));
document.querySelector('.to-top').addEventListener('click', () => {
  scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
});

initPageMotion();
if (!reducedMotion && 'IntersectionObserver' in window) {
  const preload = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    preload.disconnect();
    initFluid();
  }, { rootMargin: '600px' });
  document.querySelectorAll('.manifesto, .services').forEach(section => preload.observe(section));
}
