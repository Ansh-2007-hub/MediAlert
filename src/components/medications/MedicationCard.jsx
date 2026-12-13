import React from 'react';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Pill, Clock, Edit2, Trash2, Bell, BellOff } from "lucide-react";
import { motion } from "framer-motion";

export default function MedicationCard({ medication, onEdit, onDelete, onToggle }) {
  const allTimes = [medication.time, ...(medication.additional_times || [])].filter(Boolean);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
    >
      <Card className="overflow-hidden hover:shadow-lg transition-shadow">
        <div className="h-2" style={{ backgroundColor: medication.color }} />
        <div className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-3">
              <div 
                className="p-2 rounded-lg"
                style={{ backgroundColor: `${medication.color}20` }}
              >
                <Pill className="w-5 h-5" style={{ color: medication.color }} />
              </div>
              <div>
                <h3 className="font-semibold text-lg">{medication.name}</h3>
                {medication.dosage && (
                  <p className="text-sm text-gray-600">{medication.dosage}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={medication.is_active}
                onCheckedChange={(checked) => onToggle(medication.id, checked)}
              />
              {medication.is_active ? (
                <Bell className="w-4 h-4 text-green-600" />
              ) : (
                <BellOff className="w-4 h-4 text-gray-400" />
              )}
            </div>
          </div>

          <div className="space-y-2 mb-4">
            <div className="flex items-center gap-2 text-sm">
              <Clock className="w-4 h-4 text-gray-500" />
              <div className="flex flex-wrap gap-2">
                {allTimes.map((time, index) => (
                  <span key={index} className="bg-gray-100 px-2 py-1 rounded">
                    {time}
                  </span>
                ))}
              </div>
            </div>
            <p className="text-sm text-gray-600 capitalize">
              {medication.frequency?.replace(/_/g, ' ')}
            </p>
            {medication.instructions && (
              <p className="text-sm text-gray-700 italic">{medication.instructions}</p>
            )}
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onEdit(medication)}
              className="flex-1"
            >
              <Edit2 className="w-4 h-4 mr-1" />
              Edit
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onDelete(medication.id)}
              className="flex-1 text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              <Trash2 className="w-4 h-4 mr-1" />
              Delete
            </Button>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}