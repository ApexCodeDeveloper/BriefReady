import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { fetchProjectById, saveAnalysisQuestions, saveAnalysisRequirements, saveEditedBrief } from '../services/projects';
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
  Plus,
  X,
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

function normalizeQuestions(questions = [], analysisId = '') {
  return (questions || []).map((q, idx) => ({
    id: q.id || `${analysisId}-q-${idx + 1}`,
    question: q.question || '',
    priority: (q.priority || 'medium').toLowerCase(),
    related_to: q.related_to || 'General',
    related_requirement_id: q.related_requirement_id || null,
    status: q.status || 'open',
    answer: q.answer || '',
  }));
}

function ensureReqId(prefix, idx, req) {
  return { ...req, id: req.id || `${prefix}-${idx + 1}` };
}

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
  const [briefDraft, setBriefDraft] = useState(null);
  const [savingBrief, setSavingBrief] = useState(false);
  const [briefMsg, setBriefMsg] = useState('');
  const [savingQuestions, setSavingQuestions] = useState(false);
  const [questionMsg, setQuestionMsg] = useState('');
  const [newQuestion, setNewQuestion] = useState({ question: '', priority: 'medium', related_to: '' });

  async function loadProject() {
    if (!id || !user) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchProjectById(id, user.id);
      if (data?.latestAnalysis) {
        data.latestAnalysis.client_questions = normalizeQuestions(
          data.latestAnalysis.client_questions,
          data.latestAnalysis.id,
        );
        data.latestAnalysis.confirmed_requirements = (data.latestAnalysis.confirmed_requirements || []).map((r, i) => ensureReqId('req-c', i, r));
        data.latestAnalysis.unclear_requirements = (data.latestAnalysis.unclear_requirements || []).map((r, i) => ensureReqId('req-u', i, r));
        data.latestAnalysis.missing_information = (data.latestAnalysis.missing_information || []).map((r, i) => ensureReqId('req-m', i, r));
      }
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

  const persistQuestions = async (nextQuestions, extraPatch = {}) => {
    if (!project?.latestAnalysis) return;
    setSavingQuestions(true);
    setQuestionMsg('');
    try {
      const updated = await saveAnalysisRequirements(project.latestAnalysis.id, user.id, {
        client_questions: nextQuestions,
        ...extraPatch,
      });
      setProject((prev) => ({
        ...prev,
        latestAnalysis: {
          ...prev.latestAnalysis,
          ...updated,
          client_questions: normalizeQuestions(updated.client_questions || nextQuestions, prev.latestAnalysis.id),
          confirmed_requirements: (updated.confirmed_requirements || prev.latestAnalysis.confirmed_requirements || []).map((r, i) => ensureReqId('req-c', i, r)),
          unclear_requirements: (updated.unclear_requirements || prev.latestAnalysis.unclear_requirements || []).map((r, i) => ensureReqId('req-u', i, r)),
          missing_information: (updated.missing_information || prev.latestAnalysis.missing_information || []).map((r, i) => ensureReqId('req-m', i, r)),
        },
      }));
      setQuestionMsg('Clarification status saved.');
    } catch (err) {
      setQuestionMsg(err.message || 'Failed to save clarification update.');
    } finally {
      setSavingQuestions(false);
    }
  };

  const updateQuestion = async (questionId, patch) => {
    const analysis = project.latestAnalysis;
    const nextQuestions = (analysis.client_questions || []).map((q) =>
      q.id === questionId ? { ...q, ...patch, updated_at: new Date().toISOString() } : q,
    );
    await persistQuestions(nextQuestions);
  };

  const addCustomQuestion = async () => {
    const text = newQuestion.question.trim();
    if (!text || !project?.latestAnalysis) return;
    const next = [
      ...(project.latestAnalysis.client_questions || []),
      {
        id: `q-custom-${Date.now()}`,
        question: text,
        priority: newQuestion.priority,
        related_to: newQuestion.related_to.trim() || 'Custom',
        related_requirement_id: null,
        status: 'open',
        answer: '',
      },
    ];
    await persistQuestions(next);
    setNewQuestion({ question: '', priority: 'medium', related_to: '' });
  };

  const markUnclearAsConfirmed = async (item) => {
    if (!project?.latestAnalysis) return;
    const confirmed = [...(project.latestAnalysis.confirmed_requirements || [])];
    const unclear = (project.latestAnalysis.unclear_requirements || []).filter((r) => r.id !== item.id);
    confirmed.push({
      id: item.id || `req-c-${Date.now()}`,
      title: item.title,
      description: item.reason || 'Clarified by client and confirmed.',
      source_text: item.source_text || 'Clarified during client follow-up (no original explicit quote).',
      category: item.category || 'functional',
      confidence: item.source_text ? 'medium' : 'low',
      evidence_status: item.source_text ? 'explicit' : 'inferred',
      clarification_note: 'Moved from unclear after clarification.',
    });
    const questions = (project.latestAnalysis.client_questions || []).map((q) =>
      q.related_requirement_id === item.id || q.related_to === item.title
        ? { ...q, status: 'resolved', status_updated_at: new Date().toISOString() }
        : q,
    );
    await persistQuestions(questions, {
      confirmed_requirements: confirmed,
      unclear_requirements: unclear,
    });
  };

  const markMissingAsResolved = async (item) => {
    if (!project?.latestAnalysis) return;
    const missing = (project.latestAnalysis.missing_information || []).filter((r) => r.id !== item.id);
    const questions = (project.latestAnalysis.client_questions || []).map((q) =>
      q.related_requirement_id === item.id || q.related_to === item.title
        ? { ...q, status: 'resolved', status_updated_at: new Date().toISOString() }
        : q,
    );
    await persistQuestions(questions, { missing_information: missing });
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
      const questions = analysis.client_questions || [];
      const answered = questions.filter((q) => q.status === 'answered' || q.answer).length;
      const resolved = questions.filter((q) => q.status === 'resolved').length;
      if (answered > 0 || resolved > 0) {
        list.push({
          id: `questions-${analysis.id}`,
          label: 'Clarification progress',
          detail: `${answered} answered, ${resolved} resolved out of ${questions.length} questions`,
          timestamp: analysis.updated_at || analysis.created_at,
        });
      }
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
  const questions = analysis?.client_questions || [];
  const openQuestions = questions.filter((q) => q.status !== 'resolved').length;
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
            <p className={styles.panelSub} style={{ marginBottom: 0, marginTop: '0.35rem' }}>
              Evidence-backed workspace: confirmed items require source evidence; assumptions stay visible as unclear/missing until clarified.
            </p>
          </div>

          <div className={styles.countsRow}>
            <div className={styles.countPill}><strong>{confirmed.length}</strong><span>Confirmed</span></div>
            <div className={styles.countPill}><strong>{unclear.length}</strong><span>Unclear</span></div>
            <div className={styles.countPill}><strong>{missing.length}</strong><span>Missing</span></div>
            <div className={styles.countPill}><strong>{openQuestions}</strong><span>Open Qs</span></div>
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

      {activeTab === 'overview' && (
        <div className={styles.twoCol}>
          <Card className={styles.panel}>
            <h2 className={styles.panelTitle}>Original Client Request</h2>
            <p className={styles.panelSub}>Preserved verbatim for evidence and auditability.</p>
            <div className={styles.requestBox}>{project.request_text}</div>
          </Card>

          <Card className={styles.panel}>
            <h2 className={styles.panelTitle}>Requirement Summary</h2>
            <p className={styles.panelSub}>{project.project_summary || 'No AI summary generated yet.'}</p>
            <div className={styles.metaGrid}>
              <div className={styles.metaItem}><span>Source channel</span><strong style={{ textTransform: 'capitalize' }}>{project.source_channel}</strong></div>
              <div className={styles.metaItem}><span>Analysis status</span><strong>{analysis ? 'Completed' : 'Awaiting analysis'}</strong></div>
              <div className={styles.metaItem}><span>Created</span><strong>{new Date(project.created_at).toLocaleString()}</strong></div>
              <div className={styles.metaItem}><span>Analysis runs</span><strong>{project.analyses?.length || 0}</strong></div>
            </div>
            {analysis && (
              <div className={styles.clarificationBox} style={{ marginTop: '1rem' }}>
                <strong>Traceability rule:</strong> only requirements with explicit source evidence are confirmed. Inferred/suggested items remain unclear or missing until the client confirms them.
              </div>
            )}
          </Card>
        </div>
      )}

      {activeTab === 'confirmed' && (
        <Card className={styles.panel}>
          <h2 className={styles.panelTitle}>Confirmed Requirements</h2>
          <p className={styles.panelSub}>Explicitly supported by the client request. Each item includes source evidence.</p>
          {confirmed.length === 0 ? (
            <EmptyState icon={CheckCircle2} title="No confirmed requirements" description="No explicit requirements with supporting evidence were found." />
          ) : (
            <div className={styles.itemList}>
              {confirmed.map((req, idx) => (
                <div key={req.id || idx} className={styles.itemCard}>
                  <div className={styles.itemTop}>
                    <div>
                      <strong>{req.title}</strong>
                      <div className={styles.metaText} style={{ marginTop: '0.2rem' }}>ID: {req.id || `req-c-${idx + 1}`}</div>
                    </div>
                    <div className={styles.badges}>
                      <Badge variant="accent">{req.category || 'general'}</Badge>
                      <Badge variant={req.evidence_status === 'explicit' ? 'success' : 'warning'}>
                        {req.evidence_status === 'explicit' ? 'Explicit evidence' : 'Needs evidence review'}
                      </Badge>
                    </div>
                  </div>
                  <p className={styles.itemDesc}>{req.description}</p>
                  <div className={styles.evidence}><span>Source evidence:</span> “{req.source_text || 'No source quote available'}”</div>
                  {req.confidence && <div className={styles.metaText} style={{ marginTop: '0.45rem' }}>Confidence: {req.confidence}</div>}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {activeTab === 'unclear' && (
        <Card className={styles.panel}>
          <h2 className={styles.panelTitle}>Unclear Requirements</h2>
          <p className={styles.panelSub}>Ambiguous statements that need clarification before implementation.</p>
          {unclear.length === 0 ? (
            <EmptyState icon={AlertTriangle} title="No unclear requirements" description="No ambiguous requirements are currently flagged." />
          ) : (
            <div className={styles.itemList}>
              {unclear.map((req, idx) => (
                <div key={req.id || idx} className={styles.itemCard}>
                  <div className={styles.itemTop}>
                    <strong>{req.title}</strong>
                    <div className={styles.badges}>
                      <Badge variant="warning">Needs clarification</Badge>
                      <Badge variant="secondary">{req.evidence_status || 'ambiguous'}</Badge>
                    </div>
                  </div>
                  <p className={styles.itemDesc}>{req.reason}</p>
                  <div className={styles.evidence}><span>Source evidence:</span> “{req.source_text || 'No direct quote captured'}”</div>
                  <div className={styles.rowGap} style={{ marginTop: '0.75rem' }}>
                    <Button variant="outline" size="sm" onClick={() => markUnclearAsConfirmed(req)} disabled={savingQuestions}>
                      Mark clarified / confirmed
                    </Button>
                    <span className={styles.metaText}>Use after the client provides a clear answer.</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {activeTab === 'missing' && (
        <Card className={styles.panel}>
          <h2 className={styles.panelTitle}>Missing Information</h2>
          <p className={styles.panelSub}>Important details not found in the client request. These are not confirmed requirements.</p>
          {missing.length === 0 ? (
            <EmptyState icon={HelpCircle} title="No missing information flagged" description="No critical gaps are currently tracked." />
          ) : (
            <div className={styles.itemList}>
              {missing.map((item, idx) => (
                <div key={item.id || idx} className={styles.itemCard}>
                  <div className={styles.itemTop}>
                    <strong>{item.title}</strong>
                    <Badge variant="info">Missing detail</Badge>
                  </div>
                  <p className={styles.itemDesc}>{item.reason}</p>
                  {item.suggested_question && (
                    <div className={styles.clarificationBox}><strong>Suggested question:</strong> {item.suggested_question}</div>
                  )}
                  <div className={styles.rowGap} style={{ marginTop: '0.75rem' }}>
                    <Button variant="outline" size="sm" onClick={() => markMissingAsResolved(item)} disabled={savingQuestions}>
                      Mark as received / resolved
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {activeTab === 'questions' && (
        <Card className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2 className={styles.panelTitle}>Client Questions</h2>
              <p className={styles.panelSub}>Track question status, record client answers, and keep clarifications linked to requirements.</p>
            </div>
            {savingQuestions && <span className={styles.metaText}>Saving…</span>}
          </div>
          {questionMsg && <div className={styles.statusBanner}>{questionMsg}</div>}

          {questions.length === 0 ? (
            <EmptyState icon={MessageSquareMore} title="No client questions yet" description="No clarification questions were generated for this project." />
          ) : (
            <div className={styles.itemList}>
              {questions.map((q) => (
                <div key={q.id} className={styles.questionRow}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className={styles.itemTop}>
                      <strong style={{ fontSize: '0.9rem' }}>{q.question}</strong>
                      <div className={styles.badges}>
                        <Badge variant={q.priority || 'secondary'}>{q.priority}</Badge>
                        <Badge variant={q.status === 'resolved' ? 'success' : q.status === 'answered' ? 'accent' : 'secondary'}>{q.status}</Badge>
                      </div>
                    </div>
                    <div className={styles.metaText} style={{ marginBottom: '0.5rem' }}>Related to: {q.related_to || 'General'}{q.related_requirement_id ? ` (${q.related_requirement_id})` : ''}</div>
                    <label className={styles.fieldLabel}>Client answer / notes</label>
                    <textarea
                      className={styles.textarea}
                      rows={2}
                      value={q.answer || ''}
                      placeholder="Record the client's response..."
                      onChange={(e) => {
                        const value = e.target.value;
                        setProject((prev) => ({
                          ...prev,
                          latestAnalysis: {
                            ...prev.latestAnalysis,
                            client_questions: prev.latestAnalysis.client_questions.map((qq) =>
                              qq.id === q.id ? { ...qq, answer: value, status: qq.status === 'resolved' ? 'resolved' : (value.trim() ? 'answered' : 'open') } : qq,
                            ),
                          },
                        }));
                      }}
                      onBlur={(e) => {
                        const answer = e.target.value;
                        const status = q.status === 'resolved' ? 'resolved' : (answer.trim() ? 'answered' : 'open');
                        updateQuestion(q.id, { answer, status });
                      }}
                    />
                    <div className={styles.rowGap} style={{ marginTop: '0.6rem' }}>
                      <select
                        className={styles.input}
                        style={{ maxWidth: 180 }}
                        value={q.status}
                        onChange={(e) => updateQuestion(q.id, { status: e.target.value })}
                      >
                        <option value="open">Open</option>
                        <option value="answered">Answered</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ borderTop: '1px solid var(--color-border)', marginTop: '1rem', paddingTop: '1rem' }}>
            <div className={styles.fieldLabel}>Add custom question</div>
            <div className={styles.rowGap} style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
              <input className={styles.input} style={{ flex: 1, minWidth: 220 }} placeholder="Question to ask the client..." value={newQuestion.question} onChange={(e) => setNewQuestion((p) => ({ ...p, question: e.target.value }))} />
              <input className={styles.input} style={{ maxWidth: 220 }} placeholder="Related to" value={newQuestion.related_to} onChange={(e) => setNewQuestion((p) => ({ ...p, related_to: e.target.value }))} />
              <select className={styles.input} style={{ maxWidth: 140 }} value={newQuestion.priority} onChange={(e) => setNewQuestion((p) => ({ ...p, priority: e.target.value }))}>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
              <Button variant="outline" size="sm" onClick={addCustomQuestion} disabled={savingQuestions || !newQuestion.question.trim()}>
                <Plus size={14} /> Add
              </Button>
            </div>
          </div>
        </Card>
      )}

      {activeTab === 'brief' && (
        <Card className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2 className={styles.panelTitle}>Project Brief</h2>
              <p className={styles.panelSub}>Edit the brief. Saved changes stay separate from the original AI output.</p>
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
            <EmptyState icon={FileText} title="No brief generated yet" description="Run an AI analysis to generate a structured project brief." />
          ) : (
            <div className={styles.briefForm}>
              <div>
                <label className={styles.fieldLabel}>Project Overview</label>
                <textarea className={styles.textarea} rows={4} value={briefDraft.project_overview} onChange={(e) => setBriefDraft((prev) => ({ ...prev, project_overview: e.target.value }))} />
              </div>
              <div className={styles.twoCol}>
                <div>
                  <label className={styles.fieldLabel}>Timeline</label>
                  <input type="text" className={styles.input} value={briefDraft.timeline} onChange={(e) => setBriefDraft((prev) => ({ ...prev, timeline: e.target.value }))} />
                </div>
                <div>
                  <label className={styles.fieldLabel}>Budget</label>
                  <input type="text" className={styles.input} value={briefDraft.budget} onChange={(e) => setBriefDraft((prev) => ({ ...prev, budget: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className={styles.fieldLabel}>Deliverables (one per line)</label>
                <textarea className={styles.textarea} rows={4} value={(briefDraft.deliverables || []).join('\n')} onChange={(e) => setBriefDraft((prev) => ({ ...prev, deliverables: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean) }))} />
              </div>
            </div>
          )}
        </Card>
      )}

      {activeTab === 'activity' && (
        <Card className={styles.panel}>
          <h2 className={styles.panelTitle}>Activity History</h2>
          <p className={styles.panelSub}>Real project events derived from saved records.</p>
          <ul className={styles.timeline}>
            {activityEvents.map((ev) => (
              <li key={ev.id} className={styles.timelineItem}>
                <div className={styles.timelineDot} />
                <div>
                  <strong className={styles.timelineTitle}>{ev.label}</strong>
                  <p className={styles.itemDesc}>{ev.detail}</p>
                  <span className={styles.metaText}>{new Date(ev.timestamp).toLocaleString()}</span>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
