import {canViewer, mountCan} from './can.js';

const title = 'Комбуча чорниця та ожина';
const price = 72;
const flavorIds = [1, 2, 3];
const home = document.querySelector('#home');
const page = document.querySelector('#page');
const drawer = document.querySelector('#drawer');
const badge = document.querySelector('#badge');
const products = document.querySelector('#products');
const motionAllowed = matchMedia('(prefers-reduced-motion: no-preference)');
const reviews = document.querySelector('#review-list');
const announcement = document.querySelector('#announcement');
let cart = {};
let returnFocus;
let orderComplete = false;
let checkoutDraft = {};

try {
  const saved = JSON.parse(localStorage.getItem('spraga-cart'));
  cart = Object.fromEntries(flavorIds.flatMap(id =>
    Number.isInteger(saved?.[id]) && saved[id] > 0 ? [[id, Math.min(saved[id], 99)]] : []
  ));
} catch {
  // The storefront can run with an in-memory cart when storage is unavailable.
}

const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const photo = id => `assets/flavor-${id}.webp`;
const count = () => Object.values(cart).reduce((sum, value) => sum + value, 0);
const money = value => `${value.toLocaleString('uk-UA', {minimumFractionDigits: 2})} грн`;
const closeLink = (href, label) => `<a class="icon close" href="${href}" aria-label="${label}">${icon('cross')}</a>`;

products.innerHTML = flavorIds.map(id => `
  <article class="product-card">
    <a class="product-image" data-flavor="${id}" href="#product/${id}"><img src="${photo(id)}" width="420" height="420" alt="${title}" loading="lazy"></a>
    <div class="product-caption">
      <div>
        <a class="product-title" href="#product/${id}">
          <img class="caption-art" src="assets/flavor-card-title.webp" width="526" height="54" alt="${title.toLowerCase()}">
          <span class="caption-text">${title.toLowerCase()}</span>
        </a>
        <small>банка 330 мл</small><span>72 грн</span></div>
      <button class="icon round" data-action="add" data-id="${id}" aria-label="Додати в кошик" title="додати в кошик">${icon('basket')}</button>
    </div>
  </article>
`).join('');

function itemList() {
  if (!count()) return '<p class="empty">Кошик порожній.</p>';
  return Object.entries(cart).map(([id, quantity]) => `
    <article class="line">
      <a href="#product/${id}" aria-label="${title}"><img src="${photo(id)}" alt=""></a>
      <div class="line-details">
        <div><strong>${title}</strong><small>банка 330 мл</small></div>
        <button type="button" class="icon" data-action="remove" data-id="${id}" aria-label="Видалити товар">${icon('trash')}</button>
        <div class="line-bottom">
          <div class="stepper">
            <button type="button" data-action="minus" data-id="${id}" aria-label="Зменшити кількість">−</button>
            <span>${quantity} шт</span>
            <button type="button" data-action="plus" data-id="${id}" aria-label="Збільшити кількість">+</button>
          </div>
          <span class="total">${money(quantity * price)}</span>
        </div>
      </div>
    </article>
  `).join('');
}

function updateCart() {
  badge.hidden = !count();
  badge.textContent = count();
  document.querySelector('#drawer-items').innerHTML = itemList();
  drawer.querySelector('.bottom-button').textContent = count() ? 'купити' : 'обрати смак';
  drawer.querySelector('.bottom-button').href = count() ? '#cart' : '#flavors';
  const pageItems = page.querySelector('[data-items]');
  if (pageItems) pageItems.innerHTML = itemList();
  const total = page.querySelector('[data-total]');
  if (total) total.textContent = money(count() * price);
  const checkout = page.querySelector('[data-checkout]');
  if (checkout) {
    checkout.textContent = count() ? 'оформити замовлення' : 'обрати смак';
    checkout.href = count() ? '#checkout' : '#flavors';
  }
  const submit = page.querySelector('[type="submit"]');
  if (submit) submit.disabled = !count();
}

