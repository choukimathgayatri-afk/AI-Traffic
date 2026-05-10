import { useRef, useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Camera, Download, AlertTriangle, Shield, Car } from 'lucide-react';

interface CapturedPhoto {
  id: string;
  dataUrl: string;
  timestamp: Date;
  type: 'regular' | 'helmet' | 'seatbelt';
  violation?: string;
  fineAmount?: number;
}

interface ViolationStats {
  helmet: number;
  seatbelt: number;
  totalFines: number;
}

export function LiveCamera() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [capturedPhotos, setCapturedPhotos] = useState<CapturedPhoto[]>([]);
  const [violations, setViolations] = useState<CapturedPhoto[]>([]);
  const [error, setError] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    return () => {
      // Cleanup stream on unmount
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }, // Use back camera if available
        audio: false
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsStreaming(true);
        setError('');
      }
    } catch (err) {
      setError('Unable to access camera. Please check permissions.');
      console.error('Error accessing camera:', err);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
      setIsStreaming(false);
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (!context) return;

    // Set canvas size to video size
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw current video frame to canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Get data URL
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);

    // Add to captured photos
    const newPhoto: CapturedPhoto = {
      id: Date.now().toString(),
      dataUrl,
      timestamp: new Date(),
      type: 'regular'
    };

    setCapturedPhotos(prev => [newPhoto, ...prev]);
  };

  const analyzeForViolations = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    setIsAnalyzing(true);

    // Simulate AI analysis delay
    await new Promise(resolve => setTimeout(resolve, 2000));

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (!context) {
      setIsAnalyzing(false);
      return;
    }

    // Set canvas size to video size
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw current video frame to canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Get data URL
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);

    // Simulate violation detection (in real implementation, this would use AI/ML)
    const violationsDetected = [];
    const random = Math.random();

    if (random > 0.7) {
      // Simulate helmet violation
      violationsDetected.push({
        type: 'helmet' as const,
        violation: 'No Helmet Detected',
        fineAmount: 500
      });
    }

    if (random > 0.8) {
      // Simulate seatbelt violation
      violationsDetected.push({
        type: 'seatbelt' as const,
        violation: 'Seatbelt Not Fastened',
        fineAmount: 1000
      });
    }

    // Create violation records
    violationsDetected.forEach((violation, index) => {
      const violationPhoto: CapturedPhoto = {
        id: `${Date.now()}-${index}`,
        dataUrl,
        timestamp: new Date(),
        type: violation.type,
        violation: violation.violation,
        fineAmount: violation.fineAmount
      };

      setViolations(prev => [violationPhoto, ...prev]);
    });

    setIsAnalyzing(false);
  };

  const downloadPhoto = (photo: CapturedPhoto) => {
    const link = document.createElement('a');
    link.href = photo.dataUrl;
    link.download = `traffic-${photo.type}-${photo.timestamp.toISOString().slice(0, 19).replace(/:/g, '-')}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const violationStats: ViolationStats = {
    helmet: violations.filter(v => v.type === 'helmet').length,
    seatbelt: violations.filter(v => v.type === 'seatbelt').length,
    totalFines: violations.reduce((sum, v) => sum + (v.fineAmount || 0), 0)
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5" />
            AI-Powered Traffic Violation Detection
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2 flex-wrap">
            {!isStreaming ? (
              <Button onClick={startCamera}>
                <Camera className="h-4 w-4 mr-2" />
                Start Camera
              </Button>
            ) : (
              <>
                <Button onClick={stopCamera} variant="outline">
                  Stop Camera
                </Button>
                <Button onClick={capturePhoto}>
                  <Camera className="h-4 w-4 mr-2" />
                  Capture Photo
                </Button>
                <Button onClick={analyzeForViolations} disabled={isAnalyzing}>
                  <Shield className="h-4 w-4 mr-2" />
                  {isAnalyzing ? 'Analyzing...' : 'AI Violation Scan'}
                </Button>
              </>
            )}
          </div>

          {error && (
            <div className="text-red-500 text-sm">{error}</div>
          )}

          {/* Live Feed */}
          <div className="relative bg-black rounded-lg overflow-hidden aspect-video">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
            {!isStreaming && (
              <div className="absolute inset-0 flex items-center justify-center text-white">
                <div className="text-center">
                  <Camera className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>Camera not active</p>
                </div>
              </div>
            )}
            {isAnalyzing && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                <div className="text-center text-white">
                  <Shield className="h-12 w-12 mx-auto mb-2 animate-pulse" />
                  <p>AI Analyzing for Violations...</p>
                </div>
              </div>
            )}
          </div>

          {/* Hidden canvas for capturing */}
          <canvas ref={canvasRef} className="hidden" />
        </CardContent>
      </Card>

      {/* Violation Stats */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-500" />
            Violation Statistics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-red-500">{violationStats.helmet}</div>
              <div className="text-sm text-muted-foreground">Helmet Violations</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-500">{violationStats.seatbelt}</div>
              <div className="text-sm text-muted-foreground">Seatbelt Violations</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-500">₹{violationStats.totalFines}</div>
              <div className="text-sm text-muted-foreground">Total Fines</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-500">{violations.length}</div>
              <div className="text-sm text-muted-foreground">Total Violations</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Violations Gallery */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-500" />
            Traffic Violations ({violations.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {violations.length === 0 ? (
            <div className="text-gray-500 text-center py-8">
              No violations detected yet
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {violations.map((violation) => (
                <div key={violation.id} className="border rounded-lg p-3 bg-red-50 border-red-200">
                  <img
                    src={violation.dataUrl}
                    alt={`Violation: ${violation.violation}`}
                    className="w-full h-32 object-cover rounded mb-2"
                  />
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge variant={violation.type === 'helmet' ? 'destructive' : 'secondary'}>
                        {violation.type === 'helmet' ? '🚲' : '🚗'} {violation.violation}
                      </Badge>
                      <span className="text-sm font-bold text-red-600">₹{violation.fineAmount}</span>
                    </div>
                    <p className="text-xs text-gray-600">
                      {violation.timestamp.toLocaleString()}
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => downloadPhoto(violation)}
                      className="w-full"
                    >
                      <Download className="h-3 w-3 mr-1" />
                      Download Evidence
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Regular Captures */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Car className="h-5 w-5" />
            Regular Vehicle Captures ({capturedPhotos.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {capturedPhotos.length === 0 ? (
            <div className="text-gray-500 text-center py-8">
              No regular captures yet
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {capturedPhotos.map((photo) => (
                <div key={photo.id} className="border rounded-lg p-3">
                  <img
                    src={photo.dataUrl}
                    alt={`Captured at ${photo.timestamp.toLocaleString()}`}
                    className="w-full h-32 object-cover rounded mb-2"
                  />
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">
                      {photo.timestamp.toLocaleString()}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => downloadPhoto(photo)}
                    >
                      <Download className="h-3 w-3 mr-1" />
                      Download
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}