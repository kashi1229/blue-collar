'use client';

import { motion } from 'framer-motion';

export default function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white dark:bg-neutral-950">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center gap-4"
      >
        <div className="h-12 w-12 rounded-full border-4 border-neutral-200 dark:border-neutral-800 border-t-brand-500 animate-spin" />
        <p className="text-sm text-neutral-500 animate-pulse">Loading...</p>
      </motion.div>
    </div>
  );
}