function changeQuantity(id, quantity) {
  if (!flavorIds.includes(id)) return;
  if (quantity > 0) cart[id] = Math.min(quantity, 99);
  else delete cart[id];
  try {
    localStorage.setItem('spraga-cart', JSON.stringify(cart));
  } catch {
    // The active session still has the latest cart.
  }
  updateCart();
  announcement.textContent = `Кошик. Кількість товарів: ${count()}.`;
}

function productPage(id) {
  return `<section class="product-page">
    ${closeLink('#flavors', 'Назад до смаків')}
    ${canViewer(id === 1 ? 'assets/product.webp' : photo(id), title, id)}
    <div class="product-copy">
      <h1>${title}</h1><p>лісова насолода</p>
      <p>Це смак літніх лісових ягід: у першому ковтку — тиха глибина чорниці, оксамитова й м’яка, а за нею розкривається ожина — яскрава, з легкою дикою терпкістю. Легка ігристість та природна кислинка освіжає й пробуджує уяву.</p>
      <ul><li>живий напій-пробіотик</li><li>об’єм - 330 мл</li><li>тип пакування - жерстяна банка</li><li>умови зберігання: 120 днів при температурі від +4°С до +8°С</li></ul>
      <div class="product-actions"><span>ціна: 72 грн</span><button class="button" data-action="add" data-id="${id}">купити</button></div>
    </div>
  </section>`;
}

function cartPage() {
  return `<section class="purchase-grid">
    ${closeLink('#flavors', 'Назад до смаків')}
    <div><h1>товари:</h1><div data-items></div></div>
    <div class="order-side">
      <div class="summary"><h2>загалом:</h2><span data-total></span></div>
      <label>промокод<span class="field"><input name="promo" placeholder="Введіть промокод" autocomplete="off"></span></label>
      <a class="button" data-checkout href="#checkout">оформити замовлення</a>
    </div>
  </section>`;
}

function field(name, label, type = 'text', autocomplete = 'off') {
  return `<label class="field"><span class="visually-hidden">${label}</span><input name="${name}" placeholder="${label}" type="${type}" autocomplete="${autocomplete}" required></label>`;
}

function checkoutPage() {
  return `<form id="checkout-form" class="purchase-grid checkout">
    ${closeLink('#cart', 'Назад до кошика')}
    <a class="checkout-logo" href="#" aria-label="SPRAGA — головна"><img src="assets/logo.webp" alt="SPRAGA"></a>
    <div>
      <h1>особисті дані</h1>
      ${field('surname', 'Прізвище', 'text', 'family-name')}
      ${field('given', 'ім’я', 'text', 'given-name')}
      ${field('phone', 'телефон', 'tel', 'tel')}
      ${field('email', 'email', 'email', 'email')}
      <h2>інформація про доставку</h2>
      ${field('city', 'місто', 'text', 'address-level2')}
      ${field('branch', 'нова пошта')}
      <fieldset>
        <legend><h2>оплата</h2></legend>
        <label class="payment"><input type="radio" name="payment" value="google-pay" checked>Google pay</label>
        <label class="payment"><input type="radio" name="payment" value="cash">готівкою при отриманні</label>
      </fieldset>
    </div>
    <div class="order-side"><h2>товари:</h2><div data-items></div><button type="submit" class="button">підтвердити замовлення</button></div>
  </form>`;
}

function successPage() {
  return `<section class="success"><div class="success-box">
    ${closeLink('#flavors', 'Повернутися до смаків')}
    <span class="checkmark" aria-hidden="true">✓</span>
    <h1>дякуємо за замовлення!</h1>
    <p>Демо-замовлення успішно оформлено.</p>
  </div></section>`;
}

