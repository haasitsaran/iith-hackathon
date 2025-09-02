import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';

// A helper component for the camera view
const CameraCapture = ({ onCapture, onCancel }) => {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const [stream, setStream] = useState(null);

    // Function to start the camera
    const startCamera = async () => {
        try {
            const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
            setStream(mediaStream);
            if (videoRef.current) {
                videoRef.current.srcObject = mediaStream;
            }
        } catch (error) {
            console.error("Error accessing camera:", error);
            alert("Could not access camera. Please ensure you have a webcam and have granted permission.");
            onCancel(); // Close the component if camera fails
        }
    };

    // Function to stop the camera
    const stopCamera = () => {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            setStream(null);
        }
    };

    // Function to take a picture
    const takeSnapshot = () => {
        if (videoRef.current && canvasRef.current) {
            const video = videoRef.current;
            const canvas = canvasRef.current;
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const context = canvas.getContext('2d');
            context.drawImage(video, 0, 0, canvas.width, canvas.height);
            // Convert the canvas image to a Base64 encoded JPEG string
            const base64Image = canvas.toDataURL('image/jpeg').split(',')[1];
            onCapture(base64Image);
            stopCamera(); // Stop camera after capture
        }
    };
    
    // This effect runs when the component mounts to start the camera
    useEffect(() => {
        startCamera();
        // This is a cleanup function that runs when the component unmounts
        return () => {
            stopCamera();
        };
    }, []);

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex flex-col items-center justify-center z-50 p-4">
            <video ref={videoRef} autoPlay playsInline className="w-full max-w-lg rounded-lg shadow-xl mb-4"></video>
            <canvas ref={canvasRef} style={{ display: 'none' }}></canvas>
            <div className="flex gap-4">
                <button onClick={takeSnapshot} className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 font-semibold">
                    Take Snapshot
                </button>
                <button onClick={onCancel} className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 font-semibold">
                    Cancel
                </button>
            </div>
        </div>
    );
};


function Register({ onSwitchView }) {
    const [formData, setFormData] = useState({
        username: '',
        email: '',
        phone_number: '',
        face_image_b64: null,
        palm_image_b64: null,
    });
    const [message, setMessage] = useState({ text: '', type: '' });
    const [captureMode, setCaptureMode] = useState(null); // Can be 'face' or 'palm'

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleCapture = (imageBase64) => {
        setFormData({ ...formData, [`${captureMode}_image_b64`]: imageBase64 });
        setCaptureMode(null); // Close the camera view after capture
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage({ text: 'Registering, this may take a moment...', type: 'info' });

        if (!formData.face_image_b64 || !formData.palm_image_b64) {
            setMessage({ text: 'Please capture both your face and palm images to register.', type: 'error' });
            return;
        }

        try {
            const response = await axios.post('http://127.0.0.1:8000/register', formData);
            setMessage({
                text: `Registration successful! Your Account ID is ${response.data.account_id}. Please save it and switch to login.`,
                type: 'success'
            });
        } catch (error) {
            setMessage({ text: error.response?.data?.detail || 'An unknown error occurred during registration.', type: 'error' });
        }
    };

    return (
        <div className="bg-white p-8 rounded-lg shadow-lg w-full max-w-md">
            {captureMode && <CameraCapture onCapture={handleCapture} onCancel={() => setCaptureMode(null)} />}
            
            <h2 className="text-2xl font-bold mb-6 text-center text-gray-800">Create Your Biometric Account</h2>
            
            {message.text && (
                 <p className={`p-3 rounded-lg mb-4 text-center ${
                    message.type === 'success' ? 'bg-green-100 text-green-700' :
                    message.type === 'error' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'
                }`}>{message.text}</p>
            )}

            <form onSubmit={handleSubmit}>
                <input name="username" value={formData.username} onChange={handleChange} placeholder="Username" required className="mb-4 w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                <input name="email" type="email" value={formData.email} onChange={handleChange} placeholder="Email Address" required className="mb-4 w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                <input name="phone_number" value={formData.phone_number} onChange={handleChange} placeholder="Phone Number" required className="mb-4 w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                
                <div className="grid grid-cols-2 gap-4 mb-6">
                    <button type="button" onClick={() => setCaptureMode('face')} className={`w-full py-3 rounded-lg text-white font-semibold transition-colors ${formData.face_image_b64 ? 'bg-green-500 hover:bg-green-600' : 'bg-blue-500 hover:bg-blue-600'}`}>
                        {formData.face_image_b64 ? 'Face Captured ✓' : 'Capture Face ID'}
                    </button>
                    <button type="button" onClick={() => setCaptureMode('palm')} className={`w-full py-3 rounded-lg text-white font-semibold transition-colors ${formData.palm_image_b64 ? 'bg-green-500 hover:bg-green-600' : 'bg-blue-500 hover:bg-blue-600'}`}>
                        {formData.palm_image_b64 ? 'Palm Captured ✓' : 'Capture Palm Scan'}
                    </button>
                </div>

                {/* --- New Image Preview Section --- */}
                {(formData.face_image_b64 || formData.palm_image_b64) && (
                    <div className="grid grid-cols-2 gap-4 mb-6 p-4 border rounded-lg bg-gray-50">
                        <div>
                            <h4 className="text-center font-semibold text-gray-600 mb-2">Face Preview</h4>
                            {formData.face_image_b64 ? (
                                <img 
                                    src={`data:image/jpeg;base64,${formData.face_image_b64}`} 
                                    alt="Face Preview" 
                                    className="w-full h-32 object-cover rounded-lg shadow-md"
                                />
                            ) : (
                                <div className="w-full h-32 flex items-center justify-center bg-gray-200 rounded-lg text-gray-500">Not Captured</div>
                            )}
                        </div>
                        <div>
                            <h4 className="text-center font-semibold text-gray-600 mb-2">Palm Preview</h4>
                            {formData.palm_image_b64 ? (
                                <img 
                                    src={`data:image/jpeg;base64,${formData.palm_image_b64}`} 
                                    alt="Palm Preview" 
                                    className="w-full h-32 object-cover rounded-lg shadow-md"
                                />
                            ) : (
                                <div className="w-full h-32 flex items-center justify-center bg-gray-200 rounded-lg text-gray-500">Not Captured</div>
                            )}
                        </div>
                    </div>
                )}
                
                <button type="submit" className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 font-bold">
                    Register
                </button>
            </form>
            <button onClick={onSwitchView} className="mt-4 text-sm text-center w-full text-blue-500 hover:underline">
                Already have an account? Login
            </button>
        </div>
    );
}

export default Register;

