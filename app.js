(() => {
  'use strict';
  const {editions, assets} = window.ARCHIVE;
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  let era = editions[0], screen = 'menu', lastFocus;
  const setImage = (image, key) => {
    const asset = assets[key];
    image.src = asset.src;
    image.srcset = `${asset.small} 800w, ${asset.src} ${asset.width}w`;
    image.alt = asset.caption;
    image.width = asset.width;
    image.height = asset.height;
  };
  const chooseScreen = (value) => {
    screen = Object.hasOwn(era.screens, value) ? value : 'menu';
    const key = era.screens[screen];
    setImage($('#edition-image-button img'), key);
    $('#edition-image-button').dataset.image = key;
    $('#edition-image-button').setAttribute('aria-label', `Enlarge: ${assets[key].caption}`);
    $('#edition-caption').textContent = `${assets[key].caption} / gameplay capture`;
    $$('[data-screen]').forEach(b => b.setAttribute('aria-pressed', b.dataset.screen === screen));
  };
  const chooseEdition = (id) => {
    era = editions.find(e => e.id === id);
    $$('[data-edition]').forEach(b => {
      b.setAttribute('aria-selected', b.dataset.edition === id);
      b.tabIndex = b.dataset.edition === id ? 0 : -1;
    });
    $('#edition-panel').setAttribute('aria-labelledby', `tab-${id}`);
    $('#edition-eyebrow').textContent = era.eyebrow;
    $('#edition-title').textContent = era.title;
    $('#edition-text').textContent = era.text;
    $('#edition-date').textContent = era.date;
    $('#edition-tags').replaceChildren(...era.tags.map(tag => {
      const span = document.createElement('span'); span.textContent = tag; return span;
    }));
    $('#screen-choices').replaceChildren(...Object.keys(era.screens).map(name => {
      const button = document.createElement('button');
      button.dataset.screen = name;
      button.textContent = name[0].toUpperCase()+name.slice(1);
      button.setAttribute('aria-pressed', 'false');
      return button;
    }));
    chooseScreen(screen);
  };
  $('.edition-tabs').addEventListener('click', event => {
    const button = event.target.closest('[data-edition]');
    if (button) chooseEdition(button.dataset.edition);
  });
  $('.edition-tabs').addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const current = editions.indexOf(era);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? editions.length-1 :
      (current + (event.key === 'ArrowRight' ? 1 : -1) + editions.length) % editions.length;
    chooseEdition(editions[next].id);
    $(`#tab-${era.id}`).focus({preventScroll:true});
    $(`#tab-${era.id}`).scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  });
  $('#screen-choices').addEventListener('click', event => {
    const button = event.target.closest('[data-screen]');
    if (button) chooseScreen(button.dataset.screen);
  });
  const range = $('#comparison');
  const updateCompare = () => {
    range.closest('.compare').style.setProperty('--split', `${range.value}%`);
    range.setAttribute('aria-valuetext', `${range.value}% original, ${100-range.value}% Noir`);
  };
  range.addEventListener('input', updateCompare); updateCompare();

  const lightbox = $('#lightbox');
  let lightboxKeys = [], lightboxIndex = 0;
  const showImage = (key) => {
    const a=assets[key];
    $('#lightbox-image').src = a.src;
    $('#lightbox-image').alt = a.caption;
    $('#lightbox-title').textContent = a.caption;
    $('#lightbox-kind').textContent = a.kind;
  };
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-image]');
    if (!button) return;
    lastFocus=button;
    lightboxKeys = [...new Set($$('[data-image]').filter(b => b.getClientRects().length).map(b => b.dataset.image))];
    lightboxIndex = lightboxKeys.indexOf(button.dataset.image);
    showImage(button.dataset.image);
    lightbox.showModal();
  });
  const step = (direction) => {
    lightboxIndex = (lightboxIndex + direction + lightboxKeys.length) % lightboxKeys.length;
    showImage(lightboxKeys[lightboxIndex]);
  };
  $('#previous-image').addEventListener('click', () => step(-1));
  $('#next-image').addEventListener('click', () => step(1));
  lightbox.addEventListener('keydown', event => {
    if(event.key === 'ArrowRight') {event.preventDefault();step(1);}
    if(event.key === 'ArrowLeft') {event.preventDefault();step(-1);}
  });
  const trailer = $('#trailer-dialog'), video = $('video', trailer);
  $('#watch-trailer').addEventListener('click', () => {
    lastFocus = $('#watch-trailer'); trailer.showModal();
    video.play().catch(() => {});
  });
  $$('dialog').forEach(dialog => {
    $('.dialog-close', dialog).addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if(event.target !== dialog) return;
      const r=dialog.getBoundingClientRect();
      if(event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
      if(dialog === trailer) video.pause();
      if(lastFocus && (dialog === trailer || dialog === lightbox)) lastFocus.focus({preventScroll:true});
    });
  });
  const motionButton = $('#motion-toggle');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let paused = reduced;
  const motion = () => {
    document.documentElement.classList.toggle('motion-paused',paused);
    motionButton.setAttribute('aria-pressed',paused);
    motionButton.textContent = paused ? 'Motion paused' : 'Pause motion';
  };
  motionButton.addEventListener('click', () => {paused = !paused; motion();}); motion();
  let queued = false;
  const progress = () => {
    const total = document.documentElement.scrollHeight-window.innerHeight;
    $('.reading-progress').style.width = `${total > 0 ? window.scrollY/total*100 : 0}%`;
    queued=false;
  };
  window.addEventListener('scroll', () => {
    if(!queued){queued=true;requestAnimationFrame(progress);}
  },{passive:true});
  window.addEventListener('resize',progress); progress();
})();