function renderRoute(event) {
  const wasHome = !home.hidden;
  if (drawer.open) drawer.close();
  const [route, id] = location.hash.slice(1).split('/');
  if (route === 'checkout' && !count()) {
    location.replace('#cart');
    return;
  }
  if (route === 'success' && !orderComplete) {
    location.replace('#flavors');
    return;
  }
  const markup = {
    product: () => productPage(flavorIds.includes(Number(id)) ? Number(id) : 1),
    cart: cartPage,
    checkout: checkoutPage,
    success: successPage
  };
  const render = Object.hasOwn(markup, route) ? markup[route] : null;
  const isPage = Boolean(render);
  home.hidden = isPage;
  page.hidden = !isPage;
  page.innerHTML = render ? render() : '';
  if (route === 'product') mountCan(page.querySelector('.can-viewer'));
  const labels = {product: title, cart: 'Кошик', checkout: 'Оформлення замовлення', success: 'Дякуємо за замовлення'};
  document.title = isPage ? `${labels[route]} — SPRAGA` : 'SPRAGA — комбуча';
  if (route === 'checkout') {
    for (const [name, value] of Object.entries(checkoutDraft)) {
      page.querySelector('form').elements.namedItem(name).value = value;
    }
  }
  updateCart();
  if (isPage) {
    window.scrollTo({top: 0, behavior: 'instant'});
    const heading = page.querySelector('h1');
    heading.tabIndex = -1;
    heading.focus({preventScroll: true});
  } else if (route) {
    document.getElementById(route)?.scrollIntoView({
      behavior: event && wasHome && motionAllowed.matches ? 'smooth' : 'instant'
    });
  } else {
    window.scrollTo({top: 0, behavior: 'instant'});
  }
}

function openDrawer(trigger) {
  returnFocus = trigger;
  if (!drawer.open) {
    drawer.showModal();
    if (!glowLayer.hidden && glowLayer.showPopover) {
      glowLayer.hidePopover();
      glowLayer.showPopover();
    }
  }
}

drawer.addEventListener('close', () => {
  if (returnFocus?.isConnected) returnFocus.focus({preventScroll: true});
});
drawer.addEventListener('click', event => {
  if (event.target === drawer && event.clientX < drawer.getBoundingClientRect().left) drawer.close();
});

function showFlavorCards(cards, replay = false) {
  cards.forEach((card, index) => card.style.setProperty('--index', index));
  if (!replay || !motionAllowed.matches) {
    cards.forEach(card => card.classList.add('show'));
    return;
  }

  for (const card of cards) {
    clearTimeout(card.flavorEntranceTimer);
    card.classList.add('flavor-reset');
    card.classList.remove('show');
    card.flavorEntranceTimer = setTimeout(() => {
      card.classList.remove('flavor-reset');
      card.classList.add('show');
    }, 50);
  }
}

function advance(list) {
  const last = list.scrollWidth - list.clientWidth;
  if (last > 4 && getComputedStyle(list).overflowX === 'auto') {
    const current = list.scrollLeft;
    const next = current >= last - 4 ? 0 : Math.min(last, current + list.firstElementChild.clientWidth + 14);
    if (list === products) {
      const cards = [...list.children];
      const origin = cards[0].offsetLeft;
      const incoming = cards.filter(card => {
        const start = card.offsetLeft - origin;
        const end = start + card.offsetWidth;
        return end > next && start < next + list.clientWidth &&
          (next === 0 || end > current + list.clientWidth);
      });
      showFlavorCards(incoming, true);
    }
    list.scrollTo({left: next, behavior: motionAllowed.matches ? 'smooth' : 'instant'});
    return;
  }
  list.append(list.firstElementChild);
  if (list === products) {
    showFlavorCards([...list.children], true);
  } else if (motionAllowed.matches) {
    list.animate([{opacity: .65}, {opacity: 1}], {duration: 200, easing: 'ease-out'});
  }
}

