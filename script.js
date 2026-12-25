'use strict';
const $ = id => document.getElementById(id);
const voice = NarbeVoiceManager, scan = NarbeScanManager;
const graphics = NarbeGraphics.openGame('bennystictactoe');
const themes = ['Default','Ocean','Midnight','Forest','Sunset','Lavender','Mint','Dark Blue'];
const basicColors = ['Red','Orange','Yellow','Lime','Green','Teal','Cyan','Blue','Purple','Magenta','Pink','White','Gray','Black'];
const focusColors = ['Gold','Yellow','White','Cyan','Lime','Magenta','Red','Orange','Pink','Gold','DeepSkyBlue','SpringGreen','Violet'];
const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
const state = { mode:'menu', gameMode:'two', turn:'X', board:Array(9).fill(''), revision:0 };
let cpuTimer, effects, choice;
const winLines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const winningLine = b => winLines.find(([a,c,d]) => b[a] && b[a] === b[c] && b[a] === b[d]);
function checkWinResult(board) {
    const line = winningLine(board);
    return line ? board[line[0]] : null;
}

// Only this game writes these records. Hub speech and scanning belong to the managers.
// Read scores separately so a corrupt preference cannot discard a player's wins.
function read(key) {
    try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
}
function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Session only */ }
}
const settings = {
    experience:'immersive', reduced:systemMotion.matches, contrast:false, numbers:true,
    themeIndex:0, locationTTS:false, sound:true, p1Color:'Red', p2Color:'Blue',
    highlightColorIndex:0, highlightStyle:'outline'
};
const saved = read('tictactoe_settings');
for (const [key,value] of Object.entries(settings)) {
    if (typeof saved[key] === typeof value && (typeof value === 'boolean' ||
       ({experience:['classic','immersive'],themeIndex:themes.map((_,i)=>i),
         highlightColorIndex:focusColors.map((_,i)=>i),highlightStyle:['outline','full'],
         p1Color:basicColors,p2Color:basicColors})[key]?.includes(saved[key]))) settings[key] = saved[key];
}
const gameStats = {single:{wins:0,losses:0,ties:0}, two:{p1Wins:0,p2Wins:0,ties:0}};
const historyStats = read('tictactoe_stats');
for (const [mode,stats] of Object.entries(gameStats)) for (const k in stats) {
    const n = historyStats[mode]?.[k];
    if (Number.isSafeInteger(n) && n >= 0) stats[k] = n;
}
const palette = {Red:'#ef4d39',Blue:'#1677d4',Yellow:'#ffc828',Green:'#13955c',Orange:'#ff9024'};
const paint = player => {
    const name = player === 'X' ? settings.p1Color : settings.p2Color;
    return settings.contrast ? (player === 'X' ? '#ffdf28' : '#6cefff') : palette[name] || name;
};
function applyTheme() {
    const body = document.body;
    body.dataset.theme = themes[settings.themeIndex];
    body.classList.toggle('contrast', settings.contrast);
    body.classList.toggle('still', settings.reduced);
    body.classList.toggle('full', settings.highlightStyle === 'full');
    body.classList.toggle('immersive', settings.experience === 'immersive');
    for (const p of ['X','O']) body.style.setProperty('--'+p,paint(p));
    const focus = focusColors[settings.highlightColorIndex];
    body.style.setProperty('--focus',focus);
    body.style.setProperty('--on-focus',['Red','Magenta','Violet'].includes(focus)?'#080414':'#080d18');
}
const icons = {
    single:'M4 4h24v17H4z M16 21v6m-6 0h12 M11 11v2m10-2v2',
    two:'M4 27v-5a7 7 0 0 1 14 0v5 M6 9a5 5 0 1 0 10 0a5 5 0 1 0-10 0 M20 5a5 5 0 0 1 0 10m2 2q6 1 6 8v2',
    settings:'M4 7h7m6 0h11M4 16h16m6 0h2M4 25h3m6 0h15 M11 7a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M20 16a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M7 25a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
    exit:'M16 5H5v22h11M12 16h16m-7-7 7 7-7 7',
    guide:'M3 6Q9 3 16 8Q23 3 29 6V26Q23 23 16 27Q9 23 3 26ZM16 8v19',
    again:'M5 11a12 12 0 1 1 0 11M4 3v9h9', back:'M14 6 4 16l10 10M4 16h24',
    resume:'M8 4 27 16 8 28Z', menu:'M4 15 16 4l12 11M7 14v13h18V14', help:'M4 16a12 12 0 1 1 24 0 12 12 0 1 1-24 0M16 9v9m0 4v1'
};
function icon(name) {
    return '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+icons[name]+'"/></svg>';
}
function mark(p) {
    return '<span class="piece '+p+'" aria-hidden="true"></span>';
}
function action(id,title,fn) { return {id,title,action:fn}; }
function showOptions(host, name, items, restoreId) {
    const list = document.createElement('div');
    list.className = 'options';
    for (const entry of items) {
        const button = document.createElement('button');
        entry.element = button;
        button.id = 'option-'+entry.id;
        button.className = 'menu-button';
        entry.label = entry.title;
        if (entry.value) {
            button.innerHTML = '<span></span><strong></strong>';
            button.children[0].textContent = entry.title;
            button.children[1].textContent = entry.value();
            entry.label += ', '+entry.value();
        } else {
            button.innerHTML = icon(entry.id)+'<span></span>';
            button.lastElementChild.textContent = entry.title;
        }
        list.append(button);
    }
    host.append(list);
    choice.open(name,items,restoreId);
}
function exitGame() {
    clearTimeout(cpuTimer);
    if (window.parent !== window) window.parent.postMessage({action:'focusBackButton'},'*');
    else location.href = '/bennyshub/index.html';
}
function screen(mode) {
    clearTimeout(cpuTimer);
    state.mode = mode;
    document.body.dataset.screen = mode;
    const overlay = ['pause','pause-settings','gameover'].includes(mode);
    $('game-container-inner').hidden = !(overlay || mode === 'game');
    $('game-container-inner').inert = overlay;
    $('menu-container').hidden = mode === 'game' || overlay;
    $('pause-overlay').hidden = !overlay;
    const host = overlay ? $('pause-overlay') : $('menu-container');
    for (const id of ['menu-container','pause-overlay']) $(id).replaceChildren();
    host.className = mode;
    return host;
}
function showMainMenu(restore) {
    const host = screen('menu');
    host.innerHTML = '<div class="souvenir" aria-hidden="true">'+
        ['X','O','','','X','O','O','','X'].map(p=>'<i>'+ (p?mark(p):'')+'</i>').join('')+
        '</div><div class="home"><h1><small>Benny’s</small>Tic Tac Toe</h1></div>';
    showOptions(host.lastElementChild,'main',[
        action('single','Single Player',()=>startGame('single')),
        action('two','Two Players',()=>startGame('two')),
        action('settings','Settings',()=>showSettings(false)),
        action('guide','How to Play',showGuide),
        action('exit','Exit Game',exitGame)
    ],restore);
    choice.announce("Benny’s Tic Tac Toe");
}
function showGuide() {
    const host = screen('guide');
    const { auto, scan: move, select } = window.NarbeSwitchInput.hints();
    const instructions = [
        'Take turns placing X and O. Get three in a row across, down or diagonally.',
        auto ? 'Wait for an empty square to light up.' : 'Press ' + move + ' to move between empty squares.',
        'Press ' + select + ' to choose. Pause comes after the last empty square.'
    ];
    host.innerHTML = '<h2>How to Play</h2>'+instructions.map(t=>'<p>'+t+'</p>').join('');
    showOptions(host,'guide',[action('back','Back',()=>showMainMenu('guide'))]);
    choice.announce(instructions.join(' '));
}
function showPauseMenu(restore) {
    const host = screen('pause');
    host.innerHTML = '<h2>Paused</h2>';
    showOptions(host,'pause',[
        action('resume','Continue Game',resumeGame),
        action('settings','Settings',()=>showSettings(true)),
        action('menu','Main Menu',()=>showMainMenu()),
        action('help','I Need Help',()=>NarbeCommunicationSpeech.help(()=>voice.speak('I need help',{force:true}))),
        action('exit','Exit Game',exitGame)
    ],restore);
    choice.announce('Paused');
}
function showSettings(paused, refresh=false) {
    const mode = paused ? 'pause-settings' : 'settings';
    const host = screen(mode);
    host.innerHTML = '<h2>Settings</h2>';
    const toggle = key => () => { settings[key] = !settings[key]; };
    const cycle = (key,values,other) => dir => {
        let n = values.indexOf(settings[key]);
        do { n = (n+dir+values.length)%values.length; } while (other && values[n] === settings[other]);
        settings[key] = values[n];
    };
    function setting(id,title,value,change) {
        function update(dir) {
            change(dir);
            save('tictactoe_settings',settings);
            applyTheme();
            showSettings(paused,true);
            choice.announce(title+', '+value());
        }
        return {id,title,value,action:()=>update(1),previous:()=>update(-1)};
    }
    const yes = value => value ? 'On' : 'Off';
    const rows = [
        setting('speech','Text to Speech',()=>yes(voice.getSettings().ttsEnabled),()=>voice.toggleTTS()),
        setting('voice','Voice',()=>voice.getVoiceDisplayName(voice.getCurrentVoice()),()=>voice.cycleVoice()),
        setting('experience','Experience',()=>settings.experience === 'classic'?'Classic 2D':'Immersive 3D',cycle('experience',['classic','immersive'])),
        setting('reduced','Reduce Motion',()=>yes(settings.reduced),toggle('reduced')),
        setting('contrast','High Contrast',()=>settings.contrast?'On · Flat board':'Off',toggle('contrast')),
        setting('numbers','Cell Numbers',()=>yes(settings.numbers),toggle('numbers')),
        setting('location','Speak Locations',()=>yes(settings.locationTTS),toggle('locationTTS')),
        setting('theme','Theme',()=>themes[settings.themeIndex],cycle('themeIndex',themes.map((_,i)=>i))),
        setting('style','Highlight Style',()=>settings.highlightStyle==='full'?'Full Cell':'Outline',cycle('highlightStyle',['outline','full'])),
        setting('color','Highlight Color',()=>focusColors[settings.highlightColorIndex],cycle('highlightColorIndex',focusColors.map((_,i)=>i))),
        setting('x','X Color',()=>settings.p1Color,cycle('p1Color',basicColors,'p2Color')),
        setting('o','O Color',()=>settings.p2Color,cycle('p2Color',basicColors,'p1Color')),
        setting('auto','Auto Scan',()=>scan.getSettings().autoScan?'On · One switch':'Off · Two switches',()=>scan.toggleAutoScan()),
        setting('speed','Scan Speed',()=>scan.getScanInterval()/1000+' s',()=>scan.cycleScanSpeed()),
        setting('effects','Sound Effects',()=>yes(settings.sound),toggle('sound')),
        setting('quality','Graphics',()=>graphics.label().replace('Graphics quality: ','').replace('Use Hub setting','Hub'),()=>graphics.cycle()),
        action('back','Back',()=>paused ? showPauseMenu('settings') : showMainMenu('settings'))
    ];
    showOptions(host,mode,rows);
    if (!refresh) choice.announce('Settings');
}
function getBestMove(board, computerPlayer) {
    const opponent = computerPlayer === 'X' ? 'O' : 'X';

    // 1. Check for immediate win
    for (let i = 0; i < 9; i++) {
        if (board[i] === "") {
            board[i] = computerPlayer;
            if (checkWinResult(board) === computerPlayer) {
                board[i] = ""; // Reset
                return i;
            }
            board[i] = ""; // Reset
        }
    }

    // 2. Block immediate threat
    for (let i = 0; i < 9; i++) {
        if (board[i] === "") {
            board[i] = opponent;
            if (checkWinResult(board) === opponent) {
                board[i] = ""; // Reset
                return i;
            }
            board[i] = ""; // Reset
        }
    }

    // 3. Take center if available
    if (board[4] === "") return 4;

    // 4. Take corners if available
    const corners = [0, 2, 6, 8];
    const availableCorners = corners.filter(i => board[i] === "");
    if (availableCorners.length > 0) {
        return availableCorners[Math.floor(Math.random() * availableCorners.length)];
    }

    // 5. Random Available
    const emptyIndices = board.map((v, i) => v === "" ? i : null).filter(v => v !== null);
    if (emptyIndices.length > 0) {
        return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
    }

    return null;
}


