import { useEffect, useRef, useState } from "react";
import "./Liquid.css";

// Wrap a breathing tube around a closed trefoil. Sample its deformed
// surface in both parameter directions to recover smooth reflection normals.
const vertexShader = `
uniform float phase;
uniform vec2 hand;
varying vec3 n, view;
vec3 spine(float t) {
  float a = 3.0*t;
  float r = 1.04 + .46*cos(a);
  return vec3(r*cos(2.*t), r*sin(2.*t), .62*sin(a));
}
vec3 point(vec2 param) {
  float t = param.x;
  vec3 center = spine(t);
  vec3 tangent = normalize(spine(t+.005) - spine(t-.005));
  vec3 side = normalize(cross(tangent, vec3(.0,.0,1.)));
  vec3 radial = side*cos(param.y) + cross(tangent,side)*sin(param.y);
  float radius = .39 + .108*cos(5.*t-phase) + .049*sin(3.*t+phase);
  vec3 p = center + radius*radial;
  p += .063*sin(p.yzx*3.1+phase) + .024*sin(p.zxy*5.-phase);
  vec2 offset = (modelViewMatrix*vec4(p,1.)).xy - hand*2.;
  p += radial * .25 * exp(-2.7*dot(offset,offset)) * length(hand);
  return p;
}
void main() {
  vec2 param = uv * 6.2831853;
  vec2 d = vec2(.001,0.);
  vec3 du = point(param+d) - point(param-d);
  vec3 dv = point(param+d.yx) - point(param-d.yx);
  n = normalMatrix * normalize(cross(dv,du));
  vec4 mv = modelViewMatrix * vec4(point(param),1.);
  view = -mv.xyz;
  gl_Position = projectionMatrix*mv;
}`;

// Analytic softboxes keep the studio reflections crisp without an HDR download.
const fragmentShader = `
varying vec3 n, view;
uniform vec2 hand;
void main() {
  vec3 v = normalize(view), N = normalize(n);
  vec3 r = reflect(-v,N);
  float y = r.y + .17*r.x - .19*hand.y;
  float silver = .034 + .05*r.z + .68*pow(max(0.,y),2.);
  silver += .88*smoothstep(.06,.13,y)*(1.-smoothstep(.15,.60,y));
  silver += .58*smoothstep(-.89,-.48,y)*(1.-smoothstep(-.47,-.45,y));
  silver += .82*(1.-smoothstep(.025,.064,abs(r.x-.52+.25*hand.x)))*smoothstep(.0,.6,r.z);
  silver += .74*pow(abs(r.x),18.);
  vec3 col = vec3(.94,.965,1.) * max(.023,silver);
  float band = abs(y+.27+.16*r.z);
  float rim = pow(1.-clamp(dot(v,N),0.,1.),3.);
  vec3 lime = vec3(.73,1.,.035);
  col += lime*(1.-smoothstep(.03,.067,band))*smoothstep(-.5,.72,r.x);
  col += lime*.44*pow(max(-r.x,0.),12.) + rim*mix(lime,vec3(1.),smoothstep(-.8,.1,N.y));
  gl_FragColor = vec4(col,1.);
}`;