if ('IntersectionObserver' in window) {
  const aboutStory = document.querySelector('.about-story');
  const aboutFrames = [...aboutStory.children];
  const waterFrame = document.querySelector('.water-frame');
  const revealTargets = [products, waterFrame];
  products.classList.add('scroll-reveal');
  aboutStory.classList.add('scroll-reveal');
  waterFrame.classList.add('scroll-reveal');
  const resetVisibility = .14;
  const revealVisibility = .24;
  const revealed = new WeakSet();

  const revealObserver = new IntersectionObserver(entries => {
    for (const {target, intersectionRatio} of entries) {
      const blocks = [...target.children];
      if (revealed.has(target) && intersectionRatio < resetVisibility) {
        revealed.delete(target);
        for (const block of blocks) {
          clearTimeout(block.flavorEntranceTimer);
          block.classList.remove('show', 'flavor-reset');
        }
      } else if (!revealed.has(target) && intersectionRatio >= revealVisibility) {
        revealed.add(target);
        if (target === products) showFlavorCards(blocks);
        else blocks[0].classList.add('show');
      }
    }
  }, {threshold: [resetVisibility, revealVisibility]});
  revealTargets.forEach(target => revealObserver.observe(target));

  const productionSection = document.querySelector('#production');
  const reviewArtFrame = document.querySelector('.review-art-frame');
  const footer = document.querySelector('footer');
  [productionSection, reviewArtFrame, reviews, footer]
    .forEach(section => section.classList.add('scroll-reveal'));

  const sectionBlockObserver = new IntersectionObserver(entries => {
    let index = 0;
    for (const {target, isIntersecting, intersectionRatio} of entries) {
      for (const block of target.children) {
        if (!isIntersecting) {
          block.classList.remove('show');
        } else if (intersectionRatio >= .12 && !block.classList.contains('show')) {
          block.style.setProperty('--index', index++);
          block.classList.add('show');
        }
      }
    }
  }, {threshold: [0, .12]});
  [...aboutFrames, ...productionSection.children, reviewArtFrame, reviews, ...footer.children]
    .forEach(frame => sectionBlockObserver.observe(frame));

  const reviewArtwork = document.querySelector('.reviews h2');
  const production = document.querySelector('#production');
  let parallaxFrame = 0;
  function updateParallax() {
    parallaxFrame = 0;
    const productionBounds = production.getBoundingClientRect();
    if (motionAllowed.matches && productionBounds.height && productionBounds.top < innerHeight && productionBounds.bottom > 0) {
      const progress = Math.min(1, (innerHeight - productionBounds.top) / (innerHeight + productionBounds.height * .35));
      production.style.setProperty('--production-progress', progress);
    } else {
      production.style.removeProperty('--production-progress');
    }

    const bounds = reviewArtwork.getBoundingClientRect();
    if (motionAllowed.matches && bounds.bottom > 0 && bounds.top < innerHeight) {
      const progress = (innerHeight - bounds.top) / (innerHeight + bounds.height);
      reviewArtwork.style.setProperty('--splash-offset', `${(progress - .5) * 34}px`);
    } else {
      reviewArtwork.style.removeProperty('--splash-offset');
    }
  }
  function queueParallax() {
    if (!parallaxFrame) parallaxFrame = requestAnimationFrame(updateParallax);
  }
  window.addEventListener('scroll', queueParallax, {passive: true});
  window.addEventListener('resize', queueParallax);
  window.addEventListener('hashchange', queueParallax);
  motionAllowed.addEventListener('change', queueParallax);
  queueParallax();

  const water = document.querySelector('.water-film');
  const toggle = document.querySelector('.water-toggle');
  let waterInView = false;
  let userPausedWater = false;

  function updateWater() {
    toggle.hidden = !motionAllowed.matches;
    if (waterInView && !document.hidden && motionAllowed.matches && !userPausedWater) {
      water.play().catch(() => {});
    } else {
      water.pause();
    }
  }

  function updateWaterButton() {
    toggle.setAttribute('aria-label', water.paused ? 'Відтворити рух води' : 'Призупинити рух води');
    toggle.firstElementChild.textContent = water.paused ? '▶' : 'Ⅱ';
  }

  water.addEventListener('play', updateWaterButton);
  water.addEventListener('pause', updateWaterButton);
  toggle.addEventListener('click', () => {
    userPausedWater = !water.paused;
    updateWater();
  });

  new IntersectionObserver(([entry]) => {
    waterInView = entry.isIntersecting && entry.intersectionRatio >= .15;
    updateWater();
  }, {threshold: .15}).observe(water);
  motionAllowed.addEventListener('change', updateWater);
  document.addEventListener('visibilitychange', updateWater);
}

