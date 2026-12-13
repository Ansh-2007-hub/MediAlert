import React from 'react';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { X, CheckCircle, Clock, ShoppingCart, Brain } from 'lucide-react';
import { motion } from 'framer-motion';

export default function ActionableNotification({ type, data, onAction, onDismiss }) {
  const getConfig = () => {
    switch (type) {
      case 'medication':
        return {
          title: 'Time for Medication',
          message: `${data.name} - ${data.dosage}`,
          icon: '💊',
          color: 'from-red-500 to-pink-500',
          actions: [
            { label: 'Taken', icon: CheckCircle, action: 'taken', className: 'bg-green-600 hover:bg-green-700' },
            { label: 'Snooze', icon: Clock, action: 'snooze', className: 'bg-blue-600 hover:bg-blue-700' },
            { label: 'Low Stock?', icon: ShoppingCart, action: 'add-to-list', className: 'bg-orange-600 hover:bg-orange-700' }
          ]
        };
      case 'low-stock':
        return {
          title: 'Low Stock Alert',
          message: `${data.name} - Only ${data.quantity} left`,
          icon: '⚠️',
          color: 'from-orange-500 to-amber-500',
          actions: [
            { label: 'Add to Shopping List', icon: ShoppingCart, action: 'add-to-list', className: 'bg-blue-600 hover:bg-blue-700' },
            { label: 'Request Refill', icon: Clock, action: 'refill', className: 'bg-green-600 hover:bg-green-700' }
          ]
        };
      case 'ai-insight':
        return {
          title: 'New Health Insight',
          message: 'Your AI coach has new recommendations',
          icon: '🤖',
          color: 'from-purple-500 to-indigo-500',
          actions: [
            { label: 'View Insights', icon: Brain, action: 'view-insights', className: 'bg-purple-600 hover:bg-purple-700' }
          ]
        };
      case 'test-reminder':
        return {
          title: 'Medical Test Reminder',
          message: `${data.test_name} scheduled for ${new Date(data.date).toLocaleDateString()}`,
          icon: '🔬',
          color: 'from-teal-500 to-cyan-500',
          actions: [
            { label: 'Got it', icon: CheckCircle, action: 'dismiss', className: 'bg-teal-600 hover:bg-teal-700' }
          ]
        };
      default:
        return null;
    }
  };

  const config = getConfig();
  if (!config) return null;

  return (
    <motion.div
      initial={{ opacity: 0, x: 300 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 300 }}
      className="fixed top-20 right-4 z-50 w-full max-w-md"
    >
      <Card className={`bg-gradient-to-r ${config.color} text-white shadow-2xl`}>
        <div className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-3">
              <span className="text-3xl">{config.icon}</span>
              <div>
                <h3 className="font-bold text-lg">{config.title}</h3>
                <p className="text-white/90 text-sm">{config.message}</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onDismiss}
              className="text-white hover:bg-white/20"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
          
          <div className="flex flex-wrap gap-2">
            {config.actions.map((action, idx) => {
              const Icon = action.icon;
              return (
                <Button
                  key={idx}
                  size="sm"
                  onClick={() => onAction(action.action)}
                  className={`${action.className} text-white flex-1`}
                >
                  <Icon className="w-4 h-4 mr-1" />
                  {action.label}
                </Button>
              );
            })}
          </div>
        </div>
      </Card>
    </motion.div>
  );
}