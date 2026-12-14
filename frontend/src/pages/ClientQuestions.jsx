import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { fetchUserProjectsWithAnalyses, saveAnalysisQuestions } from '../services/projects';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingState } from '../components/ui/LoadingState';
import { ErrorState } from '../components/ui/ErrorState';
import { Check, Copy, MessageSquareMore, Search, ExternalLink, Plus, Save, X } from 'lucide-react';
import styles from './WorkspacePages.module.css';

function normalizeQuestions(questions = [], analysisId = '') {
  return (questions || []).map((q, idx) => ({
    id: q.id || `${analysisId}-q-${idx + 1}`,
    question: q.question || '',
    priority: (q.priority || 'medium').toLowerCase(),
    related_to: q.related_to || 'General',
    related_requirement_id: q.related_requirement_id || null,
    status: q.status || (q.isResolved ? 'resolved' : 'open'),
    answer: q.answer || '',
  }));
}

export function ClientQuestions() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [copiedId, setCopiedId] = useState('');
  const [savingId, setSavingId] = useState('');
  const [editingKey, setEditingKey] = useState('');
  const [drafts, setDrafts] = useState({});
  const [newQuestion, setNewQuestion] = useState({});

  async function loadQuestions() {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchUserProjectsWithAnalyses(user.id);
      const withAnalyses = data
        .filter((p) => p.latestAnalysis)
        .map((p) => ({
          ...p,
          latestAnalysis: {
            ...p.latestAnalysis,
            client_questions: normalizeQuestions(p.latestAnalysis.client_questions, p.latestAnalysis.id),
          },
        }));
      setProjects(withAnalyses);
    } catch (err) {
      setError(err.message || 'Failed to load client questions.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadQuestions();
  }, [user]);

  const persistQuestions = async (projectId, analysisId, nextQuestions) => {
    setSavingId(projectId);
    setError('');
    try {
      const updated = await saveAnalysisQuestions(analysisId, user.id, nextQuestions);
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? {
                ...p,
                latestAnalysis: {
                  ...p.latestAnalysis,
                  ...updated,
                  client_questions: normalizeQuestions(updated.client_questions, analysisId),
                },
              }
            : p,
        ),
      );
    } catch (err) {
      setError(err.message || 'Failed to save question update.');
    } finally {
      setSavingId('');
    }
  };

  const updateQuestion = async (project, questionId, patch) => {
    const analysis = project.latestAnalysis;
    const nextQuestions = (analysis.client_questions || []).map((q) =>
      q.id === questionId ? { ...q, ...patch } : q,
    );
    await persistQuestions(project.id, analysis.id, nextQuestions);
  };

  const addQuestion = async (project) => {
    const draft = newQuestion[project.id] || {};
    const text = (draft.question || '').trim();
    if (!text) return;
    const analysis = project.latestAnalysis;
    const next = [
      ...(analysis.client_questions || []),
      {
        id: `q-custom-${Date.now()}`,
        question: text,
        priority: (draft.priority || 'medium').toLowerCase(),
        related_to: (draft.related_to || 'Custom').trim() || 'Custom',
        related_requirement_id: null,
        status: 'open',
        answer: '',
      },
    ];
    await persistQuestions(project.id, analysis.id, next);
    setNewQuestion((prev) => ({ ...prev, [project.id]: { question: '', priority: 'medium', related_to: '' } }));
  };

  const handleCopy = async (id, text) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(''), 1800);
  };

  const grouped = useMemo(() => {
    const qLower = search.trim().toLowerCase();
    return projects
      .map((p) => {
        const questions = (p.latestAnalysis?.client_questions || []).filter((item) => {
          if (priorityFilter !== 'all' && item.priority?.toLowerCase() !== priorityFilter) return false;
          if (statusFilter === 'open' && item.status === 'resolved') return false;
          if (statusFilter === 'answered' && item.status !== 'answered') return false;
          if (statusFilter === 'resolved' && item.status !== 'resolved') return false;
          if (qLower) {
            return (
              item.question?.toLowerCase().includes(qLower) ||
              item.related_to?.toLowerCase().includes(qLower) ||
              item.answer?.toLowerCase().includes(qLower) ||
              p.title?.toLowerCase().includes(qLower)
            );
          }
          return true;
        });
        return { project: p, questions };
      })
      .filter((group) => group.questions.length > 0 || (search.trim() === '' && priorityFilter === 'all' && statusFilter === 'all'));
  }, [projects, search, priorityFilter, statusFilter]);

  if (loading) return <LoadingState size="lg" message="Loading client questions..." />;
  if (error && projects.length === 0) return <ErrorState title="Could not load questions" description={error} onRetry={loadQuestions} />;

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1>Client Questions</h1>
          <p>Track clarification questions, record client answers, and resolve items when requirements are clear.</p>
        </div>
      </div>

      {error && <div className={styles.bannerError}>{error}</div>}

      <Card className={styles.cardPad}>
        <div className={styles.toolbar}>
          <div className={styles.searchInputWrap}>
            <Search size={15} className={styles.searchIcon} />
            <input
              type="text"
              className={`${styles.input} ${styles.inputWithIcon}`}
              placeholder="Search questions, answers, requirements, or projects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select className={`${styles.select} ${styles.selectCompact}`} value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} aria-label="Filter by priority">
            <option value="all">All priorities</option>
            <option value="high">High priority</option>
            <option value="medium">Medium priority</option>
            <option value="low">Low priority</option>
          </select>

          <select className={`${styles.select} ${styles.selectCompact}`} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status">
            <option value="all">All statuses</option>
            <option value="open">Open</option>
            <option value="answered">Answered</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>
      </Card>

      {grouped.length === 0 ? (
        <Card className={styles.cardPad}>
          <EmptyState
            icon={MessageSquareMore}
            title={projects.length === 0 ? 'No client questions yet' : 'No matching questions'}
            description={
              projects.length === 0
                ? 'Analyse a client request to generate clarification questions, then track answers here.'
                : 'Try changing your search, priority, or status filter.'
            }
            action={projects.length === 0 ? () => navigate('/analyze') : undefined}
            actionLabel={projects.length === 0 ? 'New Analysis' : undefined}
          />
        </Card>
      ) : (
        <div className={styles.stack}>
          {grouped.map(({ project, questions }) => {
            const allQuestions = project.latestAnalysis?.client_questions || [];
            const openCount = allQuestions.filter((q) => q.status !== 'resolved').length;
            const allText = questions
              .map((q, i) => `${i + 1}. [${q.priority}] (${q.status}) ${q.question}${q.answer ? `\n   Answer: ${q.answer}` : ''}`)
              .join('\n');
            const draft = newQuestion[project.id] || { question: '', priority: 'medium', related_to: '' };

            return (
              <Card key={project.id} className={styles.cardPad}>
                <div className={styles.stack}>
                  <div className={styles.rowBetween}>
                    <div>
                      <div className={styles.rowGap}>
                        <strong style={{ fontSize: '1rem' }}>{project.title}</strong>
                        <Badge variant="secondary">{openCount} open</Badge>
                        {savingId === project.id && <span className={styles.muted}>Saving…</span>}
                      </div>
                      <div className={styles.muted}>{allQuestions.length} total questions</div>
                    </div>
                    <div className={styles.rowGap}>
                      <Link to={`/projects/${project.id}?tab=questions`}>
                        <Button variant="ghost" size="sm">
                          Workspace
                          <ExternalLink size={13} />
                        </Button>
                      </Link>
                      <Button variant="outline" size="sm" onClick={() => handleCopy(`all-${project.id}`, allText)} disabled={questions.length === 0}>
                        {copiedId === `all-${project.id}` ? <Check size={14} /> : <Copy size={14} />}
                        {copiedId === `all-${project.id}` ? 'Copied' : 'Copy visible'}
                      </Button>
                    </div>
                  </div>

                  <div className={styles.stackSm}>
                    {questions.map((q) => {
                      const isEditing = editingKey === `${project.id}:${q.id}`;
                      const editDraft = drafts[`${project.id}:${q.id}`] || q;
                      return (
                        <div key={q.id} style={{ padding: '0.85rem', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', background: 'var(--color-bg)' }}>
                          <div className={styles.rowBetween} style={{ alignItems: 'flex-start' }}>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              {isEditing ? (
                                <div className={styles.stackSm}>
                                  <input
                                    className={styles.input}
                                    value={editDraft.question}
                                    onChange={(e) => setDrafts((p) => ({ ...p, [`${project.id}:${q.id}`]: { ...editDraft, question: e.target.value } }))}
                                    placeholder="Question"
                                  />
                                  <div className={styles.rowGap}>
                                    <input
                                      className={styles.input}
                                      style={{ maxWidth: 260 }}
                                      value={editDraft.related_to || ''}
                                      onChange={(e) => setDrafts((p) => ({ ...p, [`${project.id}:${q.id}`]: { ...editDraft, related_to: e.target.value } }))}
                                      placeholder="Related requirement"
                                    />
                                    <select
                                      className={`${styles.select} ${styles.selectCompact}`}
                                      value={editDraft.priority || 'medium'}
                                      onChange={(e) => setDrafts((p) => ({ ...p, [`${project.id}:${q.id}`]: { ...editDraft, priority: e.target.value } }))}
                                    >
                                      <option value="high">High</option>
                                      <option value="medium">Medium</option>
                                      <option value="low">Low</option>
                                    </select>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <p className={q.status === 'resolved' ? styles.resolvedText : undefined} style={{ fontSize: '0.88rem', fontWeight: 500, marginBottom: '0.2rem' }}>
                                    {q.question}
                                  </p>
                                  <span className={styles.muted}>Related to: {q.related_to || 'General'}</span>
                                </>
                              )}
                            </div>
                            <div className={styles.rowGap}>
                              <Badge variant={q.priority || 'secondary'}>{q.priority}</Badge>
                              <Badge variant={q.status === 'resolved' ? 'success' : q.status === 'answered' ? 'accent' : 'secondary'}>
                                {q.status}
                              </Badge>
                              <Button variant="ghost" size="sm" onClick={() => handleCopy(q.id, q.question)} aria-label="Copy question">
                                {copiedId === q.id ? <Check size={14} /> : <Copy size={14} />}
                              </Button>
                            </div>
                          </div>

                          <div style={{ marginTop: '0.65rem' }}>
                            <label className={styles.fieldLabel}>Client answer / notes</label>
                            <textarea
                              className={styles.textarea}
                              rows={2}
                              placeholder="Record the client's response..."
                              value={q.answer || ''}
                              onChange={(e) => {
                                const value = e.target.value;
                                setProjects((prev) => prev.map((p) => p.id !== project.id ? p : ({
                                  ...p,
                                  latestAnalysis: {
                                    ...p.latestAnalysis,
                                    client_questions: p.latestAnalysis.client_questions.map((qq) => qq.id === q.id ? { ...qq, answer: value, status: qq.status === 'resolved' ? 'resolved' : (value.trim() ? 'answered' : 'open') } : qq),
                                  },
                                })));
                              }}
                              onBlur={(e) => {
                                const answer = e.target.value;
                                const status = q.status === 'resolved' ? 'resolved' : (answer.trim() ? 'answered' : 'open');
                                updateQuestion(project, q.id, { answer, status, answer_updated_at: new Date().toISOString() });
                              }}
                            />
                          </div>

                          <div className={styles.rowBetween} style={{ marginTop: '0.65rem' }}>
                            <div className={styles.rowGap}>
                              <select
                                className={`${styles.select} ${styles.selectCompact}`}
                                value={q.status}
                                onChange={(e) => updateQuestion(project, q.id, { status: e.target.value, status_updated_at: new Date().toISOString() })}
                                aria-label="Question status"
                              >
                                <option value="open">Open</option>
                                <option value="answered">Answered</option>
                                <option value="resolved">Resolved</option>
                              </select>
                              {q.status !== 'resolved' && (
                                <Button variant="outline" size="sm" onClick={() => updateQuestion(project, q.id, { status: 'resolved', status_updated_at: new Date().toISOString() })}>
                                  Mark resolved
                                </Button>
                              )}
                            </div>
                            <div className={styles.rowGap}>
                              {isEditing ? (
                                <>
                                  <Button
                                    variant="primary"
                                    size="sm"
                                    onClick={async () => {
                                      await updateQuestion(project, q.id, {
                                        question: editDraft.question.trim() || q.question,
                                        related_to: editDraft.related_to || q.related_to,
                                        priority: editDraft.priority || q.priority,
                                      });
                                      setEditingKey('');
                                    }}
                                  >
                                    <Save size={13} /> Save
                                  </Button>
                                  <Button variant="ghost" size="sm" onClick={() => setEditingKey('')}>
                                    <X size={13} /> Cancel
                                  </Button>
                                </>
                              ) : (
                                <Button variant="ghost" size="sm" onClick={() => { setEditingKey(`${project.id}:${q.id}`); setDrafts((p) => ({ ...p, [`${project.id}:${q.id}`]: { ...q } })); }}>
                                  Edit
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '0.85rem', marginTop: '0.25rem' }}>
                    <div className={styles.fieldLabel} style={{ marginBottom: '0.5rem' }}>Add custom question</div>
                    <div className={styles.rowGap} style={{ alignItems: 'flex-start' }}>
                      <input
                        className={styles.input}
                        placeholder="Add a clarification question..."
                        value={draft.question || ''}
                        onChange={(e) => setNewQuestion((p) => ({ ...p, [project.id]: { ...draft, question: e.target.value } }))}
                        style={{ flex: 1, minWidth: 180 }}
                      />
                      <input
                        className={styles.input}
                        placeholder="Related to"
                        value={draft.related_to || ''}
                        onChange={(e) => setNewQuestion((p) => ({ ...p, [project.id]: { ...draft, related_to: e.target.value } }))}
                        style={{ maxWidth: 180 }}
                      />
                      <select
                        className={`${styles.select} ${styles.selectCompact}`}
                        value={draft.priority || 'medium'}
                        onChange={(e) => setNewQuestion((p) => ({ ...p, [project.id]: { ...draft, priority: e.target.value } }))}
                      >
                        <option value="high">High</option>
                        <option value="medium">Medium</option>
                        <option value="low">Low</option>
                      </select>
                      <Button variant="outline" size="sm" onClick={() => addQuestion(project)} disabled={savingId === project.id || !(draft.question || '').trim()}>
                        <Plus size={14} /> Add
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
