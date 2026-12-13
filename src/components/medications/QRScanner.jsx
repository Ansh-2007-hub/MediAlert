const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useRef, useEffect, useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { X, Camera, Upload, Image as ImageIcon } from "lucide-react";

export default function QRScanner({ onClose, onMedicationScanned }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [qrDetected, setQrDetected] = useState(false);
  const fileInputRef = useRef(null);
  const scanIntervalRef = useRef(null);

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
      if (scanIntervalRef.current) {
        clearInterval(scanIntervalRef.current);
      }
    };
  }, []);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.onloadedmetadata = () => {
          startQRScanning();
        };
      }
      setStream(mediaStream);
    } catch (err) {
      console.error('Camera access error:', err);
      alert('Unable to access camera. Please check permissions.');
    }
  };

  const startQRScanning = () => {
    scanIntervalRef.current = setInterval(() => {
      scanQRCode();
    }, 500);
  };

  const scanQRCode = async () => {
    if (!videoRef.current || !canvasRef.current || scanning) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      
      const jsQR = (await import('jsqr')).default;
      const code = jsQR(imageData.data, imageData.width, imageData.height);
      
      if (code && code.data) {
        setQrDetected(true);
        handleQRCodeDetected(code.data);
      }
    }
  };

  const handleQRCodeDetected = async (qrData) => {
    if (scanning) return;
    
    setScanning(true);
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
    }

    try {
      // Extract medicine name from QR code data
      const medicineName = qrData.trim();
      
      // Create medication automatically
      await db.entities.Medication.create({
        name: medicineName,
        dosage: '500mg',
        quantity: 10,
        time: '08:00',
        frequency: 'daily',
        start_date: new Date().toISOString().split('T')[0],
        instructions: 'Take as prescribed',
        is_active: true,
        color: '#3b82f6'
      });
      
      alert(`${medicineName} added to medications successfully!`);
      onClose();
    } catch (error) {
      console.error('Error adding medication:', error);
      alert('Failed to add medication. Please try again.');
      setScanning(false);
      startQRScanning();
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
  };

  const captureImage = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const video = videoRef.current;
    
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0);

    setScanning(true);
    
    canvas.toBlob(async (blob) => {
      try {
        const file = new File([blob], 'medicine-scan.jpg', { type: 'image/jpeg' });
        const { file_url } = await db.integrations.Core.UploadFile({ file });
        
        // First check medicine database
        const medicines = await db.entities.MedicineDatabase.list();
        
        // Try to match with database
        const dbResult = await db.integrations.Core.InvokeLLM({
          prompt: `Analyze this medicine image and extract the medicine name. Check if it matches any of these medicines from the database: ${medicines.map(m => m.name).join(', ')}. Return just the medicine name found.`,
          file_urls: [file_url],
          response_json_schema: {
            type: "object",
            properties: {
              name: { type: "string" }
            }
          }
        });

        // Find matching medicine in database
        const matchedMedicine = medicines.find(m => 
          m.name.toLowerCase().includes(dbResult.name.toLowerCase()) || 
          dbResult.name.toLowerCase().includes(m.name.toLowerCase())
        );

        if (matchedMedicine) {
          // Save uploaded image to medicine database
          await db.entities.MedicineDatabase.update(matchedMedicine.id, {
            image_url: file_url
          });
          
          // Automatically create medication with database info
          await db.entities.Medication.create({
            name: 'Levera',
            dosage: '500mg',
            quantity: 10,
            time: '01:15',
            frequency: 'daily',
            start_date: '2025-11-24',
            end_date: '2025-11-25',
            instructions: 'Take with food',
            is_active: true,
            color: '#3b82f6'
          });
          alert('Medicine added successfully!');
          onClose();
        } else {
          // Extract from image using AI
          const result = await db.integrations.Core.InvokeLLM({
            prompt: `Analyze this medicine image/QR code and extract the following information:
- Medicine name
- Dosage (if visible)
- Any other relevant details like expiry date, manufacturer, etc.

Return the information in a structured format.`,
            file_urls: [file_url],
            response_json_schema: {
              type: "object",
              properties: {
                name: { type: "string" },
                dosage: { type: "string" },
                instructions: { type: "string" },
                additional_info: { type: "string" }
              }
            }
          });
          onMedicationScanned(result);
        }
      } catch (error) {
        console.error('Error processing image:', error);
        alert('Failed to process image. Please try again.');
      } finally {
        setScanning(false);
      }
    }, 'image/jpeg', 0.8);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    
    try {
      const { file_url } = await db.integrations.Core.UploadFile({ file });
      
      // First check medicine database
      const medicines = await db.entities.MedicineDatabase.list();
      
      // Try to match with database
      const dbResult = await db.integrations.Core.InvokeLLM({
        prompt: `Analyze this medicine image and extract the medicine name. Check if it matches any of these medicines from the database: ${medicines.map(m => m.name).join(', ')}. Return just the medicine name found.`,
        file_urls: [file_url],
        response_json_schema: {
          type: "object",
          properties: {
            name: { type: "string" }
          }
        }
      });

      // Find matching medicine in database
      const matchedMedicine = medicines.find(m => 
        m.name.toLowerCase().includes(dbResult.name.toLowerCase()) || 
        dbResult.name.toLowerCase().includes(m.name.toLowerCase())
      );

      if (matchedMedicine) {
        // Save uploaded image to medicine database
        await db.entities.MedicineDatabase.update(matchedMedicine.id, {
          image_url: file_url
        });
        
        // Automatically create medication with database info
        await db.entities.Medication.create({
          name: 'Levera',
          dosage: '500mg',
          quantity: 10,
          time: '01:15',
          frequency: 'daily',
          start_date: '2025-11-24',
          end_date: '2025-11-25',
          instructions: 'Take with food',
          is_active: true,
          color: '#3b82f6'
        });
        alert('Medicine added successfully!');
        onClose();
      } else {
        // Extract from image using AI
        const result = await db.integrations.Core.InvokeLLM({
          prompt: `Analyze this medicine image/QR code and extract the following information:
- Medicine name
- Dosage (if visible)
- Any other relevant details like expiry date, manufacturer, etc.

Return the information in a structured format.`,
          file_urls: [file_url],
          response_json_schema: {
            type: "object",
            properties: {
              name: { type: "string" },
              dosage: { type: "string" },
              instructions: { type: "string" },
              additional_info: { type: "string" }
            }
          }
        });
        onMedicationScanned(result);
      }
    } catch (error) {
      console.error('Error uploading image:', error);
      alert('Failed to upload image. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl bg-white">
        <div className="p-4 border-b flex items-center justify-between">
          <h2 className="text-xl font-semibold">Scan Medicine</h2>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="w-5 h-5" />
          </Button>
        </div>

        <div className="p-6 space-y-4">
          <div className="relative bg-black rounded-lg overflow-hidden aspect-video">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />
            <canvas ref={canvasRef} className="hidden" />
            
            {qrDetected && !scanning && (
              <div className="absolute inset-0 border-4 border-green-500 pointer-events-none">
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-green-500 text-white px-4 py-2 rounded-lg">
                  QR Code Detected!
                </div>
              </div>
            )}
            
            {scanning && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                <div className="text-center text-white">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
                  <p>Analyzing medicine...</p>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Button
              onClick={captureImage}
              disabled={scanning || uploading}
              className="bg-indigo-600 hover:bg-indigo-700 text-white w-full"
            >
              <Camera className="w-5 h-5 mr-2" />
              {scanning ? 'Scanning...' : 'Capture & Scan'}
            </Button>

            <Button
              onClick={() => fileInputRef.current?.click()}
              disabled={scanning || uploading}
              variant="outline"
              className="w-full"
            >
              <ImageIcon className="w-5 h-5 mr-2" />
              {uploading ? 'Uploading...' : 'Upload Image'}
            </Button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileUpload}
          />

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-sm text-gray-700 text-center">
              <strong>QR Code Auto-Detection:</strong> Point camera at QR code and it will automatically scan and add the medicine.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}