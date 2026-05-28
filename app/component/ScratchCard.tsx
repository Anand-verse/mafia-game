"use client";

import { useRef, useEffect } from "react";

export default function ScratchCard({ role }: { role: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // 1. Paint the "Scratch off" cover
    ctx.fillStyle = "#4B5563"; // Tailwind gray-600
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Add instructions text on top of the paint
    ctx.font = "bold 20px sans-serif";
    ctx.fillStyle = "#9CA3AF";
    ctx.textAlign = "center";
    ctx.fillText("SCRATCH HERE", canvas.width / 2, canvas.height / 2 + 7);

    let isDrawing = false;

    // 2. The function that acts like an eraser
    const scratch = (x: number, y: number) => {
      ctx.globalCompositeOperation = "destination-out"; // This makes the brush ERASE instead of paint
      ctx.beginPath();
      ctx.arc(x, y, 25, 0, Math.PI * 2); // 25 is the brush size
      ctx.fill();
    };

    // Calculate exact touch/mouse coordinates relative to the canvas
    const getMousePos = (e: any) => {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return { x: clientX - rect.left, y: clientY - rect.top };
    };

    const handleDown = (e: any) => {
      isDrawing = true;
      const pos = getMousePos(e);
      scratch(pos.x, pos.y);
    };
    const handleMove = (e: any) => {
      if (!isDrawing) return;
      e.preventDefault(); // Stop the phone screen from scrolling while scratching
      const pos = getMousePos(e);
      scratch(pos.x, pos.y);
    };
    const handleUp = () => { isDrawing = false; };

    // Attach event listeners for both Mouse and Touch
    canvas.addEventListener("mousedown", handleDown);
    canvas.addEventListener("mousemove", handleMove, { passive: false });
    window.addEventListener("mouseup", handleUp);
    
    canvas.addEventListener("touchstart", handleDown, { passive: false });
    canvas.addEventListener("touchmove", handleMove, { passive: false });
    window.addEventListener("touchend", handleUp);

    return () => {
      canvas.removeEventListener("mousedown", handleDown);
      canvas.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
      canvas.removeEventListener("touchstart", handleDown);
      canvas.removeEventListener("touchmove", handleMove);
      window.removeEventListener("touchend", handleUp);
    };
  }, []);

  // The role underneath is styled based on whether they are Mafia or Citizen
  const isMafia = role === "mafia";

  return (
    <div className="relative mx-auto mt-8 w-72 h-40 select-none overflow-hidden rounded-[1.75rem] shadow-[0_30px_90px_-40px_rgba(0,0,0,0.45)]">
      {/* THE SECRET LAYER (Underneath) */}
      <div className="absolute inset-0 flex flex-col items-center justify-center rounded-[1.75rem] border-4 border-slate-700 bg-gradient-to-br from-slate-800 to-slate-900">
        <span className="text-sm font-bold uppercase tracking-[0.3em] text-slate-400 mb-1">You are</span>
        <span className={`text-4xl font-extrabold uppercase tracking-[0.35em] ${isMafia ? 'text-rose-500' : 'text-sky-400'}`}>
          {role}
        </span>
      </div>
      
      {/* THE SCRATCH LAYER (On Top) */}
      <canvas
        ref={canvasRef}
        width={288} // Matches w-72 (72 * 4px)
        height={160} // Matches h-40 (40 * 4px)
        className="absolute inset-0 z-10 cursor-pointer rounded-[1.75rem] touch-none"
      />
    </div>
  );
}