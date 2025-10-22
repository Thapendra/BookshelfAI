"use client";
import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

interface AnimatedShapeProps {
  type: "semicircle" | "rectangle" | "oval";
  color: string;
  position: { top?: string; bottom?: string; left?: string; right?: string };
  size?: { width: number; height: number };
  zIndex?: number;
  face?: {
    eyes?: { outerClassName?: string; innerClassName?: string; gapClassName?: string };
    mouth?: { normalClassName?: string };
  };
  mouseX: any;
  mouseY: any;
}

function AnimatedShape({ type, color, position, size, zIndex, face, mouseX, mouseY }: AnimatedShapeProps) {
  const shapeRef = useRef<HTMLDivElement>(null);
  const [eyePosition, setEyePosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const unsub = mouseX.on("change", (latestX: number) => {
      const latestY = mouseY.get();
      if (!shapeRef.current) return;
      const rect = shapeRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = latestX - cx;
      const dy = latestY - cy;
      const angle = Math.atan2(dy, dx);
      const dist = Math.min(Math.sqrt(dx * dx + dy * dy) / 200, 1);
      setEyePosition({ x: Math.cos(angle) * dist * 6, y: Math.sin(angle) * dist * 6 });
    });
    return () => unsub();
  }, [mouseX, mouseY]);

  const shapeClasses = {
    semicircle: "w-32 h-32 rounded-t-full",
    rectangle: "w-28 h-36",
    oval: "w-36 h-28 rounded-full",
  } as const;

  return (
    <motion.div
      ref={shapeRef}
      className={`absolute ${color} ${shapeClasses[type]} flex flex-col items-center justify-center`}
      style={{ ...position, ...(size ? { width: size.width, height: size.height } : {}), ...(zIndex !== undefined ? { zIndex } : {}) }}
      initial={{ scale: 0, rotate: -180 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={{ type: "spring", duration: 1, delay: Math.random() * 0.5 }}
    >
      <div className={`flex ${face?.eyes?.gapClassName ?? "gap-3"} mb-2`}>
        <motion.div className={face?.eyes?.outerClassName ?? "w-3 h-3 bg-white rounded-full flex items-center justify-center"}>
          <motion.div className={face?.eyes?.innerClassName ?? "w-1.5 h-1.5 bg-black rounded-full"} animate={{ x: eyePosition.x, y: eyePosition.y }} transition={{ type: "spring", damping: 20, stiffness: 300 }} />
        </motion.div>
        <motion.div className={face?.eyes?.outerClassName ?? "w-3 h-3 bg-white rounded-full flex items-center justify-center"}>
          <motion.div className={face?.eyes?.innerClassName ?? "w-1.5 h-1.5 bg-black rounded-full"} animate={{ x: eyePosition.x, y: eyePosition.y }} transition={{ type: "spring", damping: 20, stiffness: 300 }} />
        </motion.div>
      </div>
      {face?.mouth?.normalClassName && <div className={face.mouth.normalClassName} />}
    </motion.div>
  );
}

export default function LoginLeftAnimation() {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springConfig = { damping: 25, stiffness: 150 };
  const smoothMouseX = useSpring(mouseX, springConfig);
  const smoothMouseY = useSpring(mouseY, springConfig);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
    };
    window.addEventListener("mousemove", handler);
    return () => window.removeEventListener("mousemove", handler);
  }, [mouseX, mouseY]);

  return (
    <div className="hidden lg:flex lg:w-full items-center justify-center p-12 relative overflow-hidden bg-muted/40 h-full">
      <div className="relative w-full max-w-md h-96">
        <AnimatedShape
          type="semicircle"
          face={{ eyes: { outerClassName: "w-3 h-3 bg-transparent rounded-full flex items-center justify-center", innerClassName: "w-2 h-2 bg-black rounded-full" }, mouth: { normalClassName: "w-8 h-3 bg-black rounded-t-full" } }}
          color="bg-orange-500"
          position={{ bottom: "0%", left: "6%" }}
          size={{ width: 260, height: 130 }}
          zIndex={40}
          mouseX={smoothMouseX}
          mouseY={smoothMouseY}
        />
        <AnimatedShape
          type="rectangle"
          face={{ eyes: { outerClassName: "w-2.5 h-2.5 bg-white rounded-full flex items-center justify-center", innerClassName: "w-1 h-1 bg-black rounded-full" }, mouth: { normalClassName: "w-2 h-2 bg-black rounded-full" } }}
          color="bg-purple-500"
          position={{ bottom: "14%", left: "24%" }}
          size={{ width: 140, height: 260 }}
          zIndex={10}
          mouseX={smoothMouseX}
          mouseY={smoothMouseY}
        />
        <AnimatedShape
          type="rectangle"
          color="bg-black"
          position={{ bottom: "16%", left: "47%" }}
          size={{ width: 110, height: 180 }}
          zIndex={30}
          face={{ eyes: { outerClassName: "w-4 h-4 bg-white rounded-full flex items-center justify-center", innerClassName: "w-2 h-2 bg-black rounded-full" } }}
          mouseX={smoothMouseX}
          mouseY={smoothMouseY}
        />
        <AnimatedShape
          type="semicircle"
          color="bg-yellow-400"
          position={{ bottom: "0%", right: "8%" }}
          size={{ width: 120, height: 200 }}
          zIndex={35}
          face={{ eyes: { gapClassName: "gap-0 -space-x-3", outerClassName: "w-4 h-4 bg-white rounded-full flex items-center justify-center", innerClassName: "w-2 h-2 bg-black rounded-full" }, mouth: { normalClassName: "absolute right-3 bottom-4 w-12 h-1 bg-black rounded-none" } }}
          mouseX={smoothMouseX}
          mouseY={smoothMouseY}
        />
      </div>
    </div>
  );
}
