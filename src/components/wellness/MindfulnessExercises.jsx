const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Brain, Wind, Leaf, Heart, BookOpen, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

export default function MindfulnessExercises() {
  const queryClient = useQueryClient();

  const exercises = [
    {
      type: 'breathing',
      icon: Wind,
      title: '4-7-8 Breathing',
      description: 'Breathe in for 4, hold for 7, exhale for 8',
      duration: 5,
      color: 'from-blue-500 to-cyan-500'
    },
    {
      type: 'meditation',
      icon: Brain,
      title: 'Guided Meditation',
      description: 'Calm your mind with guided meditation',
      duration: 10,
      color: 'from-purple-500 to-pink-500'
    },
    {
      type: 'body_scan',
      icon: Sparkles,
      title: 'Body Scan',
      description: 'Progressive relaxation from head to toe',
      duration: 15,
      color: 'from-green-500 to-emerald-500'
    },
    {
      type: 'gratitude',
      icon: Heart,
      title: 'Gratitude Practice',
      description: 'Reflect on things you\'re grateful for',
      duration: 5,
      color: 'from-red-500 to-rose-500'
    }
  ];

  const completeMutation = useMutation({
    mutationFn: (data) => db.entities.MindfulnessExercise.create({
      ...data,
      date_completed: new Date().toISOString()
    }),
    onSuccess: () => {
      queryClient.invalidateQueries(['mindfulness-exercises']);
      toast.success('Exercise completed! 🌟');
    },
  });

  const handleComplete = (exercise) => {
    completeMutation.mutate({
      exercise_type: exercise.type,
      duration_minutes: exercise.duration,
      guided: true
    });
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">Mindfulness Exercises</h2>
      <div className="grid md:grid-cols-2 gap-4">
        {exercises.map((exercise) => {
          const Icon = exercise.icon;
          return (
            <Card key={exercise.type} className={`p-6 bg-gradient-to-br ${exercise.color} text-white`}>
              <Icon className="w-10 h-10 mb-3" />
              <h3 className="text-lg font-bold mb-2">{exercise.title}</h3>
              <p className="text-sm mb-4 opacity-90">{exercise.description}</p>
              <div className="flex items-center justify-between">
                <span className="text-sm">{exercise.duration} minutes</span>
                <Button
                  onClick={() => handleComplete(exercise)}
                  className="bg-white/20 hover:bg-white/30 text-white border-none"
                >
                  Start Exercise
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}