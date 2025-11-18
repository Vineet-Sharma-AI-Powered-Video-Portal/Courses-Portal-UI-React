'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';

export default function TokenModal() {
  const [showModal, setShowModal] = useState(false);
  const [inputToken, setInputToken] = useState('');
  const { token, setToken } = useAuth();

  useEffect(() => {
    setInputToken(token || '');
  }, [token]);
    
  const saveToken = () => {
    if (!inputToken) return alert('Please enter a token');
    setToken(inputToken);
    //alert('Token saved!');
    setShowModal(false);
  };

  return (
    <div>
      {/* Link to open modal */}
      <a
        href="#"
        onClick={(e) => {
          e.preventDefault();
          setShowModal(true);
        }}
        style={{ marginBottom: 20, display: 'inline-block', color: 'blue', textDecoration: 'underline' }}
      >
        Enter Token
      </a>

      {/* Modal */}
      {showModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 9999,
          }}
        >
          <div
            style={{
              backgroundColor: '#fff',
              padding: 20,
              borderRadius: 8,
              minWidth: 300,
            }}
          >
            <h3>Enter Token</h3>
            <input
              type="text"
              value={inputToken}
              onChange={(e) => setInputToken(e.target.value)}
              style={{ padding: 8, width: '100%', marginBottom: 10 }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button onClick={() => setShowModal(false)} style={{ padding: '6px 12px' }}>
                Cancel
              </button>
              <button onClick={saveToken} style={{ padding: '6px 12px' }}>
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
