import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { fetchProjectById, saveEditedBrief } from '../services/projects';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingState } from '../components/ui/LoadingState';
import { ErrorState } from '../components/ui/ErrorState';
import {
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  MessageSquareMore,
  FileText,
  History,
  LayoutGrid,
  Save,
  ExternalLink,
} from 'lucide-react';
import styles from './ProjectDetails.module.css';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'confirmed', label: 'Confirmed Requirements', icon: CheckCircle2 },
  { id: 'unclear', label: 'Unclear Requirements', icon: AlertTriangle },
  { id: 'missing', label: 'Missing Information', icon: HelpCircle },
  { id: 'questions', label: 'Client Questions', icon: MessageSquareMore },
  { id: 'brief', label: 'Project Brief', icon: FileText },
  { id: 'activity', label: 'Activity History', icon: History },
];

export function ProjectDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = TABS.some((t) => t.id === searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'overview';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [resolvedMap, setResolvedMap] = useState({});
  const [briefDraft, setBriefDraft] = useState(null);
  const [savingBrief, setSavingBrief] = useState(false);
  const [briefMsg, setBriefMsg] = useState('');

  const storageKey = user ? `briefready_resolved_questions_${user.id}` : null;

  useEffect(() => {
    if (!storageKey) return;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setResolvedMap(JSON.parse(saved));
    } catch {
      // Ignore invalid local storage
    }
  }, [storageKey]);

  async function loadProject() {
    if (!id || !user) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchProjectById(id, user.id);
      setProject(data);
      const latest = data?.latestAnalysis;
      if (latest) {
        const src = latest.edited_brief || latest.brief || {};
        setBriefDraft({
          project_overview: src.project_overview || '',
          objectives: src.objectives || [],
          scope: src.scope || [],
          functional_requirements: src.functional_requirements || [],
          technical_constraints: src.technical_constraints || [],
          deliverables: src.deliverables || [],
          constraints: src.constraints || [],
          timeline: src.timeline || 'To be confirmed',
          budget: src.budget || 'To be confirmed',
          open_decisions: src.open_decisions || [],
        });
      }
    } catch (err) {
      setError(err.message || 'Failed to load project workspace.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProject();
  }, [id, user]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setSearchParams({ tab: tabId });
  };

  const toggleResolved = (key) => {
    setResolvedMap((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (storageKey) {
        localStorage.setItem(storageKey, JSON.stringify(next));
      }
      return next;
    });
  };

  const handleSaveBrief = async () => {
    if (!project?.latestAnalysis || !briefDraft) return;
    setSavingBrief(true);
    setBriefMsg('');
    try {
      const updated = await saveEditedBrief(project.latestAnalysis.id, user.id, briefDraft);
      setProject((prev) => ({
        ...prev,
        latestAnalysis: { ...prev.latestAnalysis, ...updated },
      }));
      setBriefMsg('Brief changes saved. Original AI analysis preserved.');
    } catch (err) {
      setBriefMsg(err.message || 'Failed to save brief.');
    } finally {
      setSavingBrief(false);
    }
  };

  const activityEvents = useMemo(() => {
    if (!project) return [];
    const list = [
      {
        id: 'created',
        label: 'Project created',
        detail: `Submitted via ${project.source_channel}`,
        timestamp: project.created_at,
      },
    ];
    for (const analysis of project.analyses || []) {
      list.push({
        id: `analysis-${analysis.id}`,
        label: 'AI analysis completed',
        detail: `${analysis.confirmed_requirements?.length || 0} confirmed, ${analysis.unclear_requirements?.length || 0} unclear, ${analysis.missing_information?.length || 0} missing`,
        timestamp: analysis.created_at,
      });
      if (analysis.edited_brief && analysis.updated_at && analysis.updated_at !== analysis.created_at) {
        list.push({
          id: `edited-${analysis.id}`,
          label: 'Project brief edited',
          detail: 'User-edited brief saved separately from AI output',
          timestamp: analysis.updated_at,
        });
      }
    }
    return list.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }, [project]);

  if (loading) return <LoadingState size="lg" message="Loading project workspace..." />;
  if (error || !project) {
    return (
      <ErrorState
        title="Project not found"
        description={error || 'This project does not exist or you do not have access.'}
        onRetry={loadProject}
      />
    );
  }

  const analysis = project.latestAnalysis;
  const confirmed = analysis?.confirmed_requirements || [];
  const unclear = analysis?.unclear_requirements || [];
  const missing = analysis?.missing_information || [];
  const vague = analysis?.vague_phrases || [];
  const questions = analysis?.client_questions || [];

  return (
    <div className={styles.page}>
      <div className={styles.topRow}>
        <Link to="/projects" className={styles.backLink}>
          <ArrowLeft size={15} />
          All Projects
        </Link>
        {analysis && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(`/briefs?analysis=${analysis.id}`)}
          >
            Open in Document Editor
            <ExternalLink size={14} />
          </Button>
        )}
      </div>

      <Card className={styles.headerCard}>
        <div className={styles.headerTop}>
          <div>
            <div className={styles.badges}>
              <Badge variant="accent">{project.source_channel}</Badge>
              <Badge variant={analysis ? 'success' : 'warning'}>
                {analysis ? 'Analysed' : 'Awaiting analysis'}
              </Badge>
              <span className={styles.metaText}>
                Created {new Date(project.created_at).toLocaleDateString()}
              </span>
            </div>
            <h1 className={styles.title}>{project.title}</h1>
          </div>

          <div className={styles.countsRow}>
            <div className={styles.countPill}>
              <strong>{confirmed.length}</strong>
              <span>Confirmed</span>
            </div>
            <div className={styles.countPill}>
              <strong>{unclear.length}</strong>
              <span>Unclear</span>
            </div>
            <div className={styles.countPill}>
              <strong>{missing.length}</strong>
              <span>Missing</span>
            </div>
            <div className={styles.countPill}>
              <strong>{questions.length}</strong>
              <span>Questions</span>
            </div>
          </div>
        </div>
      </Card>

      <div className={styles.tabBar} role="tablist" aria-label="Project sections">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`${styles.tabBtn} ${isActive ? styles.tabBtnActive : ''}`}
              onClick={() => handleTabChange(tab.id)}
            >
              <tab.icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Overview */}
      {activeTab === 'overview' && (
        <div className={styles.twoCol}>
          <Card className={styles.panel}>
            <h2 className={styles.panelTitle}>Original Client Request</h2>
            <p className={styles.panelSub}>
              Preserved verbatim for evidence and auditability.
            </p>
            <div className={styles.requestBox}>{project.request_text}</div>
          </Card>

          <Card className={styles.panel}>
            <h2 className={styles.panelTitle}>Requirement Summary</h2>
            <p className={styles.panelSub}>
              {project.project_summary || 'No AI summary generated yet.'}
            </p>
            <div className={styles.metaGrid}>
              <div className={styles.metaItem}>
                <span>Source channel</span>
                <strong style={{ textTransform: 'capitalize' }}>{project.source_channel}</strong>
              </div>
              <div className={styles.metaItem}>
                <span>Analysis status</span>
                <strong>{analysis ? 'Completed' : 'Awaiting analysis'}</strong>
              </div>
              <div className={styles.metaItem}>
                <span>Created</span>
                <strong>{new Date(project.created_at).toLocaleString()}</strong>
              </div>
              <div className={styles.metaItem}>
                <span>Analysis runs</span>
                <strong>{project.analyses?.length || 0}</strong>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Tab 2: Confirmed Requirements */}
      {activeTab === 'confirmed' && (
        <Card className={styles.panel}>
          <h2 className={styles.panelTitle}>Confirmed Requirements</h2>
          <p className={styles.panelSub}>
            Explicitly stated in the client request with verbatim source evidence.
          </p>
          {confirmed.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="No confirmed requirements"
              description="No explicit requirements with supporting evidence were found."
            />
          ) : (
            <div className={styles.itemList}>
              {confirmed.map((req, idx) => (
                <div key={idx} className={styles.itemCard}>
                  <div className={styles.itemTop}>
                    <strong>{req.title}</strong>
                    <Badge variant="accent">{req.category}</Badge>
                  </div>
                  <p className={styles.itemDesc}>{req.description}</p>
                  <div className={styles.evidence}>
                    <span>Source evidence:</span> “{req.source_text}”
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Tab 3: Unclear Requirements */}
      {activeTab === 'unclear' && (
        <Card className={styles.panel}>
          <h2 className={styles.panelTitle}>Unclear Requirements</h2>
          <p className={styles.panelSub}>
            Ambiguous statements in the request that need client clarification.
          </p>
          {unclear.length === 0 && vague.length === 0 ? (
            <EmptyState
              icon={AlertTriangle}
              title="No unclear requirements"
              description="No ambiguous phrases were flagged in this request."
            />
          ) : (
            <div className={styles.itemList}>
              {unclear.map((req, idx) => {
                const matchedVague = vague.find(
                  (v) =>
                    v.phrase?.toLowerCase() === req.source_text?.toLowerCase() ||
                    req.title?.toLowerCase().includes(v.phrase?.toLowerCase()),
                );
                return (
                  <div key={idx} className={styles.itemCard}>
                    <div className={styles.itemTop}>
                      <strong>{req.title}</strong>
                      <Badge variant="warning">Needs clarification</Badge>
                    </div>
                    <p className={styles.itemDesc}>{req.reason}</p>
                    <div className={styles.evidence}>
                      <span>Source evidence:</span> “{req.source_text}”
                    </div>
                    {matchedVague?.suggestion && (
                      <div className={styles.clarificationBox}>
                        <strong>Suggested clarification:</strong> {matchedVague.suggestion}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* Tab 4: Missing Information */}
      {activeTab === 'missing' && (
        <Card className={styles.panel}>
          <h2 className={styles.panelTitle}>Missing Information</h2>
          <p className={styles.panelSub}>
            Important project details omitted by the client.
          </p>
          {missing.length === 0 ? (
            <EmptyState
              icon={HelpCircle}
              title="No missing information flagged"
              description="No critical gaps were detected."
            />
          ) : (
            <div className={styles.itemList}>
              {missing.map((item, idx) => {
                const relatedQ = questions.find((q) =>
                  q.related_to?.toLowerCase().includes(item.title?.toLowerCase()),
                );
                return (
                  <div key={idx} className={styles.itemCard}>
                    <div className={styles.itemTop}>
                      <strong>{item.title}</strong>
                      <Badge variant="info">Missing detail</Badge>
                    </div>
                    <p className={styles.itemDesc}>{item.reason}</p>
                    {relatedQ && (
                      <div className={styles.clarificationBox}>
                        <strong>Suggested client question:</strong> {relatedQ.question}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* Tab 5: Client Questions */}
      {activeTab === 'questions' && (
        <Card className={styles.panel}>
          <h2 className={styles.panelTitle}>Client Questions</h2>
          <p className={styles.panelSub}>
            Track clarification questions and mark them resolved as the client responds.
          </p>
          {questions.length === 0 ? (
            <EmptyState
              icon={MessageSquareMore}
              title="No client questions"
              description="No clarification questions were generated for this project."
            />
          ) : (
            <div className={styles.itemList}>
              {questions.map((q, idx) => {
                const key = `${analysis.id}-${idx}`;
                const isResolved = Boolean(resolvedMap[key]);
                return (
                  <div key={key} className={styles.questionRow}>
                    <label className={styles.questionCheck}>
                      <input
                        type="checkbox"
                        checked={isResolved}
                        onChange={() => toggleResolved(key)}
                      />
                      <div>
                        <p className={isResolved ? styles.resolved : undefined}>{q.question}</p>
                        <span className={styles.metaText}>Related to: {q.related_to}</span>
                      </div>
                    </label>
                    <div className={styles.badges}>
                      <Badge variant={q.priority?.toLowerCase() || 'secondary'}>
                        {q.priority}
                      </Badge>
                      <Badge variant={isResolved ? 'success' : 'secondary'}>
                        {isResolved ? 'Resolved' : 'Open'}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* Tab 6: Project Brief */}
      {activeTab === 'brief' && (
        <Card className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2 className={styles.panelTitle}>Project Brief</h2>
              <p className={styles.panelSub}>
                Edit the brief here or open the full document editor for PDF export.
              </p>
            </div>
            {analysis && briefDraft && (
              <Button variant="primary" size="sm" loading={savingBrief} onClick={handleSaveBrief}>
                <Save size={14} />
                Save brief
              </Button>
            )}
          </div>
          {briefMsg && <div className={styles.statusBanner}>{briefMsg}</div>}
          {!analysis || !briefDraft ? (
            <EmptyState
              icon={FileText}
              title="No brief generated yet"
              description="Run an AI analysis to generate a structured project brief."
            />
          ) : (
            <div className={styles.briefForm}>
              <div>
                <label className={styles.fieldLabel}>Project Overview</label>
                <textarea
                  className={styles.textarea}
                  rows={3}
                  value={briefDraft.project_overview}
                  onChange={(e) =>
                    setBriefDraft((prev) => ({ ...prev, project_overview: e.target.value }))
                  }
                />
              </div>
              <div className={styles.twoCol}>
                <div>
                  <label className={styles.fieldLabel}>Timeline</label>
                  <input
                    type="text"
                    className={styles.input}
                    value={briefDraft.timeline}
                    onChange={(e) =>
                      setBriefDraft((prev) => ({ ...prev, timeline: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <label className={styles.fieldLabel}>Budget</label>
                  <input
                    type="text"
                    className={styles.input}
                    value={briefDraft.budget}
                    onChange={(e) =>
                      setBriefDraft((prev) => ({ ...prev, budget: e.target.value }))
                    }
                  />
                </div>
              </div>
              <div>
                <label className={styles.fieldLabel}>Deliverables (one per line)</label>
                <textarea
                  className={styles.textarea}
                  rows={4}
                  value={(briefDraft.deliverables || []).join('\n')}
                  onChange={(e) =>
                    setBriefDraft((prev) => ({
                      ...prev,
                      deliverables: e.target.value
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    }))
                  }
                />
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Tab 7: Activity History */}
      {activeTab === 'activity' && (
        <Card className={styles.panel}>
          <h2 className={styles.panelTitle}>Activity History</h2>
          <p className={styles.panelSub}>Actual project and analysis events from your database.</p>
          <ul className={styles.timeline}>
            {activityEvents.map((ev) => (
              <li key={ev.id} className={styles.timelineItem}>
                <div className={styles.timelineDot} />
                <div>
                  <strong className={styles.timelineTitle}>{ev.label}</strong>
                  <p className={styles.itemDesc}>{ev.detail}</p>
                  <span className={styles.metaText}>
                    {new Date(ev.timestamp).toLocaleString()}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
