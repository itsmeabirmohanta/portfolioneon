import { useEffect, useRef } from "react";
import { MESH_DRIFT_FRAGMENT } from "@/components/shaders/mesh-drift.frag";

const VERTEX = "attribute vec2 a_pos; void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }";

/** "Mesh drift" palette, low to high. Darkened from the original so the page content stays the star and it sits with the site's near-black. */
const COLORS = ["#010004", "#02031A", "#1C1349", "#4A2C6E"];

const hexToRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

const compile = (gl: WebGLRenderingContext, type: number, source: string) => {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn("ShaderBackground: shader failed to compile", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
};

/**
 * Animated WebGL "mesh drift" backdrop. A fixed canvas behind the page, with a dark scrim over it so text
 * and cards stay legible. Falls back to the page's plain background if WebGL is unavailable. Pauses while
 * the tab is hidden and draws one still frame for visitors who prefer reduced motion.
 */
const ShaderBackground = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) return;

    const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl, gl.FRAGMENT_SHADER, MESH_DRIFT_FRAGMENT);
    const program = gl.createProgram();
    if (!vs || !fs || !program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn("ShaderBackground: program failed to link", gl.getProgramInfoLog(program));
      return;
    }
    gl.useProgram(program);

    // one fullscreen triangle
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const loc = (name: string) => gl.getUniformLocation(program, name);
    const uScene = loc("u_scene");
    const uSpace = loc("u_space");
    const uCursor = loc("u_cursor");

    // colours: 4 used of 8 slots
    const colors = new Float32Array(24);
    COLORS.forEach((hex, i) => colors.set(hexToRgb(hex), i * 3));
    gl.uniform3fv(loc("u_colors[0]"), colors);
    gl.uniform4f(loc("u_shape"), 1.46, 0.66, 0.21, 0.28);
    gl.uniform4f(loc("u_surface"), 2.18, 0.98, 0.0, 0.98);
    gl.uniform4f(loc("u_finish"), 6.27, 0.29, 0.009, 0.08);
    gl.uniform4f(loc("u_transform"), 287.0, 4.08, 0.03, 1.0);

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // phones draw fewer pixels: the backdrop is soft, so nobody sees the difference
    const coarse = window.matchMedia("(pointer: coarse)").matches;

    let width = 1;
    let height = 1;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2) * (coarse ? 0.6 : 1);
      width = Math.max(1, Math.round(window.innerWidth * dpr));
      height = Math.max(1, Math.round(window.innerHeight * dpr));
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    };
    resize();

    // cursor swirl: pointer in -1..1 canvas space (y up), eased so it never snaps
    const target = { x: 0, y: 0, presence: 0 };
    const eased = { x: 0, y: 0, presence: 0 };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      target.x = (e.clientX / window.innerWidth) * 2 - 1;
      target.y = 1 - (e.clientY / window.innerHeight) * 2;
      target.presence = 1;
    };
    const onLeave = () => {
      target.presence = 0;
    };

    let raf = 0;
    let last = performance.now();
    let seconds = 0;

    const draw = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      seconds += dt;
      const k = 1 - Math.exp(-dt * 6);
      eased.x += (target.x - eased.x) * k;
      eased.y += (target.y - eased.y) * k;
      eased.presence += (target.presence - eased.presence) * k;

      gl.uniform4f(uScene, width, height, seconds * -0.86, 4.0);
      gl.uniform4f(uSpace, 0.24, 0.1, eased.x, eased.y);
      gl.uniform4f(uCursor, eased.presence, 2.0, 0.52, 0.64);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const loop = (now: number) => {
      draw(now);
      raf = requestAnimationFrame(loop);
    };
    const stop = () => cancelAnimationFrame(raf);
    const start = () => {
      stop();
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };

    const onVisibility = () => (document.hidden ? stop() : start());
    const onResize = () => {
      resize();
      if (reduceMotion) draw(performance.now());
    };
    const onContextLost = (e: Event) => {
      e.preventDefault();
      stop();
    };

    window.addEventListener("resize", onResize);
    canvas.addEventListener("webglcontextlost", onContextLost);

    if (reduceMotion) {
      draw(performance.now()); // a single still frame
    } else {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
      document.addEventListener("visibilitychange", onVisibility);
      start();
    }

    return () => {
      stop();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buffer);
    };
  }, []);

  return (
    <div aria-hidden="true" data-sr-skip className="pointer-events-none fixed inset-0 z-0 bg-background">
      <canvas ref={canvasRef} className="h-full w-full" />
      {/* keeps the page near-black where text sits, and fades to the site background at the edges */}
      <div className="absolute inset-0 bg-black/45" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,hsl(var(--background))_100%)]" />
    </div>
  );
};

export default ShaderBackground;
