const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useRef, useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Bell, X, Pill, ShoppingCart } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import SmartSnoozeModal from '../notifications/SmartSnoozeModal';

export default function MedicationAlert({ medication, onDismiss, onSnooze }) {
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showSnoozeModal, setShowSnoozeModal] = useState(false);

  useEffect(() => {
    // Play alarm sound with user interaction fallback for mobile
    const playAlarmSound = () => {
      if (!audioRef.current) {
        audioRef.current = new Audio('https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg');
        audioRef.current.loop = true;
        audioRef.current.volume = 1.0;
      }
      
      const playPromise = audioRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          // Mobile requires user interaction - show prominent button
          setIsPlaying(false);
        });
      }
    };

    const notifyFamilyMembers = async () => {
      try {
        const familyMembers = await db.entities.FamilyMember.list();
        const user = await db.auth.me();
        
        // Send notification to all family members
        for (const member of familyMembers) {
          await db.integrations.Core.SendEmail({
            to: member.mobile_number,
            subject: `Medication Reminder for ${user.full_name}`,
            body: `
Hello ${member.name},

This is a reminder that it's time for ${user.full_name} to take their medication:

Medication: ${medication.name}
Dosage: ${medication.dosage || 'As prescribed'}
Time: ${new Date().toLocaleTimeString()}

Please check in with ${user.full_name} to ensure they take their medication.

MediAlert Family Support
            `
          });
        }
      } catch (error) {
        console.log('Family notification error:', error);
      }
    };

    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    // Show browser notification
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('MediAlert - Time for Medication!', {
        body: `${medication.name} - ${medication.dosage || 'Take as prescribed'}`,
        icon: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/691ef571297464d9108f4588/8f6112890_logo.png',
        tag: medication.id,
        requireInteraction: true
      });
    }

    // Notify family members
    notifyFamilyMembers();

    // Play alarm sound
    playAlarmSound();

    return () => {
      stopAlarm();
      if ('vibrate' in navigator) {
        navigator.vibrate(0); // Stop vibration
      }
    };
  }, [medication]);

  const enableSound = () => {
    if (audioRef.current) {
      audioRef.current.play().then(() => setIsPlaying(true));
    }
  };

  const stopAlarm = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
  };

  const handleDismiss = (e) => {
    e?.preventDefault();
    e?.stopPropagation();
    stopAlarm();
    if ('vibrate' in navigator) {
      navigator.vibrate(0);
    }
    onDismiss();
  };

  const handleSnooze = (e) => {
    e?.preventDefault();
    e?.stopPropagation();
    setShowSnoozeModal(true);
  };

  const handleSnoozeSelect = (minutes) => {
    stopAlarm();
    if ('vibrate' in navigator) {
      navigator.vibrate(0);
    }
    setShowSnoozeModal(false);
    onSnooze(minutes);
  };

  const handleAddToShoppingList = async () => {
    await db.entities.ShoppingList.create({
      medication_name: medication.name,
      quantity_needed: 30,
      is_purchased: false
    });
    handleDismiss();
  };

  return (
    <>
      {showSnoozeModal && (
        <SmartSnoozeModal
          medication={medication}
          onSelect={handleSnoozeSelect}
          onCancel={() => setShowSnoozeModal(false)}
        />
      )}
      
      <motion.div
        initial={{ opacity: 0, y: -50 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -50 }}
        className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-md px-4"
      >
      <Card className="bg-gradient-to-r from-red-500 to-pink-500 text-white shadow-2xl border-none">
        {!isPlaying && (
          <div className="bg-yellow-400 text-yellow-900 p-2 text-center text-sm font-semibold">
            <button onClick={enableSound} className="underline">Tap to enable alarm sound</button>
          </div>
        )}
        <div className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="bg-white/20 p-3 rounded-full animate-pulse">
                <Bell className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-bold">Medication Reminder</h3>
                <p className="text-sm text-white/90">Time to take your medicine</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleDismiss}
              className="text-white hover:bg-white/20"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>

          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 mb-4">
            <div className="flex items-center gap-3 mb-2">
              <Pill className="w-5 h-5" />
              <h4 className="text-lg font-semibold">{medication.name}</h4>
            </div>
            {medication.dosage && (
              <p className="text-white/90 mb-1">Dosage: {medication.dosage}</p>
            )}
            {medication.instructions && (
              <p className="text-sm text-white/80">{medication.instructions}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button
              onClick={handleSnooze}
              className="bg-white/20 hover:bg-white/30 text-white border-none"
            >
              ⏰ Snooze
            </Button>
            <Button
              onClick={handleDismiss}
              className="bg-white text-green-600 hover:bg-white/90 font-semibold"
            >
              ✓ Taken
            </Button>
            {medication.quantity && medication.quantity < 10 && (
              <Button
                onClick={handleAddToShoppingList}
                variant="ghost"
                size="sm"
                className="col-span-2 text-white hover:bg-white/10 border border-white/30"
              >
                <ShoppingCart className="w-4 h-4 mr-2" />
                Add to Shopping List
              </Button>
            )}
          </div>
        </div>
      </Card>
    </motion.div>
    </>
  );
}