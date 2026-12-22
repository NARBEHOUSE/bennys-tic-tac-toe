// Fixed landscape. Repeated shapes are drawn once, without an animation loop.
(() => {
  let seed = 89;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const repeat = (n, fn) => Array.from({length:n}, (_,i)=>fn(i)).join('');
  const trees = (x,y,count,gap,scale,fill) =>
    '<g fill="'+fill+'">'+repeat(count,i=>'<use href="#pine" transform="translate('+
      (x+i*gap)+' '+(y+Math.sin(i/5)*13)+') scale('+scale*(.42+rand()*.73)+')"/>')+'</g>';
  const ripples = repeat(115, () => {
    const x = Math.floor(rand()*1600), y = Math.floor(583+rand()*200);
    return '<path d="M'+x+' '+y+'h'+Math.floor(15+rand()*108)+'" opacity="'+(.23+rand()*.36)+'"/>';
  });
  const flowers = repeat(55, () => {
    const x = rand()*1600, y = 766 + rand()*151 + Math.sin(x/245)*38;
    return '<use href="#bloom" fill="'+(rand()<.6?'#ffefaa':'#ff8762')+'" transform="translate('+x+' '+y+') rotate('+(rand()-.5)*60+') scale('+(.35+rand()*.9)+')"/>';
  });
  document.getElementById('landscape').innerHTML = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="blue" x2="0" y2="1"><stop stop-color="#56bff1"/><stop offset=".76" stop-color="#ffe7ab"/></linearGradient>
        <linearGradient id="water" x2="0" y2="1"><stop stop-color="#8ce8df"/><stop offset="1" stop-color="#137eaa"/></linearGradient>
        <linearGradient id="slope" x2="0" y2="1"><stop stop-color="#6ab9b4"/><stop offset="1" stop-color="#418799"/></linearGradient>
        <linearGradient id="shore" x2="0" y2="1"><stop stop-color="#8fb955"/><stop offset="1" stop-color="#205f50"/></linearGradient>
        <g id="pine">
          <path d="M0-146L-23-94 -13-96 -34-54 -20-58 -45-12 -6-18 -5 0H5L6-18 45-12 20-58 34-54 13-96 23-94Z"/>
          <path fill="#0c3044" opacity=".22" d="M0-146L23-94 13-96 34-54 20-58 45-12 6-18 5 0H0Z"/>
        </g>
        <path id="wisp" fill="#fffce8" d="M0 0Q12-25 54-23Q72-80 132-67Q167-66 189-29Q249-37 268 0Z"/>
        <g id="bloom"><path stroke="#235848" stroke-width="4" d="M0 27V0"/><path d="M0-4C-14-18-20-2-8 2Q-17 17 0 10Q16 17 9 1Q22-12 0-4"/><circle r="4" fill="#ffb638"/></g>
      </defs>
      <path fill="url(#blue)" d="M0 0H1600V900H0Z"/>
      <circle cx="402" cy="235" r="141" fill="#fff6b8" opacity=".3"/><circle cx="402" cy="235" r="110" fill="#fff5bf"/>
      <g opacity=".91"><use href="#wisp" transform="translate(-50 185) scale(1.3)"/><use href="#wisp" transform="translate(474 213) scale(.66)"/><use href="#wisp" x="740" y="133"/><use href="#wisp" transform="translate(1180 204) scale(1.7)"/></g>
      <g fill="none" stroke="#2d6077" stroke-linecap="round" stroke-width="5"><path d="M126 248q21-5 31 11q12-24 32-23M203 210q13 0 20 9q8-15 26-14M88 216q13-3 19 5q5-11 17-11"/></g>
      <path fill="#92cbcc" d="M0 437L149 322 297 463 542 247 790 459 950 294 1055 367 1470 223 1600 413V562H0Z"/>
      <path fill="url(#slope)" d="M0 308L167 411 294 304 568 513 756 266 886 395 935 360 1043 463 1310 297 1400 386 1600 279V562H0Z"/>
      <path fill="#427d92" d="M756 266L714 421 783 395 716 519 1000 506 886 395ZM294 304L255 475 448 426Z"/>
      <path fill="#fff8df" d="M668 382L756 266 866 375 793 338 800 374 751 333 737 366 724 348ZM470 311L542 247 624 318 562 290 542 304 529 284ZM241 347L294 304 364 358 304 338 284 329 273 342Z"/>
      <path fill="#397d78" d="M0 443Q218 391 471 519Q585 556 805 500T1170 478T1600 418V573H0Z"/>
      ${trees(0,554,106,16,.64,'#357a72')}
      <path fill="url(#water)" d="M0 555H1600V830H0Z"/>
      <path fill="#205965" d="M0 511Q280 495 533 596L0 621ZM1600 485Q1380 489 1052 601L1600 624Z"/>
      ${trees(-5,571,15,26,1.5,'#205965')}${trees(1270,572,16,26,1.85,'#205965')}
      <g stroke="#e6ffeb" stroke-width="4" stroke-linecap="round">${ripples}</g>
      <path fill="url(#shore)" d="M0 645Q380 829 901 730T1600 636V900H0Z"/>
      ${trees(-43,735,5,55,2.65,'#174c50')}${trees(1460,722,5,51,2.75,'#154d52')}
      <path fill="#295e48" d="M0 740Q244 852 711 869T1600 720V900H0Z"/>
      ${flowers}
    </svg>`;
})();
