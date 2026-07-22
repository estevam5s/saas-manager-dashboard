/* eslint-disable @typescript-eslint/ban-ts-comment */
"use client";

import { Fragment } from "react";

import type { HTMLMotionProps } from "motion/react";
import * as motion from "motion/react-m";

// Anima por PALAVRA (cada palavra é inline-block e não quebra no meio; só quebra nos espaços).
export default function TextBlurEffect({ children, ...props }: { children: string } & HTMLMotionProps<"span">) {
  const words = children.split(" ");
  return words.map((word, i) => (
    <Fragment key={i}>
      <motion.span
        style={{ display: "inline-block", whiteSpace: "pre" }}
        initial={{ opacity: 0, filter: "Blur(32px)", scale: 0.9, y: 20 }}
        animate={{ opacity: 1, filter: "Blur(0)", scale: 1, y: 0 }}
        transition={{ delay: i * 0.08, ease: [1, 0, 0, 1], duration: 0.7 }}
        {...props}
      >
        {word}
      </motion.span>
      {i < words.length - 1 ? " " : ""}
    </Fragment>
  ));
}
