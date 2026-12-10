import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
gsap.registerPlugin(ScrollTrigger);
gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
  gsap.from(".intro h1", { y: 15, duration: 0.65, ease: "power2.out" });
  gsap.utils.toArray(".section-head,.rows>div").forEach((el) =>
    gsap.from(el, {
      y: 15,
      duration: 0.55,
      scrollTrigger: { trigger: el, start: "top 95%", once: true },
    }),
  );
  if (matchMedia("(hover:hover) and (pointer:fine)").matches) {
    document.querySelectorAll(".media,.button").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect(),
          x = (e.clientX - r.left) / r.width - 0.5,
          y = (e.clientY - r.top) / r.height - 0.5;
        const transform = el.classList.contains("button")
          ? { x: x * 5, y: y * 5 }
          : { rotationX: -y * 3, rotationY: x * 3, transformPerspective: 900 };
        gsap.to(el, { ...transform, duration: 0.25, overwrite: "auto" });
      });
      el.addEventListener("pointerleave", () =>
        gsap.to(el, { x: 0, y: 0, rotationX: 0, rotationY: 0, duration: 0.3 }),
      );
    });
  }
});