function sound(player,won) {
    if (!settings.sound) return;
    try {
        effects ||= new AudioContext();
        if (effects.state==='suspended') effects.resume().catch(()=>{});
        const pitches = won ? [392,494,587] : [player==='X'?330:247];
        pitches.forEach((hz,i)=>{
            const t = effects.currentTime + i*.105;
            const tone = effects.createOscillator(), gain = effects.createGain();
            tone.type='sine';
            tone.frequency.setValueAtTime(hz*1.4,t);
            tone.frequency.exponentialRampToValueAtTime(hz,t+.034);
            gain.gain.setValueAtTime(.001,t);
            gain.gain.exponentialRampToValueAtTime(.06,t+.008);
            gain.gain.exponentialRampToValueAtTime(.0001,t+.22);
            tone.connect(gain).connect(effects.destination);
            tone.start(t); tone.stop(t+.23);
        });
    } catch { /* Visual feedback remains available. */ }
}
const vsCpu = () => state.gameMode==='single';
const thinking = () => vsCpu() && state.turn==='O';
function startGame(mode) {
    state.gameMode = mode;
    state.board.fill('');
    state.revision++;
    state.turn = vsCpu() && Math.random()>=.5 ? 'O' : 'X';
    playTurn(state.turn+' starts. ',true);
}
function resumeGame() { playTurn('Resumed. '); }
function renderBoard(placed=-1) {
    const won = winningLine(state.board);
    const single = vsCpu(), stats = gameStats[state.gameMode];
    for (const p of ['X','O']) {
        const el = $('side-'+p), first = p==='X';
        const name = single ? (first ? 'You' : 'Computer') : (first ? 'Player 1':'Player 2');
        const count = single ? (first ? stats.wins : stats.losses) : (first ? stats.p1Wins : stats.p2Wins);
        el.classList.toggle('active',state.turn===p);
        el.innerHTML = mark(p)+'<b>'+name+'</b><span>'+count+(count===1?' win':' wins')+'</span>';
    }
    state.board.forEach((p,i)=>{
        const el = $('cell-'+i);
        el.className = 'cell'+(won?.includes(i)?' won':'')+(placed===i?' placed':'');
        el.innerHTML = p ? mark(p) : settings.numbers ? '<span class="number">'+(i+1)+'</span>' : '';
        el.setAttribute('aria-label','Cell '+(i+1)+', '+(p||'empty'));
        el.disabled = !!p || thinking() || !!won;
    });
    woodTable.draw(state.board,placed,settings,graphics,paint);
}
function playTurn(prefix='',first=false,placed=-1) {
    screen('game');
    const text = thinking() ? 'Computer’s turn' : vsCpu() ? 'Your turn' : state.turn+'’s turn';
    $('status-display').textContent = text;
    renderBoard(placed);
    const cells = state.board.flatMap((value,i) => value || thinking() ? [] : [{
        id:'cell:'+i, label:settings.locationTTS?'Cell '+(i+1)+' empty':'Empty',
        element:$('cell-'+i), action:()=>playerMove(i)
    }]);
    cells.push({id:'pause',label:'Pause',element:$('pause-button'),action:()=>showPauseMenu()});
    choice.open('turn:'+state.revision,cells);
    choice.announce(prefix+text);
    if (thinking()) cpuTimer = setTimeout(() => {
        if (state.mode==='game' && thinking()) makeMove(getBestMove(state.board,'O'));
    },first ? 2000 : 1000);
}
function playerMove(i) {
    if (state.mode==='game' && !thinking() && state.board[i]==='') makeMove(i);
}
function makeMove(i) {
    const p = state.turn;
    state.board[i] = p;
    state.revision++;
    const win = checkWinResult(state.board);
    sound(p,win);
    const prefix = settings.locationTTS ? p+' in cell '+(i+1)+'. ' : '';
    if (win || state.board.every(Boolean)) {
        const stats = gameStats[state.gameMode];
        if (!win) stats.ties++;
        else if (vsCpu()) stats[win==='X'?'wins':'losses']++;
        else stats[win==='X'?'p1Wins':'p2Wins']++;
        save('tictactoe_stats', gameStats);
        renderBoard(i);
        const host = screen('gameover');
        const result = win ? (vsCpu() ? win==='X'?'You win!':'Computer wins!' : win+' wins!') : 'It’s a tie!';
        $('status-display').textContent = result;
        host.innerHTML = '<h2>'+result+'</h2><p>'+stats.ties+(stats.ties===1?' tie':' ties')+' · Play again?</p>';
        showOptions(host,'result',[
            action('again','Play Again',()=>startGame(state.gameMode)),
            action('menu','Main Menu',()=>showMainMenu())
        ]);
        choice.announce(prefix+result+' Play again?');
        return;
    }
    state.turn = p==='X' ? 'O':'X';
    playTurn(prefix,false,i);
}
function redrawSettings() {
    if (state.mode==='settings'||state.mode==='pause-settings') showSettings(state.mode==='pause-settings',true);
}
async function init() {
    await scan.ready;
    applyTheme();
    choice = window.classicChoice = createTicScan();
    for(let i=0; i<9; i++) {
        const b = document.createElement('button');
        b.id = 'cell-'+i;
        $('game-board').append(b);
    }
    scan.subscribe(redrawSettings);
    voice.onSettingsChange(redrawSettings);
    graphics.subscribe(()=>{
        redrawSettings();
        if (state.mode==='game') renderBoard();
    });
    showMainMenu();
}
init();
