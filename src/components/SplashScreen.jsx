import React from 'react';
import { motion } from 'framer-motion';
import { Pill } from 'lucide-react';

export default function SplashScreen() {
  return (
    <div className="fixed inset-0 bg-gradient-to-br from-pink-400 via-purple-500 to-indigo-600 flex items-center justify-center z-50">
      {/* Animated stars */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-white rounded-full"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
            animate={{
              opacity: [0.2, 1, 0.2],
              scale: [0.8, 1.2, 0.8],
            }}
            transition={{
              duration: 2 + Math.random() * 2,
              repeat: Infinity,
              delay: Math.random() * 2,
            }}
          />
        ))}
      </div>

      {/* Floating emojis */}
      <motion.div
        className="absolute text-4xl"
        style={{ left: '15%', top: '20%' }}
        animate={{ y: [-10, 10, -10] }}
        transition={{ duration: 3, repeat: Infinity }}
      >
        ⭐
      </motion.div>
      <motion.div
        className="absolute text-3xl"
        style={{ right: '20%', top: '30%' }}
        animate={{ y: [10, -10, 10] }}
        transition={{ duration: 2.5, repeat: Infinity }}
      >
        🩺
      </motion.div>
      <motion.div
        className="absolute text-3xl"
        style={{ left: '25%', bottom: '25%' }}
        animate={{ y: [-15, 15, -15] }}
        transition={{ duration: 3.5, repeat: Infinity }}
      >
        ❤️
      </motion.div>

      {/* Logo and branding */}
      <div className="relative text-center">
        <motion.div
          className="bg-white rounded-full p-8 mb-6 mx-auto w-32 h-32 flex items-center justify-center shadow-2xl"
          animate={{ rotate: 360 }}
          transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
        >
          <Pill className="w-16 h-16 text-purple-600" />
        </motion.div>
        
        <motion.h1
          className="text-6xl font-bold text-white mb-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          MediAlert
        </motion.h1>
        
        <motion.p
          className="text-2xl text-white/90 mb-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.8 }}
        >
          Your Health, Your Way ✨
        </motion.p>
        
        <motion.div
          className="flex gap-2 justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.8 }}
        >
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="w-3 h-3 bg-white rounded-full"
              animate={{ scale: [1, 1.5, 1] }}
              transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
            />
          ))}
        </motion.div>
      </div>
    </div>
  );
}