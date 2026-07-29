import { useEffect, useRef, useState } from 'react';
import { Camera, X, CheckCircle, XCircle } from 'lucide-react';
import api from '../lib/api';
import toast from 'react-hot-toast';

export default function QRScanner({ onClose }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState(null);
  const streamRef = useRef(null);

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setScanning(true);
        scanFrame();
      }
    } catch {
      toast.error('Camera access denied');
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
  };

  const scanFrame = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    const scan = async () => {
      if (video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0);

        if ('BarcodeDetector' in window) {
          try {
            const detector = new BarcodeDetector({ formats: ['qr_code'] });
            const barcodes = await detector.detect(canvas);
            if (barcodes.length > 0) {
              await validateTicket(barcodes[0].rawValue);
              return;
            }
          } catch { /* fallback */ }
        }
      }
      if (scanning) requestAnimationFrame(scan);
    };
    scan();
  };

  const validateTicket = async (qrData) => {
    setScanning(false);
    stopCamera();
    try {
      const { data } = await api.post('/tickets/scan', { qrData });
      setResult(data);
      if (data.valid) toast.success('Entry Approved!');
      else toast.error(data.message);
    } catch (err) {
      setResult({ valid: false, message: err.response?.data?.message || 'Scan failed' });
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    const qrData = e.target.qrData.value;
    if (qrData) await validateTicket(qrData);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4">
      <div className="bg-gray-900 border border-gray-800 w-full max-w-lg p-6 rounded-[2.5rem] shadow-2xl text-white">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-black flex items-center gap-2 text-white">
            <Camera className="w-5 h-5 text-purple-500" />
            <span>QR Scanner</span>
          </h2>
          <button 
            onClick={() => { stopCamera(); onClose?.(); }} 
            className="p-2 bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!result ? (
          <div className="space-y-6">
            {/* Scanner Viewport */}
            <div className="relative aspect-square bg-black rounded-3xl overflow-hidden border border-gray-850">
              <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
              <canvas ref={canvasRef} className="hidden" />
              
              {/* Target Scan Box */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-48 h-48 border-4 border-green-500 rounded-2xl relative">
                  <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-green-500 -mt-1 -ml-1" />
                  <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-green-500 -mt-1 -mr-1" />
                  <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-green-500 -ml-1 -mb-1" />
                  <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-green-500 -mr-1 -mb-1" />
                </div>
              </div>
            </div>
            
            {/* Manual Form */}
            <form onSubmit={handleManualSubmit} className="flex gap-2">
              <input 
                name="qrData" 
                placeholder="Or paste QR data manually..." 
                className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-600" 
              />
              <button type="submit" className="bg-purple-700 hover:bg-purple-800 text-white font-bold px-6 py-2 rounded-xl transition-colors text-sm">
                Validate
              </button>
            </form>
          </div>
        ) : (
          /* Result Screen */
          <div className="text-center py-6 space-y-6">
            {result.valid ? (
              <div className="space-y-2">
                <div className="w-16 h-16 rounded-full bg-green-500/10 text-green-500 border border-green-500/20 flex items-center justify-center mx-auto">
                  <CheckCircle className="w-10 h-10" />
                </div>
                <h3 className="text-xl font-black text-green-400">Entry Successful</h3>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="w-16 h-16 rounded-full bg-red-500/10 text-red-500 border border-red-500/20 flex items-center justify-center mx-auto">
                  <XCircle className="w-10 h-10" />
                </div>
                <h3 className="text-xl font-black text-red-400">Invalid Ticket</h3>
              </div>
            )}

            {/* Ticket Info Card */}
            {result.ticket && (
              <div className="bg-gray-850 border border-gray-800 rounded-2xl p-6 text-left max-w-sm mx-auto space-y-4">
                <div>
                  <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Attendee Name</p>
                  <p className="font-extrabold text-sm text-white">
                    {result.ticket.booking?.user?.firstName || 'Anshu'} {result.ticket.booking?.user?.lastName || 'Kumar'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Ticket ID</p>
                  <p className="font-extrabold text-sm text-purple-400 font-mono">
                    {result.ticket.ticketNumber || result.ticket.id.substring(0, 10).toUpperCase()}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Checked In At</p>
                  <p className="font-extrabold text-xs text-white">
                    {new Date().toLocaleString()}
                  </p>
                </div>
              </div>
            )}

            {/* Actions */}
            <button
              onClick={() => { setResult(null); setScanning(true); startCamera(); }}
              className="bg-purple-700 hover:bg-purple-800 text-white font-black px-8 py-3.5 rounded-2xl transition-colors shadow-lg hover:shadow-purple-700/20 text-sm"
            >
              Scan Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
