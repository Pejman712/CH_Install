(() => {
  'use strict';
  const {videos, cards} = window.INTERACTIVE;
  const {assets, editions} = window.ARCHIVE;
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => Array.from(root.querySelectorAll(s));
  const button = (text, action) => {const b=document.createElement('button');b.type='button';b.textContent=text;if(action)b.addEventListener('click',action);return b;};
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('motion-paused');
  const setArt = (img,key) => {
    const a=assets[key];img.src=a.src;img.removeAttribute('srcset');img.alt=a.caption;img.width=a.width;img.height=a.height;
  };
  const play = (video, status) => video.play().catch(error => {
    if(status && error.name!=='AbortError') status.textContent='Press the video’s play control to start playback.';
  });
  // Only one film plays at a time; no overlapping audio or unseen playback.
  document.addEventListener('play',event => {
    if(event.target.tagName==='VIDEO') $$('video').filter(v=>v!==event.target).forEach(v=>v.pause());
  },true);

  const hero=$('#hero-video'), heroButton=$('#hero-toggle');
  let heroVisible=false, heroManualPause=false;
  const loadHero=() => {if(!hero.getAttribute('src'))hero.src='media/hero.mp4';};
  const heroState=() => {
    heroButton.textContent=hero.paused?'▷':'Ⅱ';
    heroButton.setAttribute('aria-label',hero.paused?'Play gameplay preview':'Pause gameplay preview');
  };
  hero.addEventListener('play',heroState);hero.addEventListener('pause',heroState);
  heroButton.addEventListener('click',() => {
    if(hero.paused){heroManualPause=false;loadHero();play(hero);}else{heroManualPause=true;hero.pause();}
  });
  new IntersectionObserver(entries=>{
    heroVisible=entries[0].isIntersecting;
    if(!heroVisible){hero.pause();return;}
    if(!heroManualPause&&!reduced()&&!navigator.connection?.saveData&&!$('dialog[open]')){loadHero();play(hero);}
  },{threshold:.25}).observe(hero);

  // Screening room: one player, nine independently selected reels.
  const cinema=$('#cinema-video'), shelf=$('#film-shelf'), mediaStatus=$('#media-status');
  let activeFilm=videos[0], videoFilter='all';
  cinema.volume=.55;
  const loadFilm=() => {
    if(cinema.getAttribute('src')!==activeFilm.src){cinema.src=activeFilm.src;cinema.load();}
  };
  const filmState=() => {
    $('#cinema-play').hidden=!cinema.paused || cinema.currentTime>0;
  };
  cinema.addEventListener('play',filmState);cinema.addEventListener('pause',filmState);
  cinema.addEventListener('loadedmetadata',()=>{cinema.playbackRate=Number($('#film-speed').value);});
  cinema.addEventListener('error',()=>{mediaStatus.textContent='The film could not load. Select it again to retry.';});
  const selectFilm=(id,autoplay=false) => {
    activeFilm=videos.find(v=>v.id===id);
    cinema.pause();cinema.removeAttribute('src');cinema.load();cinema.poster=activeFilm.poster;
    $('#film-kind').textContent=activeFilm.kind;
    $('#film-title').textContent=activeFilm.title;
    $('#film-description').textContent=activeFilm.description;
    $('#cinema-play').hidden=false;mediaStatus.textContent='';
    $$('[data-film]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.film===id));
    if(autoplay){loadFilm();play(cinema,mediaStatus);}
  };
  const renderFilms=() => {
    const visible=videos.filter(v=>videoFilter==='all'||v.group===videoFilter);
    shelf.replaceChildren(...visible.map(v=>{
      const b=button('',()=>selectFilm(v.id,true));b.dataset.film=v.id;b.className='film-pick';
      b.setAttribute('aria-pressed',v.id===activeFilm.id);
      b.setAttribute('aria-label',`Play ${v.title}, ${Math.round(v.duration)} seconds`);
      const thumb=document.createElement('img');thumb.src=v.poster;thumb.alt='';thumb.width=240;thumb.height=135;thumb.loading='lazy';
      const copy=document.createElement('span'), name=document.createElement('strong'), meta=document.createElement('small');
      name.textContent=v.title;meta.textContent=`${v.group.toUpperCase()} / ${Math.round(v.duration)}s`;
      copy.append(name,meta);b.append(thumb,copy);return b;
    }));
    if(!visible.includes(activeFilm))selectFilm(visible[0].id);
  };
  $$('[data-video-filter]').forEach(b=>b.addEventListener('click',()=>{
    videoFilter=b.dataset.videoFilter;
    $$('[data-video-filter]').forEach(x=>x.setAttribute('aria-pressed',x===b));renderFilms();
  }));
  $('#cinema-play').addEventListener('click',()=>{loadFilm();play(cinema,mediaStatus);});
  $('#film-replay').addEventListener('click',()=>{loadFilm();cinema.currentTime=0;play(cinema,mediaStatus);});
  $('#film-speed').addEventListener('change',()=>{cinema.playbackRate=Number($('#film-speed').value);});
  $('#film-loop').addEventListener('click',event=>{
    cinema.loop=!cinema.loop;event.currentTarget.setAttribute('aria-pressed',cinema.loop);
    event.currentTarget.textContent=`Loop < ${cinema.loop?'On':'Off'} >`;
  });
  new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)cinema.pause();},{threshold:.08}).observe(cinema);
  renderFilms();

  // Any shared screen can be compared between any two preserved stages.
  const compare=$('.compare'), from=$('#compare-from'), to=$('#compare-to'), compareScreen=$('#compare-screen');
  const updateComparison=() => {
    const a=editions.find(e=>e.id===from.value),b=editions.find(e=>e.id===to.value);
    Array.from(compareScreen.options).forEach(o=>o.disabled=!(a.screens[o.value]&&b.screens[o.value]));
    if(compareScreen.selectedOptions[0].disabled)compareScreen.value='menu';
    const screen=compareScreen.value;
    setArt($('.compare-before img'),a.screens[screen]);setArt($('.compare-base img'),b.screens[screen]);
    $('.before-label').textContent=a.name.toUpperCase()+' / '+screen.toUpperCase();
    $('.after-label').textContent=b.name.toUpperCase()+' / '+screen.toUpperCase();
    $('#comparison').setAttribute('aria-label',`Compare ${a.name} and ${b.name} ${screen} screens`);
    $('#comparison').setAttribute('aria-valuetext',`${$('#comparison').value}% ${a.name}, ${100-$('#comparison').value}% ${b.name}`);
  };
  [from,to,compareScreen].forEach(el=>el.addEventListener('change',updateComparison));
  $('#comparison').addEventListener('input',()=>{
    const a=editions.find(e=>e.id===from.value),b=editions.find(e=>e.id===to.value);
    $('#comparison').setAttribute('aria-valuetext',`${$('#comparison').value}% ${a.name}, ${100-$('#comparison').value}% ${b.name}`);
  });
  $('#compare-swap').addEventListener('click',()=>{[from.value,to.value]=[to.value,from.value];updateComparison();});
  $('#compare-layout').addEventListener('click',event=>{
    const side=compare.classList.toggle('side-by-side');
    event.currentTarget.setAttribute('aria-pressed',side);
    event.currentTarget.textContent=side?'Use slider':'Side by side';$('#comparison').hidden=side;
  });
  updateComparison();

  // Artwork scrubber keeps the card constant while the art direction changes.
  let artCard='glitch';
  const artStyles=[['original','Original / pixel illustration','The original pixel illustration.'],['retro','Retro / framed symbols','A flatter silhouette, a decorative frame and pixel lettering.'],['ink','Ink / expressive linework','Hatched shadows, uneven contours and a hand-ink treatment.'],['code','Code → Noir / angular gold','Faceted gold shapes and quiet frames. This art carries into Noir.']];
  const updateStyle=()=>{
    const index=Number($('#style-range').value),[era,name,note]=artStyles[index],key=`art-${era}-${artCard}`;
    setArt($('#style-art'),key);$('#style-art-button').dataset.image=key;
    $('#style-name').textContent=name;$('#style-note').textContent=note;$('.style-lab').dataset.style=era;
    $('#style-range').setAttribute('aria-valuetext',name);
    $$('[data-style-stop]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.styleStop)===index));
  };
  $('#style-range').addEventListener('input',updateStyle);
  $$('[data-style-stop]').forEach(b=>b.addEventListener('click',()=>{$('#style-range').value=b.dataset.styleStop;updateStyle();}));
  $$('[data-style-card]').forEach(b=>b.addEventListener('click',()=>{
    artCard=b.dataset.styleCard;$$('[data-style-card]').forEach(x=>x.setAttribute('aria-pressed',x===b));updateStyle();
  }));
  updateStyle();

  // Catalog information is exported directly from the actual game resources.
  const featured=['sniper','glitch','armageddon','fasting','eyeforaneye','sleightofhand','arcana-chariot','longlivetheking'];
  const ordered=[...featured.map(id=>cards.find(c=>c.id===id)),...cards.filter(c=>!featured.includes(c.id)).sort((a,b)=>a.title.localeCompare(b.title))];
  let filter='all',shown=12,selectedCard=null,level=0,cardReturnFocus;
  const cardDialog=$('#card-dialog');
  const updateCard=()=>{
    const c=selectedCard,arcana=c.category==='arcana',effect=c.effects[arcana?0:level];
    $('#detail-title').textContent=c.title;$('#detail-category').textContent=c.category.toUpperCase()+(c.rarity?' / '+c.rarity.toUpperCase():'');
    $('#detail-cost').textContent=arcana?'Passive Arcana · chance-based trigger':`${c.costs[level]} Ether · level ${level}`;
    $('#detail-effect').textContent=effect;
    $('#detail-spawn').textContent=c.spawn?'Right-click to spawn: '+c.spawn:'';
    $('#detail-spawn').hidden=!c.spawn;
    $('#detail-trigger').textContent=arcana?'TRIGGER / '+c.trigger:'';$('#detail-trigger').hidden=!arcana;
    $('#card-levels').hidden=arcana;
    $$('[data-card-level]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.cardLevel)===level));
    $('#flip-title').textContent=c.title;$('#flip-category').textContent=c.category.toUpperCase();$('#flip-effect').textContent=effect;
    $('#detail-video').hidden=!['sniper','glitch','armageddon'].includes(c.id);
  };
  const openCard=(card,trigger)=>{
    selectedCard=card;level=0;cardReturnFocus=trigger;
    $('#detail-art').src=card.src;$('#detail-art').alt=card.title+' production artwork';
    $('#flip-card').classList.remove('flipped');$('#flip-card').setAttribute('aria-pressed','false');
    updateCard();cardDialog.showModal();$$('video').forEach(v=>v.pause());
  };
  const renderCards=()=>{
    const query=$('#card-search').value.trim().toLocaleLowerCase();
    const matches=ordered.filter(c=>(filter==='all'||c.category===filter)&&`${c.title} ${c.effects.join(' ')} ${c.spawn}`.toLocaleLowerCase().includes(query));
    $('#card-grid').replaceChildren(...matches.slice(0,shown).map(c=>{
      const b=button('',()=>openCard(c,b));b.className='collection-card';b.dataset.card=c.id;b.setAttribute('aria-label',`Inspect ${c.title}, ${c.category} card`);
      const art=document.createElement('img');art.src=c.src;art.alt=c.title;art.width=400;art.height=520;art.loading='lazy';
      const name=document.createElement('strong'),type=document.createElement('small');name.textContent=c.title;type.textContent=c.category.toUpperCase();
      b.append(art,name,type);return b;
    }));
    $('#card-results').textContent=`${matches.length} ${matches.length===1?'card':'cards'} · showing ${Math.min(shown,matches.length)}`;
    $('#load-more-cards').hidden=matches.length<=shown;$('#no-card-results').hidden=matches.length!==0;
  };
  $('#card-search').addEventListener('input',()=>{shown=12;renderCards();});
  $$('[data-card-filter]').forEach(b=>b.addEventListener('click',()=>{
    filter=b.dataset.cardFilter;shown=12;$$('[data-card-filter]').forEach(x=>x.setAttribute('aria-pressed',x===b));renderCards();
  }));
  $('#load-more-cards').addEventListener('click',()=>{shown+=12;renderCards();});
  $('#flip-card').addEventListener('click',event=>{
    const flipped=event.currentTarget.classList.toggle('flipped');event.currentTarget.setAttribute('aria-pressed',flipped);
    event.currentTarget.setAttribute('aria-label',flipped?'Flip card back to artwork':'Flip card to read its effect');
  });
  $$('[data-card-level]').forEach(b=>b.addEventListener('click',()=>{level=Number(b.dataset.cardLevel);updateCard();}));
  cardDialog.addEventListener('close',()=>cardReturnFocus?.focus({preventScroll:true}));
  $('#detail-video').addEventListener('click',()=>{
    const id=selectedCard.id;cardDialog.close();videoFilter='all';
    $$('[data-video-filter]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.videoFilter==='all'));
    renderFilms();selectFilm(id,true);
  });
  renderCards();

  let fastingTier=3;
  const updateFasting=()=>{
    const power=Number($('#army-power').value),multiple=[1,1.2,1.5,2][fastingTier],income=Math.floor((20-power)*multiple);
    $('#army-power-value').textContent=`${power} / 20`;
    $('#fasting-income').textContent=income;$('#fasting-formula').textContent=`(20 − ${power}) × ${multiple} = ${income}`;
    $('#capacity-tiles').replaceChildren(...Array.from({length:20},(_,i)=>{const s=document.createElement('span');s.className=i<power?'used':'unused';return s;}));
    $$('[data-fasting-tier]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.fastingTier)===fastingTier));
  };
  $('#army-power').addEventListener('input',updateFasting);
  $$('[data-fasting-tier]').forEach(b=>b.addEventListener('click',()=>{fastingTier=Number(b.dataset.fastingTier);updateFasting();}));
  updateFasting();

  const tour=$('#tour-dialog'),tourVideo=$('#tour-video');
  const steps=[...editions.map(e=>({label:e.name,title:e.title,text:e.text,image:e.screens.menu})),
    {label:'The opening',title:'The title comes alive.',text:'Random tiles. A rising title. The menu takes its place.',video:'opening'},
    {label:'The game in motion',title:'A new rule is only a card away.',text:'The 30-second gameplay trailer.',video:'trailer'},
    {label:'The current release',title:'Your turn to make a move.',text:'Windows and Ubuntu. Full game and a separate 15-minute Demo.',image:'current-demo'}];
  let tourIndex=0,autoTour=false,tourTimer=null,tourReturnFocus;
  const stopTimer=()=>{clearTimeout(tourTimer);tourTimer=null;};
  const scheduleTour=()=>{
    stopTimer();if(!autoTour||!tour.open)return;
    if(steps[tourIndex].video){play(tourVideo);return;}
    tourTimer=setTimeout(()=>{if(tourIndex<steps.length-1)showTourStep(tourIndex+1);else setAuto(false);},6500);
  };
  const setAuto=value=>{
    autoTour=value;$('#tour-auto').setAttribute('aria-pressed',value);$('#tour-auto').textContent=`Autoplay tour < ${value?'On':'Off'} >`;
    if(value)scheduleTour();else stopTimer();
  };
  const showTourStep=index=>{
    stopTimer();tourIndex=Math.max(0,Math.min(index,steps.length-1));const s=steps[tourIndex];
    tourVideo.pause();tourVideo.removeAttribute('src');tourVideo.load();
    $('#tour-image').hidden=!!s.video;tourVideo.hidden=!s.video;
    if(s.video){const film=videos.find(v=>v.id===s.video);tourVideo.poster=film.poster;tourVideo.src=film.src;}
    else setArt($('#tour-image'),s.image);
    $('#tour-count').textContent=`${String(tourIndex+1).padStart(2,'0')} / ${String(steps.length).padStart(2,'0')}`;
    $('#tour-era').textContent=s.label;$('#tour-title').textContent=s.title;$('#tour-description').textContent=s.text;
    $('#tour-prev').disabled=tourIndex===0;$('#tour-next').textContent=tourIndex===steps.length-1?'Finish tour ✓':'Next →';
    $$('[data-tour-step]').forEach(b=>b.setAttribute('aria-current',Number(b.dataset.tourStep)===tourIndex?'step':'false'));
    scheduleTour();
  };
  $('#tour-dots').replaceChildren(...steps.map((s,i)=>{
    const b=button('',()=>{setAuto(false);showTourStep(i);});b.dataset.tourStep=i;b.setAttribute('aria-label',`Tour chapter ${i+1}: ${s.label}`);return b;
  }));
  $$('[data-start-tour]').forEach(b=>b.addEventListener('click',()=>{
    tourReturnFocus=b;$$('video').forEach(v=>v.pause());tour.showModal();setAuto(false);showTourStep(0);
  }));
  $('#tour-prev').addEventListener('click',()=>{setAuto(false);showTourStep(tourIndex-1);});
  $('#tour-next').addEventListener('click',()=>{setAuto(false);if(tourIndex===steps.length-1)tour.close();else showTourStep(tourIndex+1);});
  $('#tour-auto').addEventListener('click',()=>setAuto(!autoTour));
  tourVideo.addEventListener('ended',()=>{if(autoTour)showTourStep(tourIndex+1);});
  tour.addEventListener('keydown',event=>{
    if(event.target.tagName==='VIDEO')return;
    if(['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();setAuto(false);showTourStep(tourIndex+(event.key==='ArrowRight'?1:-1));}
  });
  tour.addEventListener('close',()=>{setAuto(false);tourVideo.pause();tourReturnFocus?.focus({preventScroll:true});});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){$$('video').forEach(v=>v.pause());setAuto(false);}
  });
  $('#motion-toggle').addEventListener('click',()=>{
    if(reduced()){$$('video').forEach(v=>v.pause());setAuto(false);}
    else if(heroVisible&&!heroManualPause){loadHero();play(hero);}
  });
})();
