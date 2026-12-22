// Single source of focus for buttons, actual empty cells and the Pause stop.
// The shared controller owns auto scan, speech wait, parking and the Space brake.
function createTicScan() {
    const adapter = NarbeChoiceScanAdapter.create({
        stateHost: document.body, statusHost: document.getElementById('scan-status'),
        holdThreshold: 3000,
        onSelect: item => item.action(),
        onHighlight(item) {
            document.querySelector('.highlight')?.classList.remove('highlight');
            if (!item) return;
            item.element.classList.add('highlight');
            item.element.scrollIntoView({block:'nearest', inline:'nearest'});
        }
    });
    let brake = false, repeating = false, holdTimer, repeatTimer;
    const held = new Set();
    function clearHold() {
        clearTimeout(holdTimer);
        clearInterval(repeatTimer);
        repeating = false;
    }
    function cancel() {
        clearHold();
        held.clear();
        brake = false;
        adapter.cancelInput();
    }
    const key = e => e.code === 'NumpadEnter' ? 'Enter' : e.code;
    document.addEventListener('keydown', e => {
        const k = key(e);
        if (!['Space','Enter'].includes(k)) return;
        e.preventDefault();
        if (e.repeat || held.size || !adapter.active) return;
        held.add(k);
        if (k === 'Space' && adapter.brakePress()) { brake = true; return; }
        adapter.setInputHeld(true);
        const reverse = k === 'Space' ? () => adapter.step(-1) :
            adapter.context.items.find(i => i.id === adapter.getState().id)?.previous;
        if (reverse) holdTimer = setTimeout(() => {
            repeating = true;
            reverse();
            repeatTimer = setInterval(reverse, NarbeScanManager.getScanInterval());
        }, 3000);
    });
    document.addEventListener('keyup', e => {
        const k = key(e);
        if (!held.delete(k)) return;
        e.preventDefault();
        const done = repeating;
        clearHold();
        if (brake) { brake = false; adapter.brakeRelease(); return; }
        adapter.setInputHeld(false);
        if (!done) k === 'Space' ? adapter.step(1) : adapter.select();
    });
    window.addEventListener('blur', cancel);
    document.addEventListener('narbe-input-cancelled', cancel);
    return {
        open(key, items, restoreId = null) {
            if (key !== adapter.context?.key && held.size) cancel();
            for (const item of items) item.element.onclick = () => {
                if (adapter.context?.items !== items || !adapter.active) return;
                cancel();
                adapter.align(item.id);
                item.action();
            };
            adapter.sync({key,items}, {restoreId});
        },
        getState: () => adapter.getState(),
        getItems: () => adapter.context.items.map(({id,label}) => ({id,label})),
        announce: text => adapter.announce(text)
    };
}
