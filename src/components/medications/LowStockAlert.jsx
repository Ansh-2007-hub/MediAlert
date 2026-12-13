import React from 'react';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle, ShoppingCart } from "lucide-react";

export default function LowStockAlert({ medication, onAddToList }) {
  return (
    <Card className="p-4 bg-yellow-50 border-yellow-200">
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5" />
        <div className="flex-1">
          <h4 className="font-semibold text-gray-900">{medication.name} is running low</h4>
          <p className="text-sm text-gray-600 mt-1">
            Only {medication.quantity} {medication.quantity === 1 ? 'pill' : 'pills'} remaining
          </p>
          <div className="flex gap-2 mt-3">
            <Button
              size="sm"
              onClick={() => onAddToList(medication)}
              className="bg-yellow-600 hover:bg-yellow-700 text-white"
            >
              <ShoppingCart className="w-4 h-4 mr-1" />
              Add to Shopping List
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}