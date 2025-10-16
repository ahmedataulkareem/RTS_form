import React, { useState, useEffect, useRef, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue, set, onDisconnect } from 'firebase/database';
import { v4 as uuidv4 } from 'uuid';
import SignatureCanvas from 'react-signature-canvas';
import './App.css'; // Optional: Keep for basic styling

// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAB0cNIY2uNlnYrGZ1KYUDs_LIKlwqQySQ",
  authDomain: "shared-form-poc.firebaseapp.com",
  databaseURL: "https://shared-form-poc-default-rtdb.firebaseio.com",
  projectId: "shared-form-poc",
  storageBucket: "shared-form-poc.firebasestorage.app",
  messagingSenderId: "126899139549",
  appId: "1:126899139549:web:337c1f98265c728b66fc34",
  measurementId: "G-LC5EBSW0K0"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

const database = getDatabase(app);
// Shared paths
const FORM_PATH = 'shared-form/fields';
const WRITER_PATH = 'shared-form/writerId';

function App() {
  const [formData, setFormData] = useState({ name: '', email: '', signature: '' });
  const [isConnected, setIsConnected] = useState(false);
  const [isWriter, setIsWriter] = useState(false);
  const deviceId = useMemo(() => uuidv4(), []); // Unique ID for this device
  const sigCanvasRef = useRef(null);
  const writerRef = useRef(null); // Ref for onDisconnect

  // Listen for form data changes
  useEffect(() => {
    const formRef = ref(database, FORM_PATH);
    const unsubscribe = onValue(formRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setFormData(data);
      }
      setIsConnected(true);
    }, (error) => {
      console.error('Firebase error:', error);
      setIsConnected(false);
    });

    return () => unsubscribe();
  }, []);

  // Handle writer role claiming with presence (onDisconnect)
  useEffect(() => {
    const pathRef = ref(database, WRITER_PATH);
    writerRef.current = pathRef; // Store ref for onDisconnect

    const unsubscribeWriter = onValue(pathRef, (snapshot) => {
      const currentWriter = snapshot.val();
      
      if (!currentWriter) {
        // No writer: Claim the role
        set(ref(database, WRITER_PATH), deviceId);
        setIsWriter(true);
      } else if (deviceId === currentWriter) {
        // This device is the writer
        setIsWriter(true);
      } else {
        // Existing writer: Stay as reader
        setIsWriter(false);
      }
    });

    // Set up onDisconnect to release role if this device disconnects
    onDisconnect(pathRef).remove()
      .catch((error) => console.error('onDisconnect error:', error));

    return () => {
      unsubscribeWriter();
      // Note: onDisconnect is auto-cleaned by Firebase, but we can manually remove if needed
    };
  }, [deviceId]);

  const handleTextChange = (e) => {
    if (!isWriter) return; // Prevent writes if not writer
    const { name, value } = e.target;
    const updatedData = { ...formData, [name]: value };
    setFormData(updatedData);
    set(ref(database, FORM_PATH), updatedData).catch((error) => console.error('Sync error:', error));
  };

  const handleSignatureEnd = () => {
    if (!sigCanvasRef.current) return;
    const dataUrl = sigCanvasRef.current.toDataURL('image/png');
    const updatedData = { ...formData, signature: dataUrl };
    setFormData(updatedData);
    set(ref(database, FORM_PATH), updatedData).catch((error) => console.error('Sync error:', error));
  };

  const clearSignature = () => {
    if (sigCanvasRef.current) {
      sigCanvasRef.current.clear();
    }
    const updatedData = { ...formData, signature: '' };
    setFormData(updatedData);
    set(ref(database, FORM_PATH), updatedData).catch((error) => console.error('Sync error:', error));
  };

  // Load existing signature into canvas for writer
  useEffect(() => {
    if (sigCanvasRef.current && formData.signature && isWriter) {
      sigCanvasRef.current.fromDataURL(formData.signature);
    }
  }, [formData.signature, isWriter]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const submitData = {
      name: formData.name,
      email: formData.email,
      hasSignature: !!formData.signature
    };
    alert(`Form Submitted!\n${JSON.stringify(submitData, null, 2)}`);
    // In real app, process signature (e.g., save to storage).
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>Shared Form POC (Real-Time Sync with Roles)</h1>
        <p>Status: {isConnected ? 'Connected' : 'Connecting...'}</p>
        <p>Role: {isWriter ? 'Writer (Full Access)' : 'Reader (Signature Only)'}</p>
        <p>Device ID: {deviceId.slice(0, 8)}...</p>
        
        <form onSubmit={handleSubmit} style={{ maxWidth: '400px', margin: '20px auto' }}>
          <div style={{ marginBottom: '15px' }}>
            <label htmlFor="name" style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
              Name:
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleTextChange}
              placeholder="Enter your name"
              disabled={!isWriter}
              style={{
                width: '100%',
                padding: '10px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                backgroundColor: isWriter ? 'white' : '#f5f5f5'
              }}
              required
            />
          </div>
          
          <div style={{ marginBottom: '15px' }}>
            <label htmlFor="email" style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
              Email:
            </label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleTextChange}
              placeholder="Enter your email"
              disabled={!isWriter}
              style={{
                width: '100%',
                padding: '10px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                backgroundColor: isWriter ? 'white' : '#f5f5f5'
              }}
              required
            />
          </div>
          
          <div style={{ marginBottom: '15px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
              Signature:
            </label>
            {isWriter ? (
              <div>
                <SignatureCanvas
                  ref={sigCanvasRef}
                  onEnd={handleSignatureEnd}
                  canvasProps={{
                    width: 400,
                    height: 200,
                    className: 'sigCanvas'
                  }}
                  style={{ 
                    border: '1px solid #ccc', 
                    borderRadius: '4px',
                    backgroundColor: 'white',
                    display: 'block',
                    marginBottom: '10px'
                  }}
                />
                <button
                  type="button"
                  onClick={clearSignature}
                  style={{
                    padding: '5px 10px',
                    backgroundColor: '#dc3545',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '14px'
                  }}
                >
                  Clear Signature
                </button>
              </div>
            ) : formData.signature ? (
              <img
                src={formData.signature}
                alt="Signature"
                style={{
                  width: '100%',
                  maxWidth: '400px',
                  height: '200px',
                  objectFit: 'contain',
                  border: '1px solid #ccc',
                  borderRadius: '4px',
                  display: 'block'
                }}
              />
            ) : (
              <p style={{ color: '#666', fontStyle: 'italic' }}>No signature yet (writers can add one)</p>
            )}
          </div>
          
          <button
            type="submit"
            disabled={!isWriter && !formData.signature} // Allow submit if reader added signature
            style={{
              width: '100%',
              padding: '10px',
              backgroundColor: '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              fontSize: '16px',
              cursor: (isWriter || formData.signature) ? 'pointer' : 'not-allowed',
              opacity: (isWriter || formData.signature) ? 1 : 0.6
            }}
          >
            Submit Form
          </button>
        </form>
        
        <p style={{ fontSize: '14px', color: '#666', textAlign: 'center' }}>
          * Name/Email: Editable only by writer. Signature: Editable by anyone.<br />
          * Test: Close/refresh writer device—reader auto-becomes writer in seconds.
        </p>
      </header>
    </div>
  );
}

export default App;