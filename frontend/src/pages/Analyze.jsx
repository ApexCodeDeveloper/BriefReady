import { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Loader2,
  Send,
  Sparkles,
  ClipboardList,
  ShieldCheck,
} from 'lucide-react';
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
const MIN_TEXT_LENGTH = 30;
const MIN_TITLE_LENGTH = 4;

const EXAMPLE_REQUESTS = [
  {
    label: 'SaaS landing page',
    title: 'Marketing website for B2B SaaS product',
    channel: 'email',
    text: `Hi, we need a new marketing website for our B2B SaaS product.

We want a modern homepage, pricing page, and a contact/demo request form. The site should feel professional and trustworthy, and it must work well on mobile.

We also need basic SEO setup and fast loading speed. Can you include a blog section too?

We would like to launch ASAP, ideally this month. Our budget is limited but we can discuss.`,
  },
  {
    label: 'E-commerce redesign',
    title: 'E-commerce store redesign',
    channel: 'whatsapp',
    text: `Hello! I run a small clothing boutique and my current online store looks outdated.

I need a redesign for the shop. Customers should be able to browse products, add to cart, and checkout easily. Please make the design clean and user-friendly.

We need product pages, a size guide, and order confirmation emails. It should also connect to Instagram somehow.

Not sure about payment methods yet - maybe card and Apple Pay. We need this before summer.`,
  },
  {
    label: 'Internal dashboard',
    title: 'Internal operations dashboard',
    channel: 'manual',
    text: `We need an internal dashboard for our operations team to track client projects.

The dashboard should show project status, upcoming deadlines, and who is assigned. Managers need a way to filter by client and export a weekly report.

It should be secure and only accessible to employees. We currently use Google Sheets.

Timeline: next quarter. No design yet.`,
  },
];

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
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const submitLockRef = useRef(false);

  const validate = () => {
    const next = {};
    const trimmedTitle = title.trim();
    const trimmedText = requestText.trim();

    if (!trimmedTitle) next.title = 'Project title is required.';
    else if (trimmedTitle.length < MIN_TITLE_LENGTH)
      next.title = `Title should be at least ${MIN_TITLE_LENGTH} characters.`;

    if (!trimmedText) next.requestText = 'Client request text is required.';
    else if (trimmedText.length < MIN_TEXT_LENGTH)
      next.requestText = `Please provide more detail (at least ${MIN_TEXT_LENGTH} characters) so the analysis is meaningful.`;
    else if (trimmedText.length > MAX_TEXT_LENGTH)
      next.requestText = `Request is too long (max ${MAX_TEXT_LENGTH} characters).`;

    return next;
  };

  const applyExample = (example) => {
    setTitle(example.title);
    setRequestText(example.text);
    setSourceChannel(example.channel);
    setError('');
    setFieldErrors({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || submitLockRef.current) return;

    setError('');
    const nextErrors = validate();
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setError('Please fix the highlighted fields before analysing.');
      return;
    }

    submitLockRef.current = true;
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

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(data.detail || 'Analysis failed. Please try again.');
        return;
      }

      setSubmitted(true);
      navigate(`/result/${data.id}`);
    } catch (err) {
      setError(err.message || 'An unexpected error occurred. Please check your connection and try again.');
    } finally {
      setLoading(false);
      submitLockRef.current = false;
    }
  };

  const titleChars = title.trim().length;
  const textChars = requestText.length;

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <h1>New Analysis</h1>
          <p>
            Paste a real client request. BriefReady will extract evidence-backed requirements, flag
            uncertainty, and generate clarification questions.
          </p>
        </div>
      </div>

      <div className={styles.layout}>
        <div className={styles.card}>
          {submitted ? (
            <div className={styles.successState}>
              <CheckCircle2 size={48} className={styles.successIcon} />
              <h2>Analysis complete</h2>
              <p>Your request was analysed. Opening the project workspace...</p>
              <button className={styles.primaryBtn} type="button" onClick={() => navigate('/projects')}>
                Go to projects
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className={styles.form} noValidate>
              {error && (
                <div className={styles.error} role="alert">
                  <AlertTriangle size={18} />
                  <span>{error}</span>
                </div>
              )}

              <div className={styles.fieldGroup}>
                <div className={styles.labelRow}>
                  <label className={styles.label} htmlFor="project-title">Project title</label>
                  <span className={styles.hint}>{titleChars}/200</span>
                </div>
                <input
                  id="project-title"
                  type="text"
                  placeholder="e.g. E-commerce website for boutique store"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (fieldErrors.title) setFieldErrors((p) => ({ ...p, title: '' }));
                  }}
                  maxLength={200}
                  aria-invalid={Boolean(fieldErrors.title)}
                  aria-describedby={fieldErrors.title ? 'title-error' : undefined}
                  disabled={loading}
                  required
                />
                {fieldErrors.title && <p id="title-error" className={styles.fieldError}>{fieldErrors.title}</p>}
              </div>

              <div className={styles.fieldGroup}>
                <div className={styles.labelRow}>
                  <label className={styles.label} htmlFor="request-text">Client request</label>
                  <span className={`${styles.hint} ${textChars > MAX_TEXT_LENGTH ? styles.hintDanger : ''}`}>
                    {textChars}/{MAX_TEXT_LENGTH}
                  </span>
                </div>
                <textarea
                  id="request-text"
                  placeholder="Paste the full client message here (email, WhatsApp, brief, notes). Include goals, features, constraints, and any deadlines or budget mentions if the client provided them."
                  value={requestText}
                  onChange={(e) => {
                    setRequestText(e.target.value);
                    if (fieldErrors.requestText) setFieldErrors((p) => ({ ...p, requestText: '' }));
                  }}
                  maxLength={MAX_TEXT_LENGTH}
                  rows={13}
                  aria-invalid={Boolean(fieldErrors.requestText)}
                  aria-describedby={fieldErrors.requestText ? 'request-error' : undefined}
                  disabled={loading}
                  required
                />
                {fieldErrors.requestText ? (
                  <p id="request-error" className={styles.fieldError}>{fieldErrors.requestText}</p>
                ) : (
                  <p className={styles.fieldHelp}>
                    Tip: include the original wording. BriefReady uses it as evidence for confirmed requirements.
                  </p>
                )}
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.label} htmlFor="source-channel">Source channel</label>
                <div className={styles.channelSelect}>
                  <select
                    id="source-channel"
                    value={sourceChannel}
                    onChange={(e) => setSourceChannel(e.target.value)}
                    disabled={loading}
                  >
                    {SOURCE_CHANNELS.map((ch) => (
                      <option key={ch.value} value={ch.value}>
                        {ch.label}
                      </option>
                    ))}
                  </select>
                </div>
                <p className={styles.fieldHelp}>Helps track where requests come from in Insights.</p>
              </div>

              <button type="submit" className={styles.submitBtn} disabled={loading}>
                {loading ? <Loader2 size={20} className={styles.loader} /> : <Send size={20} />}
                {loading ? 'Analysing request...' : 'Analyse request'}
              </button>

              {loading && (
                <div className={styles.loadingNote} aria-live="polite">
                  <Loader2 size={16} className={styles.loader} />
                  <span>
                    Analysis in progress. This can take a moment. Please don’t close or resubmit the form.
                  </span>
                </div>
              )}
            </form>
          )}
        </div>

        <aside className={styles.sidePanel}>
          <div className={styles.sideCard}>
            <div className={styles.sideCardHeader}>
              <Sparkles size={16} />
              <h2>Try an example</h2>
            </div>
            <p className={styles.sideText}>Load a sample request to see how BriefReady classifies requirements.</p>
            <div className={styles.exampleList}>
              {EXAMPLE_REQUESTS.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  className={styles.exampleBtn}
                  onClick={() => applyExample(ex)}
                  disabled={loading}
                >
                  <span>{ex.label}</span>
                  <span className={styles.exampleMeta}>{ex.channel}</span>
                </button>
              ))}
            </div>
          </div>

          <div className={styles.sideCard}>
            <div className={styles.sideCardHeader}>
              <ClipboardList size={16} />
              <h2>What you’ll get</h2>
            </div>
            <ul className={styles.checkList}>
              <li><CheckCircle2 size={14} /> Confirmed requirements with source evidence</li>
              <li><AlertTriangle size={14} /> Unclear items that need clarification</li>
              <li><FileText size={14} /> Missing information and client questions</li>
              <li><ShieldCheck size={14} /> An editable brief you can export as PDF</li>
            </ul>
          </div>

          <div className={styles.sideCardMuted}>
            <p className={styles.sideTextSmall}>
              <strong>After analysis:</strong> a project is saved to your workspace. You can review evidence,
              resolve questions, edit the brief, and export it. AI suggestions are never treated as confirmed facts.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}