import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const metal = (color, roughness = 0.28, metalness = 0.94) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(geometry, material);
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
function assembly() {
  const body = new T.Group(),
    silver = metal(0xb7bec0),
    edge = metal(0xe6eaed, 0.17),
    dark = metal(0x383f45, 0.34),
    inset = metal(0x151f24, 0.42),
    cyan = metal(0x62ccce, 0.24, 0.62);
  function hoop(radius, width, depth, rotation, count) {
    const group = new T.Group();
    group.rotation.set(...rotation);
    body.add(group);
    const r = radius,
      w = width,
      d = depth,
      bevel = 0.027;
    const profile = [
      [r - w, -d + bevel],
      [r - w + bevel, -d],
      [r - bevel, -d],
      [r, -d + bevel],
      [r, d - bevel],
      [r - bevel, d],
      [r - w + bevel, d],
      [r - w, d - bevel],
      [r - w, -d + bevel],
    ];
    const geom = new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      180,
    );
    mesh(group, geom, silver);
    function stripe(rad, height, tube, mat) {
      const band = mesh(
        group,
        new T.TorusGeometry(rad, tube, 8, 160),
        mat,
        0,
        height,
      );
      band.rotation.x = Math.PI / 2;
    }
    for (const side of [-1, 1]) {
      stripe(r + 0.002, side * d * 0.56, 0.012, inset);
      stripe(r - w + 0.028, side * d, 0.008, edge);
      stripe(r - 0.036, side * d, 0.008, dark);
    }
    // Instance the etched markings so each ring uses one draw call for its scale.
    const markings = new T.InstancedMesh(
      new T.BoxGeometry(1, 1, 1),
      metal(0xffffff, 0.42),
      count * 2,
    );
    const stamp = new T.Object3D();
    let index = 0;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2,
        major = i % 5 === 0;
      stamp.rotation.y = angle;
      stamp.scale.set(major ? 0.023 : 0.014, 0.009, w * (major ? 0.67 : 0.42));
      for (const side of [-1, 1]) {
        stamp.position.set(
          Math.sin(angle) * (r - w / 2),
          side * (d + 0.003),
          Math.cos(angle) * (r - w / 2),
        );
        stamp.updateMatrix();
        markings.setMatrixAt(index, stamp.matrix);
        markings.setColorAt(index++, i % 15 === 0 ? cyan.color : inset.color);
      }
    }
    group.add(markings);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const lug = mesh(
        group,
        new RoundedBoxGeometry(0.22, 2 * d + 0.13, 0.37, 2, 0.035),
        dark,
        Math.sin(a) * (r - w / 2),
        0,
        Math.cos(a) * (r - w / 2),
      );
      lug.rotation.y = a;
      for (const sign of [-1, 1])
        mesh(
          lug,
          new T.CylinderGeometry(0.057, 0.057, 0.025, 8),
          edge,
          0,
          sign * (d + 0.074),
          0,
        );
    }
  }
  // The instrument has an exposed optical train. Each cell retains its own
  // axial position so a lens selection can open the assembly for inspection.
  const cells = [];
  function cell(radius, width, depth, z, count){
    hoop(radius,width,depth,[Math.PI/2,0,0],count);
    const ring=body.children.at(-1);
    ring.position.z=z;
    cells.push(ring);
    return ring;
  }
  cell(1.91,.31,.16,-.79,120);
  cell(1.79,.18,.075,-.46,96);
  cell(1.71,.15,.07,-.19,96);
  const front=cell(1.79,.29,.16,.19,144);
  cell(1.52,.20,.065,.49,96);
  const barrel=mesh(body,new T.CylinderGeometry(1.59,1.69,.91,100,1,true),dark);
  barrel.rotation.x=Math.PI/2;barrel.position.z=-.27;
  const ridge=new T.InstancedMesh(new T.BoxGeometry(.041,.13,.45),silver,100);
  const stamp=new T.Object3D();
  for(let i=0;i<100;i++){
    const angle=i*Math.PI/50;stamp.position.set(1.61*Math.sin(angle),1.61*Math.cos(angle),-.42);
    stamp.rotation.z=-angle+.14;stamp.updateMatrix();ridge.setMatrixAt(i,stamp.matrix);
  }
  body.add(ridge);
  const iris=new T.Group();body.add(iris);iris.position.z=.44;
  const blades=[];
  for(let i=0;i<11;i++){
    const shape=new T.Shape();
    shape.moveTo(.48,-.24);shape.quadraticCurveTo(.98,-.69,1.38,-.13);
    shape.quadraticCurveTo(1.29,.45,.93,.69);shape.quadraticCurveTo(.83,.19,.48,-.24);
    const blade=mesh(iris,new T.ExtrudeGeometry(shape,{depth:.033,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:1}),metal(i%2?0x858a89:0x5b6567,.32));
    blade.rotation.z=i*Math.PI*2/11;blade.position.z=.003*i;
    blade.userData.baseAngle=blade.rotation.z;
    blades.push(blade);
  }
  const optic=mesh(body,new T.SphereGeometry(.71,64,32),new T.MeshPhysicalMaterial({color:0x163b43,metalness:.72,roughness:.12,clearcoat:1,iridescence:.6,iridescenceIOR:1.35}));
  optic.scale.z=.47;optic.position.z=.26;
  const inner=mesh(body,new T.TorusGeometry(.70,.018,10,96),cyan);inner.position.z=.39;
  for(const group of cells)group.userData.z=group.position.z;
  body.userData={cells,front,iris,blades,inner,optic};
  return body;
}
function circuit(select) {
  const model = new T.Group(),
    board = metal(0x175453, 0.55, 0.3),
    black = metal(0x22282b, 0.6, 0.1),
    silver = metal(0xbcc6c7),
    screen = metal(0x95bf82, 0.5, 0.15);
  function part(name, x, y, z, w, h, d, mat) {
    const p = mesh(
      model,
      new RoundedBoxGeometry(w, h, d, 2, 0.035),
      mat.clone(),
      x,
      y,
      z,
    );
    p.userData.name = name;
    p.userData.baseY = y;
    return p;
  }
  part("Arduino Uno", 0, -0.08, 0, 4.4, 0.15, 2.85, board);
  part("LCD", -0.95, 0.1, -0.3, 1.8, 0.16, 0.83, black);
  const lcdGlass = part("LCD", -0.95, 0.21, -0.3, 1.5, 0.03, 0.56, screen);
  model.userData.lcdGlass = lcdGlass;
  part("Keypad", 1.04, 0.12, 0, 1.35, 0.14, 1.77, black);
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++)
      part(
        "Keypad",
        0.57 + c * 0.31,
        0.23,
        -0.61 + r * 0.39,
        0.23,
        0.09,
        0.29,
        c === 3 ? board : silver,
      );
  const buzzer = mesh(
    model,
    new T.CylinderGeometry(0.25, 0.25, 0.26, 24),
    black.clone(),
    -1.35,
    0.15,
    0.73,
  );
  buzzer.userData.name = "Buzzer";
  buzzer.userData.baseY = 0.15;
  part("Tilt sensor", -0.4, 0.2, 0.8, 0.57, 0.23, 0.26, silver);
  part("Arduino Uno", -1.9, 0.19, -1, 0.43, 0.36, 0.42, silver);
  model.rotation.set(0.55, -0.28, -0.05);
  return model;
}
export function mountObservatory(pickPart) {
  const hero=document.querySelector("#sculpture"), atlas=document.querySelector("#atlas-lens"), hardware=document.querySelector("#hardware");
  const hosts=[hero,atlas,hardware];
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:"low-power"});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.05;
  const ceiling=Math.min(devicePixelRatio,(navigator.hardwareConcurrency||4)<=4?1.15:1.75);
  let ratio=ceiling;
  renderer.setPixelRatio(ratio);
  const env=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer);
  const environment=pmrem.fromScene(env,.035);env.dispose();pmrem.dispose();
  const scene=new T.Scene();scene.environment=environment.texture;
  const optical=assembly();optical.rotation.set(-.35,-.64,-.29);scene.add(optical);
  let board;
  const key=new T.DirectionalLight(0xffe9d1,3);key.position.set(-4,5,4);scene.add(key);
  const rim=new T.DirectionalLight(0x77c7d0,1.45);rim.position.set(3,-1,2);scene.add(rim);
  const dustGeometry=new T.BufferGeometry(),coords=[];
  for(let i=0;i<56;i++)coords.push(Math.sin(i*77.2)*4,Math.cos(i*91.3)*3,-1-Math.sin(i*11.1)*1.3);
  dustGeometry.setAttribute("position",new T.Float32BufferAttribute(coords,3));
  const dust=new T.Points(dustGeometry,new T.PointsMaterial({color:0x8bb7bf,size:.011,transparent:true,opacity:.48}));scene.add(dust);
  const camera=new T.PerspectiveCamera(31,1,.1,60);
  const reduced=matchMedia("(max-width: 700px), (prefers-reduced-motion: reduce)"),visibility=new Map();
  let active=null,frame=0,last=0,phase=0,turn=0,pitch=0,drag=null,px=0,py=0,hx=0,hy=0,shake=0,slow=0,fast=0,lost=false;
  const lensThemes=[
    {rim:0x77c7d0,core:0x163b43,ring:0x62ccce,spread:.08,iris:0},
    {rim:0xf09a6e,core:0x3f2316,ring:0xf09a6e,spread:.28,iris:.22},
    {rim:0x9f8cff,core:0x231d48,ring:0x9f8cff,spread:.42,iris:.38}
  ];
  function resize(){
    if(!active)return;
    const {width,height}=active.getBoundingClientRect();
    if(!width||!height)return;
    camera.aspect=width/height;camera.updateProjectionMatrix();
    renderer.setSize(width,height,false);
  }
  function switchView(){
    cancelAnimationFrame(frame);frame=0;last=0;
    const target=(!document.hidden&&!reduced.matches&&!lost) && [...visibility].filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1])[0]?.[0];
    if(active!==target){
      if(active)active.classList.remove("rendering");
      active=target||null;
      if(!active){renderer.domElement.remove();return}
      active.append(renderer.domElement);active.classList.add("rendering");
      if(active===hardware&&!board){board=circuit();scene.add(board)}
      optical.visible=active!==hardware;if(board)board.visible=active===hardware;
      dust.visible=active!==hardware;
      resize();
    }
    if(active)frame=requestAnimationFrame(draw);
  }
  function draw(time){
    if(!active)return;
    const delta=last?time-last:16;last=time;phase+=Math.min(delta,50)/1000;
    if(delta>28){slow++;fast=0}else{slow=Math.max(0,slow-1);fast++}
    if(slow>18&&ratio>.8){ratio=Math.max(.8,ratio-.2);renderer.setPixelRatio(ratio);slow=0}
    if(fast>200&&ratio<ceiling){ratio=Math.min(ceiling,ratio+.1);renderer.setPixelRatio(ratio);fast=0}
    const rect=active.getBoundingClientRect(),travel=T.MathUtils.clamp((innerHeight*.53-rect.top-rect.height/2)/innerHeight,-1,1);
    const ease=1-Math.exp(-Math.min(delta,50)/120);
    if(active===hardware){
      camera.position.set(hx*.8,2.4-hy*.4,5.6/Math.min(1,camera.aspect));
      const st=hardware.dataset.state||"idle";
      const colors={idle:0x95bf82,granted:0x7ce6cf,locked:0xd89b56,alarm:0xe06868};
      const picked=hardware.dataset.part||"";
      if(board){
        board.rotation.y+=(-0.28+hx*0.55-board.rotation.y)*ease;
        board.rotation.x+=(0.55+hy*0.32+(st==="alarm"?Math.sin(phase*38)*shake:0)-board.rotation.x)*ease;
        board.rotation.z+=(-0.05+(st==="alarm"?Math.cos(phase*34)*shake:0)-board.rotation.z)*ease;
        shake=Math.max(0,shake-delta/900);
        for(const obj of board.children){
          if(obj===board.userData.lcdGlass)continue;
          const match=picked&&obj.userData.name===picked;
          const targetY=obj.userData.baseY+(match?.09:0);
          obj.position.y+=(targetY-obj.position.y)*ease;
          if(obj.material?.emissive){
            obj.material.emissive.setHex(match?0x2d6a6c:0x000000);
            obj.material.emissiveIntensity=match?.55:0;
          }
        }
      }
      if(board?.userData.lcdGlass){
        board.userData.lcdGlass.material.color.setHex(colors[st]??colors.idle);
        board.userData.lcdGlass.material.emissive.setHex(st==="idle"?0x000000:colors[st]);
        board.userData.lcdGlass.material.emissiveIntensity=st==="idle"?0:.48;
      }
      rim.color.setHex(st==="alarm"||st==="locked"?0xe08a78:0x77c7d0);
    }
    else{
      const heroView=active===hero,mode=Number(heroView?hero.dataset.mode:atlas.dataset.mode)||0;
      const theme=lensThemes[mode]||lensThemes[0];
      const aimX=heroView?py*.55+pitch:((Number(atlas.dataset.aimY)||0)*.6);
      const aimY=heroView?turn+px*.72+Math.sin(phase*.35)*.14:((Number(atlas.dataset.aimX)||0)*.7);
      optical.rotation.x+=(-.32+aimX+travel*.48-optical.rotation.x)*ease;
      optical.rotation.y+=(-.58+aimY+mode*.38-optical.rotation.y)*ease;
      optical.rotation.z+=( (heroView?-.25:.18)+px*.12 - optical.rotation.z)*ease;
      optical.userData.iris.rotation.z=phase*.08+mode*.25;
      optical.userData.blades.forEach(b=>{
        const targetRot=b.userData.baseAngle+theme.iris;
        b.rotation.z+=(targetRot-b.rotation.z)*ease;
      });
      optical.userData.inner.material.color.lerp(new T.Color(theme.ring),ease);
      optical.userData.optic.material.color.lerp(new T.Color(theme.core),ease);
      rim.color.lerp(new T.Color(theme.rim),ease);
      optical.userData.cells.forEach((cell,i)=>{const z=cell.userData.z+(i-2)*(theme.spread+Math.abs(travel)*.14);cell.position.z+=(z-cell.position.z)*ease});
      dust.rotation.z=Math.sin(phase*.12)*.05;
      dust.rotation.y=px*.15;
      camera.position.set(travel*.65+px*.35,travel*.33-py*.25,(heroView?8.05:9.0)/Math.min(1,camera.aspect)-travel*.45-mode*.22);
    }
    camera.lookAt(0,0,0);renderer.render(scene,camera);
    frame=requestAnimationFrame(draw);
  }
  const observer=new IntersectionObserver(entries=>{for(const e of entries)visibility.set(e.target,e.intersectionRatio);switchView()},{threshold:[0,.05,.25,.5,.75,1]});
  const sizing=new ResizeObserver(()=>{resize();if(active===hardware)switchView()});
  new MutationObserver(()=>{if(hardware.dataset.state==="alarm")shake=.12;if(active===hardware)switchView()}).observe(hardware,{attributes:true,attributeFilter:["data-state"]});
  hosts.forEach(h=>{observer.observe(h);sizing.observe(h)});
  document.addEventListener("visibilitychange",switchView);reduced.addEventListener("change",switchView);
  hero.tabIndex=0;hero.setAttribute("role","group");hero.setAttribute("aria-label","Optical assembly. Drag or use the arrow keys to rotate.");
  hero.onkeydown=e=>{
    if(["ArrowLeft","ArrowRight"].includes(e.key)){e.preventDefault();turn+=e.key==="ArrowLeft"?-.28:.28}
    if(["ArrowUp","ArrowDown"].includes(e.key)){e.preventDefault();pitch=T.MathUtils.clamp(pitch+(e.key==="ArrowUp"?-.2:.2),-.65,.65)}
  };
  hero.onpointermove=e=>{const r=hero.getBoundingClientRect();px=(e.clientX-r.left)/r.width-.5;py=(e.clientY-r.top)/r.height-.5;if(drag!==null){turn+=(e.clientX-drag.x)*.014;pitch=T.MathUtils.clamp(pitch+(e.clientY-drag.y)*.01,-.65,.65);drag={x:e.clientX,y:e.clientY}}};
  hero.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY};hero.setPointerCapture(e.pointerId)};hero.onlostpointercapture=()=>{drag=null};hero.onpointerleave=()=>{px=py=0};
  hardware.onpointermove=e=>{const r=hardware.getBoundingClientRect();hx=(e.clientX-r.left)/r.width-.5;hy=(e.clientY-r.top)/r.height-.5};
  hardware.onpointerleave=()=>{hx=hy=0};
  document.querySelector("#gesture").textContent="DRAG OR HOVER TO INSPECT";
  hardware.onclick=e=>{if(active!==hardware)return;const b=hardware.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height),camera);const pick=ray.intersectObjects(board.children)[0];if(pick)pickPart(pick.object.userData.name)};
  renderer.domElement.addEventListener("webglcontextlost",()=>{lost=true;switchView();document.querySelector("#gesture").textContent="OPTICAL ASSEMBLY"});
}
