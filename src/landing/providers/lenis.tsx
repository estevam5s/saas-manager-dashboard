"use client";

import { ReactLenis } from "lenis/react";
import { domAnimation, LazyMotion } from "motion/react";

import BlurEffect from "@/landing/components/blur-effect";
import FollowCursor from "@/landing/components/followCursor";

export default function LenisProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domAnimation}>
      <ReactLenis root options={{ duration: 1.3, anchors: { offset: -88 } }}>
        <BlurEffect />
        <FollowCursor />
        {children}
      </ReactLenis>
    </LazyMotion>
  );
}
