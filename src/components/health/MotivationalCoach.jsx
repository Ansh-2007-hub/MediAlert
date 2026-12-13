import React, { useState, useEffect } from 'react';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, TrendingUp, Target, Award } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function MotivationalCoach({ adherenceRate, streak, recentTrend }) {
  const [message, setMessage] = useState(null);
  const [challenge, setChallenge] = useState(null);

  useEffect(() => {
    generateMessage();
  }, [adherenceRate, streak]);

  const generateMessage = () => {
    if (adherenceRate >= 95) {
      setMessage({
        type: 'excellent',
        title: 'Outstanding Performance! 🌟',
        text: 'You\'re crushing it! Your dedication to your health is truly inspiring.',
        color: 'from-green-500 to-emerald-600'
      });
    } else if (adherenceRate >= 80) {
      setMessage({
        type: 'good',
        title: 'Great Job! 💪',
        text: 'You\'re doing really well! Keep up the excellent work.',
        color: 'from-blue-500 to-cyan-600'
      });
    } else if (adherenceRate >= 60) {
      setMessage({
        type: 'improving',
        title: 'You\'re Making Progress 📈',
        text: 'Every step forward counts. Let\'s build on this momentum!',
        color: 'from-yellow-500 to-orange-600'
      });
    } else {
      setMessage({
        type: 'support',
        title: 'Let\'s Get Back on Track 🎯',
        text: 'Don\'t worry, we all have tough days. Tomorrow is a fresh start!',
        color: 'from-red-500 to-pink-600'
      });
    }

    // Generate challenge
    if (streak < 7) {
      setChallenge({ text: '🎯 Challenge: Reach a 7-day streak!', target: 7 });
    } else if (streak < 30) {
      setChallenge({ text: '🎯 Challenge: Achieve 30-day streak!', target: 30 });
    } else {
      setChallenge({ text: '🎯 Challenge: Keep your amazing streak going!', target: null });
    }
  };

  if (!message) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
      >
        <Card className={`p-6 bg-gradient-to-r ${message.color} text-white`}>
          <div className="flex items-start gap-4">
            <Sparkles className="w-8 h-8 flex-shrink-0" />
            <div className="flex-1">
              <h3 className="text-xl font-bold mb-2">{message.title}</h3>
              <p className="text-white/90 mb-3">{message.text}</p>
              {challenge && (
                <div className="bg-white/20 rounded-lg p-3 backdrop-blur-sm">
                  <p className="font-semibold">{challenge.text}</p>
                  {challenge.target && (
                    <p className="text-sm text-white/80 mt-1">
                      {challenge.target - streak} days to go!
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </Card>
      </motion.div>
    </AnimatePresence>
  );
}