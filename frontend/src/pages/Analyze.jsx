import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { AlertTriangle, FileText, Send, Loader2 } from 'lucide-react';
import styles from './Analyze.module.css';

const SOURCE_CHANNELS = [
  { value: 'manual', label: 'Manual entry' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'telegram', label: 'Telegram' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'email', label: 'Email' },
  { value: 'other', label: 'Other' },
];

const MAX_TEXT_LENGTH = 10000;

export function Analyze() {
  useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialChannel = SOURCE_CHANNELS.some((c) => c.value === searchParams.get('channel'))
    ? searchParams.get('channel')
    : 'manual';
  const [title, setTitle] = useState('');
  const [requestText, setRequestText] = useState('');
  const [sourceChannel, setSourceChannel] = useState(initialChannel);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');

    if (!title.trim()) {
      setError('Please enter a project title.');
      return;
    }
    if (!requestText.trim()) {
      setError('Please paste the client request.');
      return;
    }
    if (requestText.length > MAX_TEXT_LENGTH) {
      setError(`Request is too long (max ${MAX_TEXT_LENGTH} characters).`);
      return;
    }

    setLoading(true);

    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
      const token = (await supabase.auth.getSession()).data.session?.access_token;

      if (!token) {
        setError('You must be logged in to submit an analysis.');
        return;
      }

      const response = await fetch(`${API_URL}/api/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: title.trim(),
          request_text: requestText.trim(),
          source_channel: sourceChannel,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.detail || 'Analysis failed. Please try again.');
        return;
      }

      setSubmitted(true);
      navigate(`/result/${data.id}`);
    } catch (err) {
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <h1>New Analysis</h1>
          <p>Submit a client project request for AI analysis</p>
        </div>
      </div>

      <div className={styles.card}>
        {submitted ? (
          <div className={styles.successState}>
            <FileText size={48} className={styles.successIcon} />
            <h2>Analysis complete</h2>
            <p>Your project request has been analysed. View the results below.</p>
            <button
              className={styles.primaryBtn}
              onClick={() => navigate('/dashboard')}
            >
              Back to dashboard
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className={styles.form}>
            {error && (
              <div className={styles.error}>
                <AlertTriangle size={18} />
                {error}
              </div>
            )}

            <div className={styles.fieldGroup}>
              <label className={styles.label}>Project title</label>
              <input
                type="text"
                placeholder="e.g. E-commerce website for boutique store"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={200}
                required
              />
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.label}>Client request</label>
              <textarea
                placeholder="Paste the complete client project request here..."
                value={requestText}
                onChange={(e) => setRequestText(e.target.value)}
                maxLength={MAX_TEXT_LENGTH}
                rows={12}
                required
              />
              <div className={styles.charCount}>
                {requestText.length}/{MAX_TEXT_LENGTH}
              </div>
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.label}>Source channel</label>
              <div className={styles.channelSelect}>
                <select
                  value={sourceChannel}
                  onChange={(e) => setSourceChannel(e.target.value)}
                >
                  {SOURCE_CHANNELS.map((ch) => (
                    <option key={ch.value} value={ch.value}>
                      {ch.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              className={styles.submitBtn}
              disabled={loading}
            >
              {loading ? <Loader2 size={20} className={styles.loader} /> : <Send size={20} />}
              {loading ? 'Analysing...' : 'Analyse request'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}