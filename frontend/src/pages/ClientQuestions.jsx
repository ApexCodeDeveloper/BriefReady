import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { fetchUserProjectsWithAnalyses } from '../services/projects';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingState } from '../components/ui/LoadingState';
import { ErrorState } from '../components/ui/ErrorState';
import { Check, Copy, MessageSquareMore, Search, ExternalLink } from 'lucide-react';
import styles from './WorkspacePages.module.css';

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
  const [resolvedMap, setResolvedMap] = useState({});

  const storageKey = user ? `briefready_resolved_questions_${user.id}` : null;

  useEffect(() => {
    if (!storageKey) return;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setResolvedMap(JSON.parse(saved));
    } catch {
      // Ignore malformed local storage
    }
  }, [storageKey]);

  async function loadQuestions() {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchUserProjectsWithAnalyses(user.id);
      setProjects(data.filter((p) => (p.latestAnalysis?.client_questions || []).length > 0));
    } catch (err) {
      setError(err.message || 'Failed to load client questions.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadQuestions();
  }, [user]);

  const toggleResolved = (key) => {
    setResolvedMap((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (storageKey) {
        localStorage.setItem(storageKey, JSON.stringify(next));
      }
      return next;
    });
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
        const questions = (p.latestAnalysis.client_questions || [])
          .map((item, idx) => {
            const key = `${p.latestAnalysis.id}-${idx}`;
            return {
              ...item,
              key,
              isResolved: Boolean(resolvedMap[key]),
            };
          })
          .filter((item) => {
            if (priorityFilter !== 'all' && item.priority?.toLowerCase() !== priorityFilter) {
              return false;
            }
            if (statusFilter === 'open' && item.isResolved) return false;
            if (statusFilter === 'resolved' && !item.isResolved) return false;
            if (qLower) {
              return (
                item.question?.toLowerCase().includes(qLower) ||
                item.related_to?.toLowerCase().includes(qLower) ||
                p.title?.toLowerCase().includes(qLower)
              );
            }
            return true;
          });
        return { project: p, questions };
      })
      .filter((group) => group.questions.length > 0);
  }, [projects, search, priorityFilter, statusFilter, resolvedMap]);

  if (loading) return <LoadingState size="lg" message="Loading client questions..." />;
  if (error) return <ErrorState title="Could not load questions" description={error} onRetry={loadQuestions} />;

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1>Client Questions</h1>
          <p>Clarification questions generated from unclear and missing requirements.</p>
        </div>
      </div>

      <Card className={styles.cardPad}>
        <div className={styles.toolbar}>
          <div className={styles.searchInputWrap}>
            <Search size={15} className={styles.searchIcon} />
            <input
              type="text"
              className={`${styles.input} ${styles.inputWithIcon}`}
              placeholder="Search questions, requirements, or projects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className={`${styles.select} ${styles.selectCompact}`}
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter by priority"
          >
            <option value="all">All priorities</option>
            <option value="high">High priority</option>
            <option value="medium">Medium priority</option>
            <option value="low">Low priority</option>
          </select>

          <select
            className={`${styles.select} ${styles.selectCompact}`}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by resolution status"
          >
            <option value="all">All states</option>
            <option value="open">Open only</option>
            <option value="resolved">Resolved only</option>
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
                ? 'Analyse a client request to generate prioritised clarification questions.'
                : 'Try changing your search, priority, or status filter.'
            }
            action={projects.length === 0 ? () => navigate('/analyze') : undefined}
            actionLabel={projects.length === 0 ? 'New Analysis' : undefined}
          />
        </Card>
      ) : (
        <div className={styles.stack}>
          {grouped.map(({ project, questions }) => {
            const allText = questions.map((q, i) => `${i + 1}. [${q.priority}] ${q.question}`).join('\n');
            const openCount = questions.filter((q) => !q.isResolved).length;

            return (
              <Card key={project.id} className={styles.cardPad}>
                <div className={styles.stack}>
                  <div className={styles.rowBetween}>
                    <div>
                      <div className={styles.rowGap}>
                        <strong style={{ fontSize: '1rem' }}>{project.title}</strong>
                        <Badge variant="secondary">{openCount} open</Badge>
                      </div>
                      <div className={styles.muted}>{questions.length} matching questions</div>
                    </div>
                    <div className={styles.rowGap}>
                      <Link to={`/projects/${project.id}?tab=questions`}>
                        <Button variant="ghost" size="sm">
                          Workspace
                          <ExternalLink size={13} />
                        </Button>
                      </Link>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCopy(`all-${project.id}`, allText)}
                      >
                        {copiedId === `all-${project.id}` ? <Check size={14} /> : <Copy size={14} />}
                        {copiedId === `all-${project.id}` ? 'Copied all' : 'Copy all'}
                      </Button>
                    </div>
                  </div>

                  <div className={styles.stackSm}>
                    {questions.map((q) => (
                      <div
                        key={q.key}
                        className={styles.rowBetween}
                        style={{
                          padding: '0.75rem',
                          border: '1px solid var(--color-border)',
                          borderRadius: 'var(--radius-md)',
                          background: 'var(--color-bg)',
                        }}
                      >
                        <label
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '0.65rem',
                            flex: 1,
                            cursor: 'pointer',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={q.isResolved}
                            onChange={() => toggleResolved(q.key)}
                            style={{ marginTop: '0.25rem' }}
                          />
                          <div>
                            <p
                              className={q.isResolved ? styles.resolvedText : undefined}
                              style={{ fontSize: '0.88rem', fontWeight: 500 }}
                            >
                              {q.question}
                            </p>
                            <span className={styles.muted}>Related requirement: {q.related_to}</span>
                          </div>
                        </label>

                        <div className={styles.rowGap}>
                          <Badge variant={q.priority?.toLowerCase() || 'secondary'}>
                            {q.priority}
                          </Badge>
                          <Badge variant={q.isResolved ? 'success' : 'secondary'}>
                            {q.isResolved ? 'Resolved' : 'Open'}
                          </Badge>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCopy(q.key, q.question)}
                            aria-label="Copy question"
                          >
                            {copiedId === q.key ? <Check size={14} /> : <Copy size={14} />}
                          </Button>
                        </div>
                      </div>
                    ))}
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
