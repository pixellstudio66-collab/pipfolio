"use client";

import { useEffect, useRef } from "react";

// @ts-ignore
function Oscillator(e: any) {
  this.init(e || {});
}

Oscillator.prototype = {
  init: function (e: any) {
    // @ts-ignore
    this.phase = e.phase || 0;
    // @ts-ignore
    this.offset = e.offset || 0;
    // @ts-ignore
    this.frequency = e.frequency || 0.001;
    // @ts-ignore
    this.amplitude = e.amplitude || 1;
  },
  update: function () {
    // @ts-ignore
    this.phase += this.frequency;
    // @ts-ignore
    return this.offset + Math.sin(this.phase) * this.amplitude;
  },
};

function Node() {
  // @ts-ignore
  this.x = 0;
  // @ts-ignore
  this.y = 0;
  // @ts-ignore
  this.vy = 0;
  // @ts-ignore
  this.vx = 0;
}

interface CanvasTrailsProps {
  variant?: "rainbow" | "monochrome" | "gold";
}

export function CanvasTrails({ variant = "monochrome" }: CanvasTrailsProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const runningRef = useRef(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const E = {
      friction: 0.5,
      trails: 80,
      size: 50,
      dampening: 0.025,
      tension: 0.99,
    };

    const pos = { x: 0, y: 0 };
    let lines: any[] = [];
    // @ts-ignore
    const f = new Oscillator({
      phase: Math.random() * 2 * Math.PI,
      amplitude: 85,
      frequency: 0.0015,
      offset: variant === "gold" ? 45 : variant === "monochrome" ? 0 : 285,
    });

    function Line(e: any) {
      // @ts-ignore
      this.spring = e.spring + 0.1 * Math.random() - 0.05;
      // @ts-ignore
      this.friction = E.friction + 0.01 * Math.random() - 0.005;
      // @ts-ignore
      this.nodes = [];
      for (let n = 0; n < E.size; n++) {
        // @ts-ignore
        const t = new Node();
        t.x = pos.x;
        t.y = pos.y;
        // @ts-ignore
        this.nodes.push(t);
      }
    }

    Line.prototype = {
      update: function () {
        let e = this.spring;
        let t = this.nodes[0];
        t.vx += (pos.x - t.x) * e;
        t.vy += (pos.y - t.y) * e;
        for (let i = 0; i < this.nodes.length; i++) {
          t = this.nodes[i];
          if (i > 0) {
            const n = this.nodes[i - 1];
            t.vx += (n.x - t.x) * e;
            t.vy += (n.y - t.y) * e;
            t.vx += n.vx * E.dampening;
            t.vy += n.vy * E.dampening;
          }
          t.vx *= this.friction;
          t.vy *= this.friction;
          t.x += t.vx;
          t.y += t.vy;
          e *= E.tension;
        }
      },
      draw: function () {
        let n = this.nodes[0].x;
        let i = this.nodes[0].y;
        ctx!.beginPath();
        ctx!.moveTo(n, i);
        for (let a = 1; a < this.nodes.length - 2; a++) {
          const e = this.nodes[a];
          const t = this.nodes[a + 1];
          n = 0.5 * (e.x + t.x);
          i = 0.5 * (e.y + t.y);
          ctx!.quadraticCurveTo(e.x, e.y, n, i);
        }
        const e = this.nodes[this.nodes.length - 2];
        const t = this.nodes[this.nodes.length - 1];
        ctx!.quadraticCurveTo(e.x, e.y, t.x, t.y);
        ctx!.stroke();
        ctx!.closePath();
      },
    };

    function initLines() {
      lines = [];
      for (let e = 0; e < E.trails; e++) {
        // @ts-ignore
        lines.push(new Line({ spring: 0.45 + (e / E.trails) * 0.025 }));
      }
    }

    function handleMove(e: MouseEvent | TouchEvent) {
      if ("touches" in e && e.touches) {
        pos.x = e.touches[0].pageX;
        pos.y = e.touches[0].pageY;
      } else if ("clientX" in e) {
        pos.x = e.clientX;
        pos.y = e.clientY;
      }
    }

    function handleFirstMove(e: MouseEvent | TouchEvent) {
      document.removeEventListener("mousemove", handleFirstMove);
      document.removeEventListener("touchstart", handleFirstMove);
      document.addEventListener("mousemove", handleMove);
      document.addEventListener("touchmove", handleMove);
      document.addEventListener("touchstart", (e) => {
        if (e.touches.length === 1) {
          pos.x = e.touches[0].pageX;
          pos.y = e.touches[0].pageY;
        }
      });
      handleMove(e);
      initLines();
    }

    function resizeCanvas() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }

    function render() {
      if (!runningRef.current) return;

      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = "lighter";

      const hue = f.update();
      if (variant === "monochrome") {
        ctx.strokeStyle = `hsla(0, 0%, 50%, 0.03)`;
      } else if (variant === "gold") {
        ctx.strokeStyle = `hsla(${Math.round(hue)}, 80%, 50%, 0.025)`;
      } else {
        ctx.strokeStyle = `hsla(${Math.round(hue)}, 100%, 50%, 0.025)`;
      }
      ctx.lineWidth = 10;

      for (let t = 0; t < E.trails; t++) {
        const line = lines[t];
        if (line) {
          line.update();
          line.draw();
        }
      }

      window.requestAnimationFrame(render);
    }

    // Initialize
    resizeCanvas();
    pos.x = window.innerWidth / 2;
    pos.y = window.innerHeight / 2;
    initLines();

    document.addEventListener("mousemove", handleFirstMove);
    document.addEventListener("touchstart", handleFirstMove);
    window.addEventListener("resize", resizeCanvas);

    render();

    return () => {
      runningRef.current = false;
      document.removeEventListener("mousemove", handleFirstMove);
      document.removeEventListener("mousemove", handleMove);
      document.removeEventListener("touchstart", handleFirstMove);
      document.removeEventListener("touchmove", handleMove);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, [variant]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full"
      style={{ background: "hsl(0, 0%, 2%)" }}
    />
  );
}
