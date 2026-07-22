"use client";

import React from "react";

import { motion } from "motion/react";

export interface Testimonial {
  text: string;
  image: string;
  name: string;
  role: string;
}

export function TestimonialsColumn(props: { className?: string; testimonials: Testimonial[]; duration?: number }) {
  return (
    <div className={props.className}>
      <motion.div
        animate={{ translateY: "-50%" }}
        transition={{ duration: props.duration || 10, repeat: Infinity, ease: "linear", repeatType: "loop" }}
        className="flex flex-col gap-6 pb-6"
      >
        {[...new Array(2).fill(0)].map((_, index) => (
          <React.Fragment key={index}>
            {props.testimonials.map(({ text, image, name, role }, i) => (
              <div className="w-full max-w-xs rounded-3xl border border-black/10 bg-white p-8 shadow-lg shadow-black/5" key={i}>
                <div className="text-black/80 text-sm leading-relaxed">{text}</div>
                <div className="mt-5 flex items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img width={40} height={40} src={image} alt={name} className="h-10 w-10 rounded-full" />
                  <div className="flex flex-col">
                    <div className="font-medium leading-5 tracking-tight text-black">{name}</div>
                    <div className="leading-5 tracking-tight text-black/60">{role}</div>
                  </div>
                </div>
              </div>
            ))}
          </React.Fragment>
        ))}
      </motion.div>
    </div>
  );
}
