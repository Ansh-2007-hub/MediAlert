const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState } from 'react';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar, Video, Plus, Send, CheckCircle, FileText, ExternalLink, Star } from 'lucide-react';
import { toast } from 'sonner';
import VideoCallInterface from '../components/telehealth/VideoCallInterface';
import DoctorRating from '../components/telehealth/DoctorRating';

export default function DoctorConsultations() {
  const [showForm, setShowForm] = useState(false);
  const [showTelehealthModal, setShowTelehealthModal] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [formData, setFormData] = useState({
    doctor_name: '',
    doctor_email: '',
    specialization: '',
    appointment_date: '',
    appointment_type: 'virtual',
    notes: '',
  });
  const queryClient = useQueryClient();

  const { data: appointments = [] } = useQuery({
    queryKey: ['appointments'],
    queryFn: () => db.entities.DoctorAppointment.list('-appointment_date'),
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const appointment = await db.entities.DoctorAppointment.create(data);
      
      // Send confirmation to doctor
      await db.integrations.Core.SendEmail({
        to: data.doctor_email,
        subject: `Appointment Request - ${data.doctor_name}`,
        body: `New appointment request:\n\nPatient: ${(await db.auth.me()).full_name}\nDate: ${new Date(data.appointment_date).toLocaleString()}\nType: ${data.appointment_type}\nNotes: ${data.notes}\n\nPlease confirm this appointment.`
      });
      
      return appointment;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['appointments']);
      setShowForm(false);
      setFormData({ doctor_name: '', doctor_email: '', specialization: '', appointment_date: '', appointment_type: 'virtual', notes: '' });
      toast.success('Appointment scheduled');
    },
  });

  const startTelehealthCall = async (appointment) => {
    // In production: Create Twilio/Vonage room
    const roomId = `room_${appointment.id}_${Date.now()}`;
    
    await db.entities.DoctorAppointment.update(appointment.id, {
      room_id: roomId,
      status: 'in-progress'
    });

    const user = await db.auth.me();
    await db.integrations.Core.SendEmail({
      to: appointment.doctor_email,
      subject: `Telehealth Session Started - ${user.full_name}`,
      body: `Hello Dr. ${appointment.doctor_name},\n\n${user.full_name} has started a telehealth session.\n\nRoom ID: ${roomId}\n\nPlease join through your MediAlert provider portal.\n\nBest regards,\nMediAlert`
    });

    queryClient.invalidateQueries(['appointments']);
    setSelectedAppointment({ ...appointment, room_id: roomId });
    setShowTelehealthModal(true);
  };

  const handleEndCall = async () => {
    await db.entities.DoctorAppointment.update(selectedAppointment.id, {
      status: 'completed'
    });
    setShowTelehealthModal(false);
    setShowRatingModal(true);
  };

  const handleUploadDocument = async (fileUrl) => {
    const updatedDocs = [...(selectedAppointment.uploaded_documents || []), fileUrl];
    await db.entities.DoctorAppointment.update(selectedAppointment.id, {
      uploaded_documents: updatedDocs
    });
    setSelectedAppointment({ ...selectedAppointment, uploaded_documents: updatedDocs });
    queryClient.invalidateQueries(['appointments']);
  };

  const shareHealthReport = async (appointment) => {
    const user = await db.auth.me();
    const vitals = await db.entities.HealthVital.list('-date');
    const medications = await db.entities.Medication.list();
    const logs = await db.entities.MedicationLog.list('-taken_at');
    
    const adherenceRate = medications.length > 0 
      ? Math.round((logs.slice(0, 30).length / (medications.length * 30)) * 100) 
      : 0;

    const reportContent = `
MEDIALERT HEALTH REPORT
═══════════════════════════════════════

PATIENT INFORMATION
Name: ${user.full_name}
Email: ${user.email}
Report Date: ${new Date().toLocaleDateString()}

CURRENT MEDICATIONS
${medications.map(m => `• ${m.name} (${m.dosage}) - ${m.frequency}\n  Instructions: ${m.instructions || 'N/A'}`).join('\n')}

MEDICATION ADHERENCE
30-Day Adherence Rate: ${adherenceRate}%
Total Doses Taken (Last 30 days): ${logs.slice(0, 30).length}

RECENT VITALS (Last 7 days)
${vitals.slice(0, 7).map(v => `
Date: ${new Date(v.date).toLocaleDateString()}
• Blood Pressure: ${v.blood_pressure_systolic ? `${v.blood_pressure_systolic}/${v.blood_pressure_diastolic} mmHg` : 'N/A'}
• Heart Rate: ${v.heart_rate || 'N/A'} bpm
• Blood Glucose: ${v.glucose_level || 'N/A'} mg/dL
• Mood: ${v.mood || 'N/A'}
${v.notes ? `Notes: ${v.notes}` : ''}
`).join('\n')}

APPOINTMENT NOTES
${appointment.notes || 'No additional notes'}

═══════════════════════════════════════
Report generated by MediAlert
For questions, contact: ${user.email}
    `;

    await db.integrations.Core.SendEmail({
      to: appointment.doctor_email,
      subject: `Health Report - ${user.full_name} - ${new Date(appointment.appointment_date).toLocaleDateString()}`,
      body: reportContent
    });

    await db.entities.DoctorAppointment.update(appointment.id, {
      shared_reports: [...(appointment.shared_reports || []), new Date().toISOString()]
    });

    queryClient.invalidateQueries(['appointments']);
    toast.success('Health report shared with doctor');
  };

  const sendPrescription = async (appointmentId) => {
    const prescription = prompt('Enter prescription details:');
    if (!prescription) return;

    const user = await db.auth.me();
    await db.integrations.Core.SendEmail({
      to: user.email,
      subject: 'Prescription from Doctor',
      body: `Prescription:\n\n${prescription}\n\nPlease consult your pharmacist for fulfillment.`
    });

    await db.entities.DoctorAppointment.update(appointmentId, {
      doctor_feedback: `Prescription sent: ${prescription}`,
      status: 'completed'
    });

    queryClient.invalidateQueries(['appointments']);
    toast.success('Prescription sent to patient');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-50 p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Doctor Consultations</h1>
            <p className="text-gray-600 mt-1">Schedule and manage telehealth appointments</p>
          </div>
          <Button
            onClick={() => setShowForm(!showForm)}
            className="bg-teal-600 hover:bg-teal-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            Schedule Appointment
          </Button>
        </div>

        {showForm && (
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">Schedule New Appointment</h2>
            <div className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label>Doctor Name</Label>
                  <Input value={formData.doctor_name} onChange={(e) => setFormData({ ...formData, doctor_name: e.target.value })} placeholder="Dr. Smith" />
                </div>
                <div>
                  <Label>Specialization</Label>
                  <Input value={formData.specialization} onChange={(e) => setFormData({ ...formData, specialization: e.target.value })} placeholder="e.g., Cardiologist" />
                </div>
              </div>
              <div>
                <Label>Doctor Email</Label>
                <Input type="email" value={formData.doctor_email} onChange={(e) => setFormData({ ...formData, doctor_email: e.target.value })} placeholder="doctor@clinic.com" />
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label>Appointment Date & Time</Label>
                  <Input type="datetime-local" value={formData.appointment_date} onChange={(e) => setFormData({ ...formData, appointment_date: e.target.value })} />
                </div>
                <div>
                  <Label>Appointment Type</Label>
                  <Select value={formData.appointment_type} onValueChange={(v) => setFormData({ ...formData, appointment_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="virtual">Virtual (Telehealth)</SelectItem>
                      <SelectItem value="in-person">In-Person</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Notes</Label>
                <Textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} placeholder="Reason for visit, symptoms, questions..." rows={3} />
              </div>
              <div className="flex gap-3">
                <Button onClick={() => setShowForm(false)} variant="outline" className="flex-1">Cancel</Button>
                <Button onClick={() => createMutation.mutate(formData)} className="flex-1 bg-teal-600">Schedule Appointment</Button>
              </div>
            </div>
          </Card>
        )}

        {showTelehealthModal && selectedAppointment && (
          <VideoCallInterface
            appointment={selectedAppointment}
            onEndCall={handleEndCall}
            onUploadDocument={handleUploadDocument}
          />
        )}

        {showRatingModal && selectedAppointment && (
          <DoctorRating
            appointment={selectedAppointment}
            onComplete={() => {
              setShowRatingModal(false);
              setSelectedAppointment(null);
              queryClient.invalidateQueries(['appointments']);
            }}
          />
        )}

        <div className="space-y-4">
          {appointments.map((apt) => (
            <Card key={apt.id} className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="bg-teal-100 p-2 rounded-lg">
                      {apt.appointment_type === 'virtual' ? <Video className="w-5 h-5 text-teal-600" /> : <Calendar className="w-5 h-5 text-teal-600" />}
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">{apt.doctor_name}</h3>
                      <p className="text-sm text-gray-600">{apt.specialization}</p>
                    </div>
                  </div>
                  
                  <div className="grid md:grid-cols-2 gap-4 mt-4">
                    <div>
                      <p className="text-sm text-gray-600">Date & Time</p>
                      <p className="font-medium">{new Date(apt.appointment_date).toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Type</p>
                      <p className="font-medium capitalize">{apt.appointment_type}</p>
                    </div>
                  </div>

                  {apt.notes && (
                    <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                      <p className="text-sm font-semibold text-gray-700 mb-1">Notes:</p>
                      <p className="text-sm text-gray-600">{apt.notes}</p>
                    </div>
                  )}

                  {apt.doctor_feedback && (
                    <div className="mt-4 p-3 bg-green-50 rounded-lg border border-green-200">
                      <p className="text-sm font-semibold text-green-700 mb-1">Doctor's Feedback:</p>
                      <p className="text-sm text-green-800">{apt.doctor_feedback}</p>
                    </div>
                  )}

                  {apt.rating && (
                    <div className="mt-4 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                      <p className="text-sm font-semibold text-yellow-700 mb-2">Your Rating:</p>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-4 h-4 ${
                              star <= apt.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'
                            }`}
                          />
                        ))}
                      </div>
                      {apt.review && <p className="text-sm text-gray-700 mt-2">{apt.review}</p>}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 mt-4">
                    {apt.appointment_type === 'virtual' && apt.status === 'scheduled' && (
                      <Button size="sm" onClick={() => startTelehealthCall(apt)} className="bg-teal-600">
                        <Video className="w-4 h-4 mr-1" />
                        Start Telehealth
                      </Button>
                    )}
                    <Button size="sm" onClick={() => shareHealthReport(apt)} className="bg-blue-600">
                      <Send className="w-4 h-4 mr-1" />
                      Share Report
                    </Button>
                    {apt.shared_reports?.length > 0 && (
                      <span className="flex items-center gap-1 text-sm text-green-600 px-3 py-1 bg-green-50 rounded">
                        <CheckCircle className="w-4 h-4" />
                        Shared {apt.shared_reports.length}x
                      </span>
                    )}
                  </div>
                </div>

                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  apt.status === 'scheduled' ? 'bg-blue-100 text-blue-800' :
                  apt.status === 'completed' ? 'bg-green-100 text-green-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {apt.status}
                </span>
              </div>
            </Card>
          ))}
        </div>

        {appointments.length === 0 && !showForm && (
          <div className="text-center py-12">
            <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 mb-4">No appointments scheduled</p>
            <Button onClick={() => setShowForm(true)} className="bg-teal-600">
              <Plus className="w-4 h-4 mr-2" />
              Schedule First Appointment
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}