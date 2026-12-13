(() => {
  'use strict';
  const { assets, media, cards } = window.NOIR;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const text = (selector, value) => { $(selector).textContent = value; };
  const video = $('#gallery-video');
  const dialogs = $$('dialog');
  let mediaIndex = 0;
  let selectedCard = null;
  let level = 0;
  let category = 'all';
  let visibleCards = 12;
  let zoomIndex = 0;
  let playRequest = 0;
  const screenshotItems = media.filter(item => item.kind === 'image').map(item => ({ asset: item.asset, title: item.title }));

  function openDialog(dialog, trigger) {
    video.pause();
    dialog.returnFocus = trigger || document.activeElement;
    if (!dialog.open) dialog.showModal();
  }
  dialogs.forEach(dialog => {
    $('.dialog-close', dialog).addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
      if (dialog.returnFocus?.isConnected) dialog.returnFocus.focus({ preventScroll: true });
      dialog.returnFocus = null;
    });
  });

  function imageSource(img, asset, title) {
    img.src = asset.src;
    img.srcset = `${asset.small} 800w, ${asset.src} ${asset.width}w`;
    img.sizes = '(max-width: 760px) 94vw, 900px';
    img.alt = title || asset.caption;
    img.width = asset.width;
    img.height = asset.height;
  }
  function revealThumbnail() {
    const rail = $('#media-thumbnails');
    const thumb = $(`[data-media-index="${mediaIndex}"]`, rail);
    if (!thumb) return;
    const target = thumb.offsetLeft - rail.offsetLeft - (rail.clientWidth - thumb.clientWidth) / 2;
    rail.scrollTo({ left: Math.max(0, target), behavior: 'instant' });
  }
  function selectMedia(index, play = false) {
    playRequest++;
    video.pause();
    mediaIndex = (index + media.length) % media.length;
    const item = media[mediaIndex];
    text('#media-caption', item.title);
    text('#media-count', `${String(mediaIndex + 1).padStart(2, '0')} / ${media.length}`);
    text('#media-error', '');
    const isVideo = item.kind === 'video';
    video.hidden = !isVideo;
    $('#gallery-image').hidden = isVideo;
    $('#gallery-expand').hidden = isVideo;
    $('#gallery-play').hidden = !isVideo;
    if (isVideo) {
      if (video.dataset.media !== item.id) {
        video.replaceChildren();
        video.src = item.file;
        video.poster = item.poster;
        video.dataset.media = item.id;
        video.load();
      }
      video.setAttribute('aria-label', item.title);
      $('#gallery-play').setAttribute('aria-label', `Play ${item.title}`);
      $('#gallery-play b').textContent = item.id === 'trailer' ? 'WATCH THE TRAILER' : 'WATCH GAMEPLAY';
      $('#gallery-play small').textContent = item.id === 'trailer' ? '30 SECONDS OF CHESS, REWRITTEN.' : `${item.duration} · ${item.title.toUpperCase()}`;
      if (play) playVideo();
    } else {
      imageSource($('#gallery-image'), assets[item.asset], item.title);
    }
    $$('[data-media-index]').forEach(button => button.setAttribute('aria-pressed', Number(button.dataset.mediaIndex) === mediaIndex));
    revealThumbnail();
  }
  async function playVideo() {
    const request = ++playRequest;
    try {
      await video.play();
      if (request === playRequest) $('#gallery-play').hidden = true;
    } catch (error) {
      if (request === playRequest && error.name !== 'AbortError') {
        text('#media-error', 'Press the video’s play control to start playback.');
        $('#gallery-play').hidden = true;
      }
    }
  }
  media.forEach((item, index) => {
    const button = document.createElement('button');
    button.className = 'media-thumb';
    button.dataset.mediaIndex = index;
    button.setAttribute('aria-label', `${item.kind === 'video' ? 'Video' : 'Screenshot'}: ${item.title}`);
    button.setAttribute('aria-pressed', index === 0);
    const img = document.createElement('img');
    img.src = item.kind === 'video' ? item.poster : assets[item.asset].small;
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    button.append(img);
    if (item.kind === 'video') {
      const icon = document.createElement('span');
      icon.className = 'thumb-play'; icon.textContent = '▷'; icon.setAttribute('aria-hidden', 'true');
      const duration = document.createElement('span');
      duration.className = 'thumb-duration'; duration.textContent = item.duration;
      button.append(icon, duration);
    }
    button.addEventListener('click', () => selectMedia(index));
    $('#media-thumbnails').append(button);
  });
  $('#gallery-play').addEventListener('click', playVideo);
  video.addEventListener('play', () => { $('#gallery-play').hidden = true; text('#media-error', ''); });
  video.addEventListener('error', () => text('#media-error', 'The video could not load. Select another clip, or try again when your connection is ready.'));
  $('#media-prev').addEventListener('click', () => selectMedia(mediaIndex - 1));
  $('#media-next').addEventListener('click', () => selectMedia(mediaIndex + 1));
  $('#media-stage').addEventListener('keydown', event => {
    if (event.target.tagName === 'VIDEO' || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault(); selectMedia(mediaIndex + (event.key === 'ArrowRight' ? 1 : -1));
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) video.pause(); });
  new IntersectionObserver(entries => {
    if (!entries[0].isIntersecting) video.pause();
  }, { threshold: 0 }).observe($('#media-stage'));

  function showScreenshot(asset, title) {
    imageSource($('#screenshot-image'), assets[asset], title);
    text('#screenshot-caption', title || assets[asset].caption);
  }
  function openScreenshot(asset, title, trigger) {
    zoomIndex = screenshotItems.findIndex(item => item.asset === asset);
    if (zoomIndex < 0) zoomIndex = 0;
    showScreenshot(asset, title);
    openDialog($('#screenshot-dialog'), trigger);
  }
  function nextScreenshot(delta) {
    zoomIndex = (zoomIndex + delta + screenshotItems.length) % screenshotItems.length;
    const item = screenshotItems[zoomIndex];
    showScreenshot(item.asset, item.title);
  }
  $('#gallery-expand').addEventListener('click', event => {
    const item = media[mediaIndex];
    if (item.kind === 'image') openScreenshot(item.asset, item.title, event.currentTarget);
  });
  $('#screenshot-prev').addEventListener('click', () => nextScreenshot(-1));
  $('#screenshot-next').addEventListener('click', () => nextScreenshot(1));
  $('#screenshot-dialog').addEventListener('keydown', event => {
    if (['ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault(); nextScreenshot(event.key === 'ArrowRight' ? 1 : -1);
    }
  });
  $('#feature-image-button').addEventListener('click', event => openScreenshot(event.currentTarget.dataset.zoom, $('#feature-image-button img').alt, event.currentTarget));

  function keyboardTabs(selector) {
    const tabs = $$(selector);
    tabs.forEach((tab, index) => tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault(); tabs[next].click(); tabs[next].focus({ preventScroll: true });
    }));
  }
  const features = {
    journey: { image: 'noir-map', label: 'YOUR JOURNEY', title: 'Every room.\nA new decision.', description: 'Choose a traveler, assemble your army, and follow connected paths through duels, shops, Gambits and bosses.', points: ['Choose your route', 'Improve your deck and army', 'Prepare for the next king'] },
    cards: { image: 'current-spawn', label: 'YOUR HAND', title: 'The rules are\nin your hands.', description: 'Play a card to reshape the battle. Summon pieces, change the board, and combine active cards with chance-triggered Arcana.', points: ['74 playable cards and 22 Arcana', 'Upgrade abilities through four levels', 'Turn a difficult position into an opportunity'] },
    bosses: { image: 'current-boss', label: 'YOUR OPPONENTS', title: 'These kings\nhave other ideas.', description: 'Face bosses with their own personalities and powers. A frightened king escapes, calls for protection, and turns his pawns into a new threat.', points: ['React to emergency boss abilities', 'Adapt your army and your hand', 'Find more than one route to victory'] }
  };
  $$('[data-feature]').forEach(button => button.addEventListener('click', () => {
    const id = button.dataset.feature;
    const feature = features[id];
    $$('[data-feature]').forEach(tab => { const selected = tab === button; tab.setAttribute('aria-selected', selected); tab.tabIndex = selected ? 0 : -1; });
    $('#feature-panel').setAttribute('aria-labelledby', button.id);
    $('#feature-image-button').dataset.zoom = feature.image;
    $('#feature-image-button').setAttribute('aria-label', `Enlarge ${assets[feature.image].caption}`);
    imageSource($('#feature-image-button img'), assets[feature.image]);
    text('#feature-label', feature.label);
    $('#feature-title').replaceChildren();
    feature.title.split('\n').forEach((line, index) => { if (index) $('#feature-title').append(document.createElement('br')); $('#feature-title').append(document.createTextNode(line)); });
    text('#feature-description', feature.description);
    $('#feature-points').replaceChildren(...feature.points.map(point => { const li = document.createElement('li'); li.textContent = point; return li; }));
  }));
  keyboardTabs('[data-feature]');

  const priorities = ['sniper', 'glitch', 'armageddon', 'fasting', 'eyeforaneye', 'sleightofhand', 'arcana-chariot', 'longlivetheking'];
  const orderedCards = [...cards].sort((a, b) => {
    const rank = card => priorities.includes(card.id) ? priorities.indexOf(card.id) : priorities.length;
    return rank(a) - rank(b) || a.title.localeCompare(b.title);
  });
  function renderCatalog(append = false) {
    const query = $('#card-search').value.trim().toLowerCase();
    const matches = orderedCards.filter(card => (category === 'all' || card.category === category) && `${card.title} ${card.effects.join(' ')} ${card.spawn} ${card.trigger || ''}`.toLowerCase().includes(query));
    const grid = $('#catalog-grid');
    const start = append ? grid.children.length : 0;
    if (!append) grid.replaceChildren();
    matches.slice(start, visibleCards).forEach(card => {
      const button = document.createElement('button');
      button.className = 'catalog-card'; button.dataset.card = card.id;
      button.setAttribute('aria-label', `Inspect ${card.title}`);
      const img = document.createElement('img'); img.src = card.src; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
      const title = document.createElement('strong'); title.textContent = card.title;
      const type = document.createElement('small'); type.textContent = card.category.toUpperCase();
      button.append(img, title, type);
      button.addEventListener('click', () => showCard(card.id, button));
      grid.append(button);
    });
    text('#catalog-count', `${matches.length} ${matches.length === 1 ? 'card' : 'cards'} · showing ${Math.min(visibleCards, matches.length)}`);
    $('#load-more').hidden = matches.length <= visibleCards;
    $('#catalog-empty').hidden = matches.length > 0;
    if (!append) $('.catalog-scroll').scrollTop = 0;
  }
  $('#open-catalog').addEventListener('click', event => { renderCatalog(); openDialog($('#catalog-dialog'), event.currentTarget); });
  $('#card-search').addEventListener('input', () => { visibleCards = 12; renderCatalog(); });
  $$('[data-card-filter]').forEach(button => button.addEventListener('click', () => {
    category = button.dataset.cardFilter; visibleCards = 12;
    $$('[data-card-filter]').forEach(filter => filter.setAttribute('aria-pressed', filter === button));
    renderCatalog();
  }));
  $('#load-more').addEventListener('click', () => {
    const oldCount = $('#catalog-grid').children.length;
    visibleCards += 12; renderCatalog(true);
    $('#catalog-grid').children[oldCount]?.focus({ preventScroll: true });
  });
  function updateCard() {
    const arcana = selectedCard.category === 'arcana';
    const effect = selectedCard.effects[Math.min(level, selectedCard.effects.length - 1)] || '';
    text('#card-effect', effect); text('#flip-effect', effect);
    text('#card-cost', arcana ? 'Passive Arcana · chance-based trigger' : `${selectedCard.costs[level]} Ether · Level ${level}`);
    text('#card-spawn', selectedCard.spawn ? `Right-click spawns: ${selectedCard.spawn}` : '');
    $('#card-spawn').hidden = !selectedCard.spawn;
    text('#card-trigger', arcana ? `Trigger: ${selectedCard.trigger}. Activation is chance-based.` : '');
    $('#card-trigger').hidden = !arcana;
    $('#card-levels').hidden = arcana;
    $$('[data-level]').forEach(button => button.setAttribute('aria-pressed', Number(button.dataset.level) === level));
  }
  function showCard(id, trigger) {
    selectedCard = cards.find(card => card.id === id);
    if (!selectedCard) return;
    level = 0;
    $('#card-art').src = selectedCard.src; $('#card-art').alt = `${selectedCard.title} card artwork`;
    text('#card-title', selectedCard.title); text('#flip-title', selectedCard.title);
    const label = `${selectedCard.category.toUpperCase()}${selectedCard.rarity ? ' / ' + selectedCard.rarity.toUpperCase() : ''}`;
    text('#card-category', label); text('#flip-category', label);
    $('#flip-card').classList.remove('flipped'); $('#flip-card').setAttribute('aria-pressed', 'false'); $('#flip-card').setAttribute('aria-label', 'Flip card to read its effect');
    $('#watch-card').hidden = !['sniper', 'glitch', 'armageddon'].includes(id);
    updateCard();
    openDialog($('#card-dialog'), trigger);
    $('.card-detail-layout').scrollTop = 0;
  }
  $$('.featured-card').forEach(button => button.addEventListener('click', () => showCard(button.dataset.card, button)));
  $$('[data-level]').forEach(button => button.addEventListener('click', () => { level = Number(button.dataset.level); updateCard(); }));
  $('#flip-card').addEventListener('click', event => {
    const flipped = event.currentTarget.classList.toggle('flipped');
    event.currentTarget.setAttribute('aria-pressed', flipped);
    event.currentTarget.setAttribute('aria-label', flipped ? 'Flip card back to artwork' : 'Flip card to read its effect');
  });
  $('#watch-card').addEventListener('click', () => {
    const index = media.findIndex(item => item.id === selectedCard.id);
    [$('#card-dialog'), $('#catalog-dialog')].forEach(dialog => { dialog.returnFocus = null; if (dialog.open) dialog.close(); });
    selectMedia(index, true);
    $('#media').scrollIntoView({ behavior: 'instant', block: 'center' });
    $('#media-stage').focus({ preventScroll: true });
  });

  const styles = {
    both: ['Chess + cards', 'You', 'You', 'Move your pieces and play your cards yourself.'],
    cards: ['Cards only', 'Computer', 'You', 'Focus on your hand. The computer handles your chess moves.'],
    chess: ['Chess only', 'You', 'Computer', 'Focus on the board. The computer plays your cards.'],
    auto: ['Autoplay', 'Computer', 'Computer', 'Watch both sides play. The computer handles your pieces and cards.']
  };
  $$('[data-play-style]').forEach(button => button.addEventListener('click', () => {
    const style = styles[button.dataset.playStyle];
    $$('[data-play-style]').forEach(option => { const active = option === button; option.setAttribute('aria-pressed', active); option.textContent = active ? `〈 ${styles[option.dataset.playStyle][0]} 〉` : styles[option.dataset.playStyle][0]; });
    text('#chess-controller', style[1]); text('#card-controller', style[2]); text('#control-description', style[3]);
  }));

  const root = 'https://github.com/Pejman712/CH_Install/raw/refs/heads/main/';
  const platforms = {
    windows: { name: 'Windows', label: 'WINDOWS / x64', file: 'ChessHallucinationNoir-2026.12.12.1-Windows-x64-Setup.exe', size: '.exe · 242 MB', os: 'Windows 10 / 11, 64-bit', graphics: 'OpenGL 3.3 or Direct3D 11', step: 'Open the .exe and follow the setup wizard.' },
    ubuntu: { name: 'Ubuntu', label: 'UBUNTU / amd64', file: 'ChessHallucinationNoir-2026.12.12.1-Ubuntu-amd64.deb', size: '.deb · 235 MB', os: 'Ubuntu 22.04 or newer, 64-bit', graphics: 'OpenGL 3.3', step: 'Open the .deb with Ubuntu’s software installer, or run the command below from its folder.' }
  };
  let selectedPlatform = /Linux/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent) ? 'ubuntu' : 'windows';
  function downloadPlatform(id) {
    selectedPlatform = id;
    const platform = platforms[id];
    $$('[data-platform]').forEach(button => button.setAttribute('aria-pressed', button.dataset.platform === id));
    $('#download-file').href = root + platform.file;
    text('#download-file', `Download ${platform.name} installer ↗`);
    text('#download-meta', `${platform.size} · Intel / AMD x64`);
    text('#download-step', platform.step);
    $('#ubuntu-command').hidden = id !== 'ubuntu';
    text('#copy-command', 'Copy');
  }
  $$('[data-download]').forEach(button => button.addEventListener('click', () => { downloadPlatform(selectedPlatform); openDialog($('#download-dialog'), button); }));
  $$('[data-platform]').forEach(button => button.addEventListener('click', () => downloadPlatform(button.dataset.platform)));
  $('#copy-command').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('#install-command').value);
      text('#copy-command', 'Copied');
    } catch {
      $('#install-command').focus(); $('#install-command').select(); text('#copy-command', 'Select & copy');
    }
  });
  $$('[data-requirements]').forEach(button => button.addEventListener('click', () => {
    const id = button.dataset.requirements;
    const platform = platforms[id];
    selectedPlatform = id;
    $$('[data-requirements]').forEach(tab => { const selected = tab === button; tab.setAttribute('aria-selected', selected); tab.tabIndex = selected ? 0 : -1; });
    $('#requirements-panel').setAttribute('aria-labelledby', button.id);
    text('#req-os', platform.os); text('#req-graphics', platform.graphics);
    text('#platform-label', platform.label);
    text('#platform-install', id === 'ubuntu' ? 'Open the .deb with Ubuntu’s software installer. The installation guide also includes an APT command.' : platform.step);
    $('#platform-download-link').href = root + platform.file;
    text('#platform-download-link', `Download ${platform.name} installer ↗`);
    text('#platform-size', `${platform.size} · full game + Demo`);
  }));
  keyboardTabs('[data-requirements]');

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  function motion(paused) {
    document.documentElement.classList.toggle('motion-paused', paused);
    $('#motion-toggle').setAttribute('aria-pressed', paused);
    text('#motion-toggle', paused ? 'Resume motion' : 'Pause motion');
    if (paused) video.pause();
  }
  $('#motion-toggle').addEventListener('click', () => motion(!document.documentElement.classList.contains('motion-paused')));
  reducedMotion.addEventListener('change', event => motion(event.matches));
  motion(reducedMotion.matches);
  selectMedia(0);
})();
