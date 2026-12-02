const skillSearch = document.querySelector('.skill-search');
const skillInput = document.querySelector('#skill-query');
const skillCount = document.querySelector('.skill-count');
const skillControls = document.querySelector('.skill-controls');
const skillButtons = [...skillControls.querySelectorAll('button')];
const skillGroups = [...document.querySelectorAll('[data-skill-group]')];
let activeCategory = 'all';

function updateSkills() {
  const query = skillInput.value.trim().toLowerCase();
  let total = 0;
  for (const group of skillGroups) {
    const inCategory = activeCategory === 'all' || group.dataset.skillGroup === activeCategory;
    let matches = 0;
    for (const skill of group.querySelectorAll('li')) {
      const visible = inCategory && skill.textContent.toLowerCase().includes(query);
      skill.hidden = !visible;
      matches += Number(visible);
    }
    group.hidden = matches === 0;
    total += matches;
  }
  skillCount.textContent = total === 0 ? 'No matching skills' : total + (total === 1 ? ' skill' : ' skills');
}

skillSearch.hidden = false;
skillControls.hidden = false;
skillInput.addEventListener('input', updateSkills);
for (const button of skillButtons) {
  const count = document.createElement('span');
  const matchingGroups = skillGroups.filter(group =>
    button.dataset.filter === 'all' || button.dataset.filter === group.dataset.skillGroup
  );
  count.className = 'filter-count';
  count.setAttribute('aria-hidden', 'true');
  count.textContent = matchingGroups.reduce((sum, group) => sum + group.querySelectorAll('li').length, 0);
  button.append(count);
  button.addEventListener('click', () => {
    activeCategory = button.dataset.filter;
    for (const option of skillButtons) {
      option.setAttribute('aria-pressed', String(option === button));
    }
    updateSkills();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      skillGroups.filter(group => !group.hidden).forEach((group, index) => {
        group.getAnimations().filter(animation => !('animationName' in animation)).forEach(animation => animation.cancel());
        group.animate(
          [{ opacity: .5, translate: '0 7px' }, { opacity: 1, translate: '0 0' }],
          { duration: 220, delay: index * 30, easing: 'ease-out' }
        );
      });
    }
  });
}
updateSkills();

const header = document.querySelector('.site-header');
const hero = document.querySelector('.hero');
const sections = [...document.querySelectorAll('.page-section')];
const navLinks = [...header.querySelectorAll('nav a')];
const revealItems = [...document.querySelectorAll('.page-section, .timeline article, .skill-group')];
const reveal = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('entered');
    reveal.unobserve(entry.target);
  }
}, {threshold: .12});
for (const item of revealItems) reveal.observe(item);

let frameScheduled = false;
function renderProgress() {
  frameScheduled = false;
  const page = document.scrollingElement;
  const range = page.scrollHeight - page.clientHeight;
  const progress = range > 0 ? Math.min(1, Math.max(0, page.scrollTop / range)) : 0;
  header.style.setProperty('--reading-progress', progress);
  const heroBounds = hero.getBoundingClientRect();
  const sceneProgress = Math.min(1, Math.max(0, -heroBounds.top / heroBounds.height));
  hero.style.setProperty('--scene-progress', sceneProgress.toFixed(3));
  const marker = innerHeight * .53;
  let current = '';
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= marker) current = '#' + section.id;
  }
  for (const link of navLinks) {
    if (link.hash === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }

}
function queueProgress() {
  if (frameScheduled) return;
  frameScheduled = true;
  requestAnimationFrame(renderProgress);
}
addEventListener('scroll', queueProgress, {passive:true});
addEventListener('resize', queueProgress);
renderProgress();

const copyEmail = document.querySelector('.copy-email');
const contactStatus = document.querySelector('.contact-status');
if (navigator.clipboard?.writeText) {
  copyEmail.hidden = false;
  copyEmail.addEventListener('click', async () => {
    const address = document.querySelector('.contact-links a[href^="mailto:"]').href.slice(7);
    try {
      await navigator.clipboard.writeText(address);
      contactStatus.textContent = 'Email address copied.';
    } catch {
      contactStatus.textContent = address;
    }
  });
}

const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
for (const link of document.querySelectorAll('[data-focus]')) {
  link.addEventListener('click', () => {
    skillInput.value = '';
    skillButtons.find(button => button.dataset.filter === link.dataset.focus)?.click();
  });
}
for (const entry of document.querySelectorAll('.career-entry')) {
  entry.addEventListener('toggle', () => {
    if (!entry.open || motionPreference.matches) return;
    entry.querySelector('.career-detail').animate(
      [{ opacity: .4, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }],
      { duration: 280, easing: 'ease-out' }
    );
  });
}

const quick = document.querySelector('.quick-dialog');
const quickTrigger = document.querySelector('.quick-trigger');
const quickInput = document.querySelector('#quick-input');
const quickResults = document.querySelector('.quick-results');
const quickCount = document.querySelector('#quick-count');
const destinations = sections.map(section => ({
  name: section.querySelector('h2').textContent,
  hash: '#' + section.id,
  category: 'Section'
}));
const skillDestinations = [...new Set(skillGroups.flatMap(group => [...group.querySelectorAll('li')].map(item => item.textContent)))].map(name => ({
  name, hash: '#skills', category: 'Skill'
}));

function updateQuickResults() {
  const query = quickInput.value.trim().toLowerCase();
  const choices = query
    ? [...destinations, ...skillDestinations].filter(item => item.name.toLowerCase().includes(query)).slice(0, 10)
    : destinations;
  quickCount.textContent = choices.length + ' results shown';
  quickResults.replaceChildren();
  if (!choices.length) {
    const empty = document.createElement('li');
    empty.textContent = 'No sections or skills found.';
    quickResults.append(empty);
    return;
  }
  for (const item of choices) {
    const row = document.createElement('li');
    const link = document.createElement('a');
    const kind = document.createElement('span');
    kind.textContent = item.category;
    link.href = item.hash;
    link.append(item.name, kind);
    link.addEventListener('click', () => {
      quick.close();
      if (item.category === 'Skill') {
        skillInput.value = item.name;
        skillButtons[0].click();
      }
      const heading = document.querySelector(item.hash + ' h2');
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    });
    row.append(link);
    quickResults.append(row);
  }
}

function openQuickSearch() {
  if (quick.open) return;
  quickInput.value = '';
  updateQuickResults();
  quick.showModal();
  quickInput.focus();
}

quickTrigger.hidden = false;
quickTrigger.addEventListener('click', openQuickSearch);
quickInput.addEventListener('input', updateQuickResults);
quickInput.addEventListener('keydown', event => {
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    quickResults.querySelector('a')?.focus();
  }
});
document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    openQuickSearch();
  }
});
