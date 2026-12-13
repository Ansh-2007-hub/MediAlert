const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState, useEffect } from 'react';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Plus, ScanLine } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import MedicationCard from '../components/medications/MedicationCard';
import AddMedicationForm from '../components/medications/AddMedicationForm';
import QRScanner from '../components/medications/QRScanner';

export default function Medications() {
  const [showForm, setShowForm] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [editingMed, setEditingMed] = useState(null);
  const queryClient = useQueryClient();

  const { data: medications = [], isLoading } = useQuery({
    queryKey: ['medications'],
    queryFn: () => db.entities.Medication.list('-created_date'),
  });

  const createMutation = useMutation({
    mutationFn: (data) => db.entities.Medication.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['medications']);
      setShowForm(false);
      setEditingMed(null);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => db.entities.Medication.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['medications']);
      setShowForm(false);
      setEditingMed(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => db.entities.Medication.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['medications']);
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, is_active }) => db.entities.Medication.update(id, { is_active }),
    onSuccess: () => {
      queryClient.invalidateQueries(['medications']);
    },
  });

  const handleSubmit = (data) => {
    if (editingMed) {
      updateMutation.mutate({ id: editingMed.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (med) => {
    setEditingMed(med);
    setShowForm(true);
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingMed(null);
  };

  const handleMedicationScanned = (data) => {
    setShowScanner(false);
    setEditingMed(null);
    setShowForm(true);
    
    // Pre-fill form with scanned data
    setTimeout(() => {
      setEditingMed({
        name: data.name || '',
        dosage: data.dosage || '',
        instructions: data.instructions || data.additional_info || '',
        time: '09:00',
        frequency: 'daily',
        is_active: true,
        color: '#3b82f6'
      });
    }, 100);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 to-blue-50 p-6">
          {showScanner && (
            <QRScanner
              onClose={() => setShowScanner(false)}
              onMedicationScanned={handleMedicationScanned}
            />
          )}

          <div className="max-w-6xl mx-auto">
            <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Medications</h1>
            <p className="text-gray-600 mt-1">Manage your medication schedule</p>
          </div>
          {!showForm && !showScanner && (
            <div className="flex gap-2">
              <Button
                onClick={() => setShowScanner(true)}
                className="bg-indigo-600 hover:bg-indigo-700"
              >
                <ScanLine className="w-5 h-5 mr-2" />
                Scan Medicine
              </Button>
              <Button
                onClick={() => setShowForm(true)}
                className="bg-cyan-500 hover:bg-cyan-600"
              >
                <Plus className="w-5 h-5 mr-2" />
                Add Manually
              </Button>
            </div>
          )}
        </div>

        <AnimatePresence mode="wait">
          {showForm && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-8"
            >
              <AddMedicationForm
                medication={editingMed}
                onSubmit={handleSubmit}
                onCancel={handleCancel}
                existingMedications={medications.filter(m => m.id !== editingMed?.id)}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading medications...</p>
          </div>
        ) : medications.length === 0 ? (
          <div className="text-center py-12">
            <div className="bg-white rounded-lg p-8 shadow-md max-w-md mx-auto">
              <div className="w-16 h-16 bg-cyan-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Plus className="w-8 h-8 text-cyan-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">No medications yet</h3>
              <p className="text-gray-600 mb-6">
                Start by adding your first medication to set up reminders
              </p>
              <Button
                onClick={() => setShowForm(true)}
                className="bg-cyan-500 hover:bg-cyan-600"
              >
                <Plus className="w-5 h-5 mr-2" />
                Add First Medication
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence>
              {medications.map((med) => (
                <MedicationCard
                  key={med.id}
                  medication={med}
                  onEdit={handleEdit}
                  onDelete={(id) => {
                    if (confirm('Are you sure you want to delete this medication?')) {
                      deleteMutation.mutate(id);
                    }
                  }}
                  onToggle={(id, is_active) => toggleMutation.mutate({ id, is_active })}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}