export default function Liquid({ poster }: { poster: string }) {
  const mount = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const stopped = useRef(false);
  useEffect(() => {
    const host = mount.current!.parentElement!;
    const stage = mount.current!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let disposed = false;
    let cleanup = () => {};
    async function start() {
      if (motion.matches) return;
      const T = await import("three");
      if (disposed || motion.matches) return;
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
      if (!context) return;
      const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
      const scene = new T.Scene();
      const camera = new T.PerspectiveCamera(32, 1, 0.1, 20);
      const hand = new T.Vector2();
      const target = new T.Vector2();
      const phase = { value: 0.8 };
      const material = new T.ShaderMaterial({
        uniforms: { phase, hand: { value: hand } },
        vertexShader,
        fragmentShader,
        side: T.DoubleSide,
      });
      const geometry = new T.PlaneGeometry(1, 1, 176, 44);
      const mesh = new T.Mesh(geometry, material);
      scene.add(mesh);
      stage.append(canvas);
      let rendered = false;
      let visible = false,
        frame = 0,
        last = 0;
      function draw(now: number) {
        frame = 0;
        if (!visible || document.hidden || motion.matches) return;
        const dt = Math.min(0.06, (now - last) / 1000);
        last = now;
        if (!stopped.current) phase.value += dt * 0.48;
        hand.lerp(target, 1 - Math.exp(-dt * 7));
        mesh.rotation.set(
          0.24 + hand.y * 0.76 + 0.22 * Math.sin(phase.value),
          -0.24 + hand.x * 0.85,
          0.36 + phase.value * 0.19,
        );
        renderer.render(scene, camera);
        if (!rendered) { rendered = true; setReady(true); }
        if (!stopped.current || hand.distanceTo(target) > 0.001) request();
      }
      function request() {
        if (!frame) frame = requestAnimationFrame(draw);
      }
      function resize() {
        const { clientWidth: w, clientHeight: h } = host;
        if (!w || !h) return;
        camera.aspect = w / h;
        camera.position.z = 7.45 / Math.min(1, camera.aspect);
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65, 1000 / Math.max(w, h)));
        renderer.setSize(w, h, false);
        request();
      }
      function move(e: PointerEvent) {
        const b = host.getBoundingClientRect();
        target.set(
          (2 * (e.clientX - b.left)) / b.width - 1,
          1 - (2 * (e.clientY - b.top)) / b.height,
        );
        request();
      }
      function reset() {
        target.set(0, 0);
        request();
      }
      function key(e: KeyboardEvent) {
        if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
        e.preventDefault();
        target.x += e.key === "ArrowRight" ? 0.25 : e.key === "ArrowLeft" ? -0.25 : 0;
        target.y += e.key === "ArrowUp" ? 0.25 : e.key === "ArrowDown" ? -0.25 : 0;
        target.clampScalar(-1, 1);
        request();
      }
      const size = new ResizeObserver(resize);
      const inView = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        request();
      });
      size.observe(host);
      inView.observe(host);
      host.addEventListener("pointermove", move);
      host.addEventListener("pointerleave", reset);
      host.addEventListener("keydown", key);
      host.addEventListener("click", request);
      canvas.addEventListener("webglcontextlost", fallback);
      document.addEventListener("visibilitychange", request);
      cleanup = () => {
        cancelAnimationFrame(frame);
        inView.disconnect();
        size.disconnect();
        host.removeEventListener("pointermove", move);
        host.removeEventListener("pointerleave", reset);
        host.removeEventListener("keydown", key);
        host.removeEventListener("click", request);
        canvas.removeEventListener("webglcontextlost", fallback);
        document.removeEventListener("visibilitychange", request);
        geometry.dispose();
        material.dispose();
        renderer.dispose();
        canvas.remove();
      };
      resize();
    }
    function fallback() {
      cleanup();
      cleanup = () => {};
      setReady(false);
    }
    function change() {
      fallback();
      start().catch(fallback);
    }
    motion.addEventListener("change", change);
    start().catch(fallback);
    return () => {
      disposed = true;
      cleanup();
      motion.removeEventListener("change", change);
    };
  }, []);
  return (
    <div className="liquid-art">
      {!ready && poster && <img src={poster} alt="" />}
      <div ref={mount} className="liquid-stage" />
      {ready && (
        <button
          type="button"
          className="liquid-toggle"
          aria-label={paused ? "Resume sculpture animation" : "Pause sculpture animation"}
          title="Move pointer or use arrow keys to sculpt"
          onClick={() => {
            stopped.current = !paused;
            setPaused(!paused);
          }}
        >
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
            <path d={paused ? "M3 1L15 8L3 15Z" : "M3 2H6V14H3ZM10 2H13V14H10Z"} />
          </svg>
        </button>
      )}
    </div>
  );
}
