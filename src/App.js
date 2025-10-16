import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue, set } from 'firebase/database';
import './App.css'; // Optional: Keep for basic styling

// Paste your firebaseConfig here from Step 4
// Import the functions you need from the SDKs you need
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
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
const analytics = getAnalytics(app);

const database = getDatabase(app);

// Unique path for this form instance (change if multiple POCs)
const FORM_PATH = 'shared-form/fields';

function App() {
  const [formData, setFormData] = useState({ name: '', email: '' });
  const [isConnected, setIsConnected] = useState(false); // Optional: Track connection

  useEffect(() => {
    const formRef = ref(database, FORM_PATH);
    
    // Listen for real-time changes
    const unsubscribe = onValue(formRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setFormData(data);
      }
      setIsConnected(true); // Mark as connected
    }, (error) => {
      console.error('Firebase error:', error);
      setIsConnected(false);
    });

    // Cleanup on unmount
    return () => unsubscribe();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const updatedData = { ...formData, [name]: value };
    setFormData(updatedData);

    // Sync to Firebase (triggers other devices)
    set(ref(database, FORM_PATH), updatedData)
      .catch((error) => console.error('Sync error:', error));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    alert(`Form Submitted!\nName: ${formData.name}\nEmail: ${formData.email}`);
    // In a real app, send to backend or save.
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>Shared Form POC (Real-Time Sync)</h1>
        <p>Status: {isConnected ? 'Connected to Firebase' : 'Connecting...'}</p>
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
              onChange={handleChange}
              placeholder="Enter your name"
              style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '4px' }}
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
              onChange={handleChange}
              placeholder="Enter your email"
              style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '4px' }}
              required
            />
          </div>
          <button
            type="submit"
            style={{
              width: '100%',
              padding: '10px',
              backgroundColor: '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              fontSize: '16px',
              cursor: 'pointer'
            }}
          >
            Submit Form
          </button>
        </form>
        <p style={{ fontSize: '14px', color: '#666', textAlign: 'center' }}>
          * Open on another device/browser to see real-time sync. Changes update instantly!
        </p>
      </header>
    </div>
  );
}

export default App;