document.addEventListener('click', event => {
  const button = event.target.closest('button, a.button');
  if (button && motionAllowed.matches) {
    button.getAnimations().filter(animation => animation.id === 'press-glow')
      .forEach(animation => animation.cancel());
    button.animate(
      [{filter: 'brightness(1.14) drop-shadow(0 0 7px #ffc12399)'}, {filter: 'none'}],
      {id: 'press-glow', duration: 380, easing: 'ease-out'}
    );
  }
  const control = event.target.closest('[data-action]');
  if (!control) {
    if (event.target.closest('a[href^="#"]') && drawer.open) drawer.close();
    return;
  }
  const {action, id: rawId} = control.dataset;
  const id = Number(rawId);
  const quantity = cart[id] || 0;
  switch (action) {
    case 'add':
      changeQuantity(id, quantity + 1);
      openDrawer(control);
      break;
    case 'drawer':
      openDrawer(control);
      break;
    case 'close-drawer':
      drawer.close();
      break;
    case 'plus':
    case 'minus':
    case 'remove': {
      const region = control.closest('#drawer, #page');
      changeQuantity(id, action === 'remove' ? 0 : quantity + (action === 'plus' ? 1 : -1));
      const next = region.querySelector(`[data-action="${action}"][data-id="${id}"]`) ||
        region.querySelector('.bottom-button, [data-checkout], .close');
      next?.focus({preventScroll: true});
      break;
    }
    case 'next-flavor':
      advance(products);
      break;
    case 'next-review':
      advance(reviews);
      break;
  }
});

document.addEventListener('input', event => {
  if (event.target.form?.id === 'checkout-form') {
    checkoutDraft = Object.fromEntries(new FormData(event.target.form));
  }
});

document.addEventListener('submit', event => {
  if (event.target.id !== 'checkout-form') return;
  event.preventDefault();
  if (!count()) return;
  for (const id of flavorIds) delete cart[id];
  try {
    localStorage.removeItem('spraga-cart');
  } catch {
    // The in-memory cart is already empty.
  }
  checkoutDraft = {};
  orderComplete = true;
  location.hash = 'success';
});

window.addEventListener('hashchange', renderRoute);
renderRoute();

const glowLayer = document.querySelector('.cursor-glow-layer');
const glow = glowLayer.firstElementChild;
const glowAllowed = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
if (glowLayer.showPopover) glowLayer.popover = 'manual';

let glowPosition;
let glowTarget;
let glowFrame = 0;

function hideGlow() {
  cancelAnimationFrame(glowFrame);
  glowFrame = 0;
  glowPosition = undefined;
  glowLayer.hidePopover?.();
  glowLayer.hidden = true;
  glowLayer.classList.remove('is-over-control');
}

function positionGlow() {
  glowFrame = 0;
  const dx = glowTarget.x - glowPosition.x;
  const dy = glowTarget.y - glowPosition.y;
  const settled = Math.hypot(dx, dy) < .5;
  glowPosition.x += settled ? dx : dx * .22;
  glowPosition.y += settled ? dy : dy * .22;
  glow.style.transform = `translate3d(${glowPosition.x}px, ${glowPosition.y}px, 0)`;
  if (!settled) glowFrame = requestAnimationFrame(positionGlow);
}

document.addEventListener('pointermove', event => {
  if (!glowAllowed.matches || event.pointerType !== 'mouse') {
    hideGlow();
    return;
  }
  glowLayer.classList.toggle('is-over-control', Boolean(event.target.closest('a, button, .product-card')));
  glowTarget = {x: event.clientX, y: event.clientY};
  if (!glowPosition) {
    glowPosition = {...glowTarget};
    positionGlow();
    glowLayer.hidden = false;
    glowLayer.showPopover?.();
  } else if (!glowFrame) {
    glowFrame = requestAnimationFrame(positionGlow);
  }
}, {passive: true});
document.documentElement.addEventListener('pointerleave', hideGlow);
window.addEventListener('blur', hideGlow);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hideGlow();
});
glowAllowed.addEventListener('change', hideGlow);
