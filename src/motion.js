import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
gsap.registerPlugin(ScrollTrigger);
gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
  const events=new AbortController();
  gsap.from(".mask > span",{yPercent:75,opacity:.35,duration:.84,stagger:.09,ease:"power3.out"});
  gsap.utils.toArray(".section-head,.rows>div,.work article,.lab-grid,.network").forEach(el=>{
    gsap.from(el,{y:24,opacity:.2,duration:.65,ease:"power2.out",scrollTrigger:{trigger:el,start:"top 92%",once:true}});
  });
  // Move the chat window independently of its backdrop as the case study passes.
  gsap.fromTo(".coach-scene img",{rotationY:-16,rotationZ:-4,yPercent:3},{rotationY:6,rotationZ:1,yPercent:-2,ease:"none",scrollTrigger:{trigger:"#aegis .media",start:"top bottom",end:"bottom top",scrub:.6}});
  if(matchMedia("(hover:hover) and (pointer:fine)").matches){
    document.querySelectorAll(".media,.button,.project-index a").forEach(el=>{
      const button=el.classList.contains("button");
      const image=el.querySelector("img");
      const target=el.closest(".project-index")?image:el;
      el.addEventListener("pointermove",e=>{
        const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
        const move=button?{x:x*14,y:y*10,scale:1.03}:{rotationX:-y*6,rotationY:x*8,transformPerspective:900};
        gsap.to(target,{...move,duration:.28,overwrite:"auto"});
      },{signal:events.signal});
      el.addEventListener("pointerleave",()=>gsap.to(target,{x:0,y:0,scale:1,rotationX:0,rotationY:0,duration:.65,ease:"elastic.out(1,.5)",overwrite:"auto"}),{signal:events.signal});
    });
    document.querySelectorAll(".bench,.workflow,.flow-panel,.lab-surface").forEach(panel=>{
      panel.addEventListener("pointermove",e=>{
        const r=panel.getBoundingClientRect();
        panel.style.setProperty("--mx",(e.clientX-r.left)+"px");
        panel.style.setProperty("--my",(e.clientY-r.top)+"px");
      },{signal:events.signal});
    });
  }
  return ()=>events.abort();
});
