// The board is only a view. Game decisions always go to the same nine HTML cells.
// Load the Hub's local Three build on demand. No external imports or continuous render loop.
const woodTable = (() => {
    const canvas = document.getElementById('wood');
    const frame = document.getElementById('frame');
    let table, loading, unavailable = false, version=0;
    const fallback = () => { unavailable=true; frame.classList.remove('rendered'); };
    canvas.addEventListener('webglcontextlost', fallback);

    function build(T,graphics) {
        const renderer = new T.WebGLRenderer(graphics.rendererOptions({canvas,alpha:true,antialias:true}));
        renderer.outputEncoding = T.sRGBEncoding;
        const scene = new T.Scene(), tilt = .34;
        const half = 1.69, h = half*Math.cos(tilt);
        const camera = new T.OrthographicCamera(-half,half,h,-h,.1,50);
        camera.position.set(0,-10*Math.sin(tilt),10*Math.cos(tilt));
        camera.lookAt(0,0,0);
        const sun = new T.DirectionalLight(0xfff3dc,.82);
        sun.position.set(-4,6,8);
        scene.add(sun,new T.HemisphereLight(0xfffaff,0xdeb684,.64));
        const edge = new T.DirectionalLight(0xfff8e8,.32);
        edge.position.set(5,-1,2);
        scene.add(edge);

        // Build a small repeatable maple grain map, independent of the opponent RNG.
        const wood = document.createElement('canvas');
        wood.width=512; wood.height=512;
        const c = wood.getContext('2d');
        c.fillStyle='#ffce82'; c.fillRect(0,0,512,512);
        for (let i=-8;i<530;i+=2) {
            c.beginPath();
            for(let x=0;x<=512;x+=4) c.lineTo(x,i+4*Math.sin(.032*x+.018*i)+2*Math.sin(.077*x-.04*i));
            c.lineWidth=1+Math.cos(i*1.61)*.72;
            c.strokeStyle=i%6===0?'#fff6ce75':'#99532342'; c.stroke();
        }
        const grain = new T.CanvasTexture(wood);
        grain.encoding=T.sRGBEncoding;
        const material = (color,map=null)=>new T.MeshStandardMaterial({color,map,roughness:.44});
        function add(geometry,mat,x=0,y=0,z=0,angle=0) {
            const mesh = new T.Mesh(geometry,mat);
            mesh.position.set(x,y,z); mesh.rotation.z=angle; scene.add(mesh); return mesh;
        }
        function bevel(shape,depth,size) {
            return new T.ExtrudeGeometry(shape,{depth,bevelThickness:size,bevelSize:size,bevelSegments:4,curveSegments:24});
        }
        function slab(w,h,r,d,b) {
            const s = new T.Shape();
            s.moveTo(-w+r,-h); s.lineTo(w-r,-h); s.quadraticCurveTo(w,-h,w,-h+r);
            s.lineTo(w,h-r); s.quadraticCurveTo(w,h,w-r,h);
            s.lineTo(-w+r,h); s.quadraticCurveTo(-w,h,-w,h-r);
            s.lineTo(-w,-h+r); s.quadraticCurveTo(-w,-h,-w+r,-h);
            const geo=bevel(s,d,b), uv=geo.attributes.uv, xyz=geo.attributes.position;
            for(let i=0;i<xyz.count;i++) uv.setXY(i,(xyz.getX(i)+w)/(2*w),(xyz.getY(i)+h)/(2*h));
            return geo;
        }
        add(slab(1.56,1.56,.18,.18,.062),material(0x87401d,grain),0,0,-.34);
        add(slab(1.55,1.55,.18,.083,.06),material(0xb47641,grain),0,0,-.165);
        const tile = slab(.415,.415,.082,.065,.043), tiles = [];
        const maple = material(0xfff4df,grain), onyx=material(0x132037);
        for(let i=0;i<9;i++) tiles.push(add(tile,maple,i%3-1,1-Math.floor(i/3),-.045));
        const ring = new T.Shape(), hole = new T.Path();
        ring.absarc(0,0,.30,0,Math.PI*2,false); hole.absarc(0,0,.205,0,Math.PI*2,true); ring.holes.push(hole);
        const cross = new T.Shape(), a=.052, b=.34;
        [[-a,-b],[a,-b],[a,-a],[b,-a],[b,a],[a,a],[a,b],[-a,b],[-a,a],[-b,a],[-b,-a],[-a,-a],[-a,-b]]
            .forEach(([x,y],i)=>i?cross.lineTo(x,y):cross.moveTo(x,y));
        const geo = {X:bevel(cross,.084,.034), O:bevel(ring,.084,.034)};
        const color = {X:material(0xff3344),O:material(0x0088ff)};
        const shade = new T.MeshBasicMaterial({color:0x321307,transparent:true,opacity:.58});
        const pieces = tiles.map(()=>({piece:add(geo.X,color.X),shadow:add(geo.X,shade)}));
        const stamp = new T.MeshBasicMaterial({color:0x321307});
        const bolt = new T.CylinderGeometry(.034,.034,.04,20);
        for(const x of [-1.48,1.48]) for(const y of [-1.48,1.48]) add(bolt,stamp,x,y,-.008).rotation.x=Math.PI/2;
        let animation;
        function render() {
            const w=canvas.clientWidth, height=canvas.clientHeight;
            if (!w || !height || unavailable) return;
            const ratio=graphics.pixelRatio(1,w,height);
            if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(height*ratio)) {
                renderer.setPixelRatio(ratio); renderer.setSize(w,height,false);
            }
            renderer.render(scene,camera);
        }
        new ResizeObserver(render).observe(canvas);
        return function update(board,placed,settings,paint) {
            cancelAnimationFrame(animation);
            color.X.color.set(paint('X')).convertSRGBToLinear();
            color.O.color.set(paint('O')).convertSRGBToLinear();
            board.forEach((p,i)=>{
                const {piece,shadow} = pieces[i], tile = tiles[i];
                tile.material=settings.contrast ? onyx : maple;
                piece.visible=shadow.visible=!!p;
                if (!p) return;
                piece.material=color[p];
                for(const mesh of [piece,shadow]){
                    mesh.geometry=geo[p]; mesh.rotation.z=p==='X'?Math.PI/4:0;
                }
                piece.position.set(tile.position.x,tile.position.y-.052,.105);
                shadow.position.set(tile.position.x+.032,tile.position.y-.068,.079);
                shadow.scale.set(1.07,1.07,.045);
            });
            if(placed<0 || settings.reduced || !board[placed]) { render(); return; }
            const start=performance.now(), {piece,shadow}=pieces[placed];
            function tick(now) {
                const t=Math.min(1,(now-start)/330);
                const lift=t<.73?.68*(1-(t/.73)**2):.067*Math.sin((t-.73)/.27*Math.PI);
                piece.position.z=.105+lift;
                piece.rotation.x=lift*.46;
                shadow.position.x=tiles[placed].position.x+.032+lift*.14;
                render();
                if(t<1) animation=requestAnimationFrame(tick);
            }
            tick(start);
        };
    }
    async function draw(board,placed,settings,graphics,paint) {
        const token=++version;
        if(settings.experience!=='immersive'||settings.contrast||unavailable) {frame.classList.remove('rendered');return;}
        try {
            if (!table) {
                loading ||= import('/bennyshub/shared/offline-vendor/three-0.150.1.module.js');
                const T=await loading;
                if (version!==token) return;
                table=build(T,graphics);
            }
            frame.classList.add('rendered');
            table(board,placed,settings,paint);
        } catch(error) {
            fallback();
            console.warn('Using the flat board',error.message);
        }
    }
    return {draw};
})();
