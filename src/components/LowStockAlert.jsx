const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React from 'react';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AlertTriangle, ShoppingCart, X } from "lucide-react";

import { Link } from 'react-router-dom';
import { createPageUrl } from '../utils';

export default function LowStockAlert({ medications, onDismiss }) {
  const lowStockMeds = medications.filter(m => m.quantity && m.quantity < 5);

  const handleAddToShoppingList = async (med) => {
    await db.entities.ShoppingList.create({
      medication_name: med.name,
      quantity_needed: 30,
      is_purchased: false
    });
  };

  if (lowStockMeds.length === 0) return null;

  return (
    <Card className="bg-yellow-50 border-2 border-yellow-400 p-4 mb-6">
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-6 h-6 text-yellow-600 mt-1 flex-shrink-0" />
        <div className="flex-1">
          <h3 className="font-semibold text-yellow-900 mb-2">Low Stock Alert</h3>
          <p className="text-sm text-yellow-800 mb-3">
            The following medications are running low:
          </p>
          <div className="space-y-2">
            {lowStockMeds.map((med) => (
              <div key={med.id} className="flex items-center justify-between bg-white rounded-lg p-3">
                <div>
                  <div className="font-semibold">{med.name}</div>
                  <div className="text-sm text-gray-600">{med.quantity} doses remaining</div>
                </div>
                <Button
                  size="sm"
                  onClick={() => handleAddToShoppingList(med)}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <ShoppingCart className="w-4 h-4 mr-1" />
                  Add to List
                </Button>
              </div>
            ))}
          </div>
          <Link to={createPageUrl('ShoppingList')}>
            <Button variant="link" className="text-blue-600 mt-2 p-0">
              View Shopping List →
            </Button>
          </Link>
        </div>
        <Button variant="ghost" size="icon" onClick={onDismiss}>
          <X className="w-4 h-4" />
        </Button>
      </div>
    </Card>
  );
}