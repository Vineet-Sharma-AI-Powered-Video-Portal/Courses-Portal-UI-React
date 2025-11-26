'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';

export default function TokenModal() {
  const [showModal, setShowModal] = useState(false);
  const [inputToken, setInputToken] = useState('');
  const { token, isAuthenticated, user, setToken, setUser } = useAuth();

  useEffect(() => {
    setInputToken(token || '');
  }, [token]);
    
  const saveToken = () => {
    if (!inputToken) return alert('Please enter a token');
    setToken(inputToken);
    setShowModal(false);
  };

  const setDefauleUser = () =>
  {
    console.log('Setting Tken')

    let moquser = JSON.parse(`{
            "_id": "6925bc3fe99ada6b1d519a83",
            "provider": "google",
            "email": "kundusudeshna.pune@gmail.com",
            "name": "Sudeshna Kundu",
            "first_name": "Sudeshna",
            "last_name": "Kundu",
            "picture": "https://lh3.googleusercontent.com/a/ACg8ocKbx5QXcNHgigbPeJ_rID1TwF7EKL5XRtUKdBqhuWOHqk-Bbf2S=s96-c",
            "locale": "",
            "is_active": true,
            "last_login": "2025-11-25T19:25:01.616000",
            "created_at": "2025-11-25T14:25:03.687000",
            "updated_at": "2025-11-25T19:25:01.616000",
            "roles": [
                "learner"
            ],
            "is_admin": false
        }`);
      console.log(moquser);
    setUser(moquser);
    setToken('');
    //isAuthenticated=true;
    console.log(user);
  }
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
              <button onClick={setDefauleUser} style={{ padding: '6px 12px' }}>
                Set Defaule User
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
