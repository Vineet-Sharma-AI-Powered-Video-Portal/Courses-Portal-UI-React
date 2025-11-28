'use client';
import React, { useEffect, useRef, useState } from 'react';
import { ProgressSpinner } from 'primereact/progressspinner';
import { fetchWithAuth } from '@/utils/fetchWithAuth';
import { useAuth } from '@/context/AuthContext';

export default function Transcript({ active, currentTime, handleSeek }) {
  const [parsedTranscript, setParsedTranscript] = useState([]);
  const [loading, setLoading] = useState(false);
  const lineRefs = useRef({});
  const transcriptContainerRef = useRef(null);
  const { token } = useAuth();

  const activeLine = parsedTranscript.find((l) => currentTime >= l.start && currentTime <= l.end);

  // --- fetch transcript ---

  useEffect(() => {
    // if (!active?._id || !token) {
    //   setParsedTranscript([]);
    //   setLoading(false);
    //   return;
    // }
    let mounted = true;

    (async () => {
      try {
        setLoading(true);
        setParsedTranscript([]);
        const res = await fetchWithAuth(
          //`http://localhost:8000/api/v1/course-contents/${active._id}`,
          `http://192.168.1.8:8000/api/v1/course-contents/${active._id}`,
          
          {
            method: 'GET',
            headers: {
              'Custom-Header': 'my_custom_value',
            },
          }
        );
        const data = await res.json();
        const parsed = parseVTT(data.lessonTranscript || '');
        if (!mounted) return;
        setParsedTranscript(parsed);
      } catch (err) {
        console.error('Error fetching transcript', err);
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [active?._id, token]);

  // scroll active line
  useEffect(() => {
    if (!activeLine) return;
    const el = lineRefs.current[activeLine.start];
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [activeLine]);

  const parseVTT = (text) => {
    if (!text) return [];
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    const entries = [];
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].includes('-->')) {
        const [start, end] = lines[i].split('-->').map((t) => t.trim());
        const caption = lines[i + 1] || '';
        entries.push({ start: toSeconds(start), end: toSeconds(end), text: caption });
      }
    }
    return entries;
  };

  const toSeconds = (time) => {
    const parts = time.split(':').map(parseFloat);
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return parts[0] * 60 + (parts[1] || 0);
  };

  const formatTimestamp = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return loading ? (
    <div style={{ display: 'flex', justifyContent: 'center', padding: 20 }}>
      <ProgressSpinner style={{ width: 40, height: 40 }} />
    </div>
  ) : parsedTranscript.length ? (
    <div ref={transcriptContainerRef}>
      {parsedTranscript.map((line, i) => (
        <div
          key={i}
          ref={(el) => (lineRefs.current[line.start] = el)}
          onClick={() => handleSeek(line.start)}
          style={{
            padding: '6px 8px',
            marginBottom: 8,
            cursor: 'pointer',
            background: activeLine && activeLine.start === line.start ? '#e6f4ff' : 'transparent',
            fontWeight: activeLine && activeLine.start === line.start ? 700 : 500,
            borderRadius: 4,
          }}
        >
          <span style={{ color: '#666', marginRight: 8, fontSize: 12 }}>
            {formatTimestamp(line.start)}
          </span>
          <span style={{ fontSize: 14 }}>{line.text}</span>
        </div>
      ))}
    </div>
  ) : (
    <div style={{ color: '#666', textAlign: 'center', padding: 20 }}>No transcript available.</div>
  );
}
