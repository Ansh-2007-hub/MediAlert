import React, { useState } from 'react';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Watch, Activity, Heart, CheckCircle } from 'lucide-react';

export default function WearableConnect() {
  const [connected, setConnected] = useState({
    fitbit: false,
    apple: false,
    google: false
  });

  const handleConnect = (service) => {
    // Note: Actual API integration requires backend functions
    alert(`To connect ${service}, backend functions need to be enabled in your app settings. This will allow OAuth authentication and data syncing.`);
  };

  const services = [
    { 
      id: 'fitbit', 
      name: 'Fitbit', 
      icon: Activity, 
      color: 'from-teal-500 to-cyan-500',
      description: 'Sync steps, heart rate, sleep, and active minutes'
    },
    { 
      id: 'apple', 
      name: 'Apple Health', 
      icon: Heart, 
      color: 'from-red-500 to-pink-500',
      description: 'Import health data from Apple Health app'
    },
    {