import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';

// We can reuse the CameraCapture component from Register.jsx
// For simplicity in this file, I'll redefine it here.
// In a real app, you would move this to its own file and import it.
const CameraCapture = ({ onCapture, onCancel }) => {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const [stream, setStream] = useState(null);

    const startCamera = async () => {
        try {
            const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
            setStream(mediaStream);
            if (videoRef.current) {
                videoRef.current.srcObject = mediaStream;
            }
        } catch (error) {
            console.error("Error accessing camera:", error);
            alert("Could not access camera. Please grant permission.");
            onCancel();
        }
    };
    
    const stopCamera = () => {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            setStream(null);
        }
    };

    const takeSnapshot = () => {
        if (videoRef.current && canvasRef.current) {
            const video = videoRef.current;
            const canvas = canvasRef.current;
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const context = canvas.getContext('2d');
            context.drawImage(video, 0, 0, canvas.width, canvas.height);
            const base64Image = canvas.toDataURL('image/jpeg').split(',')[1];
            onCapture(base64Image);
            stopCamera();
        }
    };
    
    useEffect(() => {
        startCamera();
        return () => stopCamera();
    }, []);

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex flex-col items-center justify-center z-50 p-4">
            <video ref={videoRef} autoPlay playsInline className="w-full max-w-lg rounded-lg shadow-xl mb-4"></video>
            <canvas ref={canvasRef} style={{ display: 'none' }}></canvas>
            <div className="flex gap-4">
                <button onClick={takeSnapshot} className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 font-semibold">Take Snapshot</button>
                <button onClick={onCancel} className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 font-semibold">Cancel</button>
            </div>
        </div>
    );
};


function Login({ onLogin, onSwitchView }) {
    const [identifier, setIdentifier] = useState(''); // Can be username or account_id
    const [loginStep, setLoginStep] = useState('initial'); // initial, capture, keystroke
    const [captureType, setCaptureType] = useState(''); // 'face' or 'palm'
    const [message, setMessage] = useState({ text: '', type: '' });
    
    // For keystroke analysis
    const [keystrokeSentence, setKeystrokeSentence] = useState('');
    const [keystrokeInput, setKeystrokeInput] = useState('');
    const [typingPattern, setTypingPattern] = useState([]);
    const lastTimestamp = useRef(Date.now());
    const sentences = [
        "The quick brown fox jumps over the lazy dog.",
        "Never underestimate the power of a good book.",
        "The early bird catches the worm.",
        "A journey of a thousand miles begins with a single step."
    ];

    const startBiometricLogin = (type) => {
        if (!identifier) {
            setMessage({ text: 'Please enter your Username or Account ID.', type: 'error' });
            return;
        }
        setCaptureType(type);
        setLoginStep('capture');
        setMessage({ text: '', type: '' });
    };

    const handleBiometricCapture = async (imageBase64) => {
        setLoginStep('initial'); // Return to main view
        setMessage({ text: `Verifying ${captureType}... This may take a moment.`, type: 'info' });

        try {
            const response = await axios.post('http://127.0.0.1:8000/login', {
                identifier,
                image_b64: imageBase64,
                login_type: captureType
            });
            setMessage({ text: 'Biometric login successful!', type: 'success' });
            onLogin(response.data.access_token);
        } catch (error) {
            setMessage({ text: `${error.response?.data?.detail || 'Authentication failed.'} Please try the keystroke analysis fallback.`, type: 'error' });
            // Initiate fallback
            setKeystrokeSentence(sentences[Math.floor(Math.random() * sentences.length)]);
            setLoginStep('keystroke');
        }
    };
    
    const handleKeystrokeKeyDown = () => {
        const now = Date.now();
        const flightTime = now - lastTimestamp.current;
        lastTimestamp.current = now;
        if (flightTime > 10 && flightTime < 2000) {
            setTypingPattern(prev => [...prev, flightTime]);
        }
    };

    const handleKeystrokeSubmit = async (e) => {
        e.preventDefault();
        setMessage({ text: 'Analyzing keystroke pattern...', type: 'info' });
        try {
            const response = await axios.post('http://127.0.0.1:8000/login/keystroke', {
                identifier,
                typing_pattern: typingPattern
            });
            setMessage({ text: 'Keystroke login successful!', type: 'success' });
            onLogin(response.data.access_token);
        } catch (error) {
            setMessage({ text: error.response?.data?.detail || 'Keystroke authentication failed.', type: 'error' });
            // Reset for another try
            setTypingPattern([]);
            setKeystrokeInput('');
        }
    };


    return (
        <div className="bg-white p-8 rounded-lg shadow-lg w-full max-w-md">
            {loginStep === 'capture' && <CameraCapture onCapture={handleBiometricCapture} onCancel={() => setLoginStep('initial')} />}

            <h2 className="text-2xl font-bold mb-6 text-center text-gray-800">Passwordless Login</h2>

            {message.text && (
                 <p className={`p-3 rounded-lg mb-4 text-center ${
                    message.type === 'success' ? 'bg-green-100 text-green-700' :
                    message.type === 'error' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'
                }`}>{message.text}</p>
            )}

            {loginStep === 'initial' && (
                <div>
                    <input
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="Username or Account ID"
                        className="mb-4 w-full px-4 py-2 border rounded-lg"
                    />
                    <div className="grid grid-cols-2 gap-4 mb-4">
                        <button onClick={() => startBiometricLogin('face')} className="w-full py-3 bg-blue-500 text-white rounded-lg font-semibold hover:bg-blue-600">
                            Face ID Login
                        </button>
                        <button onClick={() => startBiometricLogin('palm')} className="w-full py-3 bg-blue-500 text-white rounded-lg font-semibold hover:bg-blue-600">
                            Palm Scan Login
                        </button>
                    </div>
                </div>
            )}
            
            {loginStep === 'keystroke' && (
                 <form onSubmit={handleKeystrokeSubmit}>
                    <p className="text-center text-gray-600 mb-2">Please type the following sentence exactly:</p>
                    <p className="text-center font-mono p-2 bg-gray-100 rounded-md mb-4">{keystrokeSentence}</p>
                    <input
                        value={keystrokeInput}
                        onChange={(e) => setKeystrokeInput(e.target.value)}
                        onKeyDown={handleKeystrokeKeyDown}
                        className="w-full px-4 py-2 border rounded-lg mb-4"
                        autoComplete="off"
                    />
                    <button type="submit" className="w-full bg-indigo-600 text-white py-2 rounded-lg font-bold hover:bg-indigo-700">
                        Submit Keystroke Pattern
                    </button>
                </form>
            )}

            <button onClick={onSwitchView} className="mt-4 text-sm text-center w-full text-blue-500 hover:underline">
                Don't have an account? Register
            </button>
        </div>
    );
}

export default Login;

