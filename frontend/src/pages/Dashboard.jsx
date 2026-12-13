import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { fetchUserProjectsWithAnalyses } from '../services/projects';
import { BrandMark } from '../components/BrandMark';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingState } from '../components/ui/LoadingState';
import { ErrorState } from '../components/ui/ErrorState';
import {
  FolderKanban,
  CheckCircle2,
  Clock,
  AlertTriangle,
  HelpCircle,
  Sparkles,
  FileText,
  MessageSquareMore,
  ArrowRight,
  Activity,
  BarChart3,
} from 'lucide-react';
import styles from './Dashboard.module.css';

const CHANNEL_LABELS = {
  manual: 'Manual',
  whatsapp: 'WhatsApp',
  telegram: 'Telegram',
  instagram: 'Instagram',
  email: 'Email',
  other: 'Other',
};

export function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const heroRef = useRef(null);
  const parallaxFrame = useRef(0);

  async function loadDashboard() {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchUserProjectsWithAnalyses(user.id);
      setProjects(data);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, [user]);

  useEffect(() => () => cancelAnimationFrame(parallaxFrame.current), []);

  const stats = useMemo(() => {
    let analysed = 0;
    let awaiting = 0;
    let confirmed = 0;
    let unclear = 0;
    let missing = 0;
    let questions = 0;
    const channelCounts = {};

    for (const project of projects) {
      const ch = project.source_channel || 'manual';
      channelCounts[ch] = (channelCounts[ch] || 0) + 1;

      const latest = project.latestAnalysis;
      if (latest) {
        analysed += 1;
        confirmed += latest.confirmed_requirements?.length || 0;
        unclear += latest.unclear_requirements?.length || 0;
        missing += latest.missing_information?.length || 0;
        questions += latest.client_questions?.length || 0;
      } else {
        awaiting += 1;
      }
    }

    const totalReqs = confirmed + unclear + missing;
    const clarityRate = totalReqs > 0 ? Math.round((confirmed / totalReqs) * 100) : null;
    const topChannel = Object.entries(channelCounts).sort((a, b) => b[1] - a[1])[0] || null;

    return {
      total: projects.length,
      analysed,
      awaiting,
      confirmed,
      unclear,
      missing,
      questions,
      clarityRate,
      topChannel,
    };
  }, [projects]);

  const recentActivity = useMemo(() => {
    const events = [];
    for (const project of projects) {
      events.push({
        id: `proj-${project.id}`,
        type: 'Project created',
        title: project.title,
        timestamp: project.created_at,
        href: `/projects/${project.id}`,
      });

      if (project.latestAnalysis) {
        events.push({
          id: `analysis-${project.latestAnalysis.id}`,
          type: 'Analysis completed',
          title: project.title,
          timestamp: project.latestAnalysis.created_at,
          href: `/projects/${project.id}`,
        });

        if (
          project.latestAnalysis.edited_brief &&
          project.latestAnalysis.updated_at &&
          project.latestAnalysis.updated_at !== project.latestAnalysis.created_at
        ) {
          events.push({
            id: `brief-${project.latestAnalysis.id}`,
            type: 'Brief edited',
            title: project.title,
            timestamp: project.latestAnalysis.updated_at,
            href: `/projects/${project.id}?tab=brief`,
          });
        }
      }
    }

    return events
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 6);
  }, [projects]);

  const displayName =
    user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'there';

  if (loading) {
    return <LoadingState size="lg" message="Loading workspace overview..." />;
  }

  if (error) {
    return (
      <ErrorState
        title="Unable to load dashboard"
        description={error}
        onRetry={loadDashboard}
      />
    );
  }

  const statCards = [
    { label: 'Total projects', value: stats.total, icon: FolderKanban, tone: 'accent' },
    { label: 'Successfully analysed', value: stats.analysed, icon: CheckCircle2, tone: 'success' },
    { label: 'Awaiting analysis', value: stats.awaiting, icon: Clock, tone: 'warning' },
    { label: 'Confirmed requirements', value: stats.confirmed, icon: CheckCircle2, tone: 'success' },
    { label: 'Unclear requirements', value: stats.unclear, icon: AlertTriangle, tone: 'warning' },
    { label: 'Missing information', value: stats.missing, icon: HelpCircle, tone: 'info' },
  ];

  const recentProjects = projects.slice(0, 5);
  const featuredProject = projects[0];
  const readiness = stats.clarityRate !== null ? `${stats.clarityRate}%` : '—';
  const readinessWidth = stats.clarityRate ?? 0;

  const handleHeroPointerMove = (event) => {
    if (event.pointerType && event.pointerType !== 'mouse') return;
    if (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const node = heroRef.current;
    if (!node) return;

    const rect = node.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;

    cancelAnimationFrame(parallaxFrame.current);
    parallaxFrame.current = requestAnimationFrame(() => {
      node.style.setProperty('--scene-tilt-x', `${(-y * 5).toFixed(2)}deg`);
      node.style.setProperty('--scene-tilt-y', `${(x * 7).toFixed(2)}deg`);
      node.style.setProperty('--scene-shift-x', `${(x * 10).toFixed(2)}px`);
      node.style.setProperty('--scene-shift-y', `${(y * 8).toFixed(2)}px`);
    });
  };

  const resetHeroParallax = () => {
    const node = heroRef.current;
    if (!node) return;
    cancelAnimationFrame(parallaxFrame.current);
    node.style.setProperty('--scene-tilt-x', '0deg');
    node.style.setProperty('--scene-tilt-y', '0deg');
    node.style.setProperty('--scene-shift-x', '0px');
    node.style.setProperty('--scene-shift-y', '0px');
  };

  return (
    <div className={styles.page}>
      <section
        className={styles.hero}
        ref={heroRef}
        onPointerMove={handleHeroPointerMove}
        onPointerLeave={resetHeroParallax}
        onPointerCancel={resetHeroParallax}
      >
        <div className={styles.heroContent}>
          <span className={styles.heroEyebrow}>
            <Sparkles size={12} />
            Workspace overview
          </span>

          <h1 className={styles.heroTitle}>
            Welcome back,
            <br />
            <span className={styles.heroName}>{displayName}.</span>
          </h1>

          <p className={styles.heroSubtitle}>
            Turn scattered client requests into a clear, evidence-backed brief — with every
            requirement confirmed, questioned, or flagged before it reaches delivery.
          </p>

          <div className={styles.heroActions}>
            <Button variant="primary" size="lg" onClick={() => navigate('/analyze')}>
              <Sparkles size={16} />
              New Analysis
            </Button>
            <Button variant="outline" size="lg" onClick={() => navigate('/projects')}>
              <FolderKanban size={16} />
              Browse Projects
            </Button>
          </div>

          <div className={styles.heroStats} aria-label="Requirement status">
            <div className={styles.heroStat}>
              <span className={`${styles.heroStatIcon} ${styles.heroStatConfirmed}`}>
                <CheckCircle2 size={17} strokeWidth={2.2} />
              </span>
              <span className={styles.heroStatText}>
                <strong>{stats.confirmed}</strong>
                <span>Confirmed</span>
              </span>
            </div>
            <div className={styles.heroStat}>
              <span className={`${styles.heroStatIcon} ${styles.heroStatUnclear}`}>
                <AlertTriangle size={17} strokeWidth={2.2} />
              </span>
              <span className={styles.heroStatText}>
                <strong>{stats.unclear}</strong>
                <span>Unclear</span>
              </span>
            </div>
            <div className={styles.heroStat}>
              <span className={`${styles.heroStatIcon} ${styles.heroStatMissing}`}>
                <HelpCircle size={17} strokeWidth={2.2} />
              </span>
              <span className={styles.heroStatText}>
                <strong>{stats.missing}</strong>
                <span>Missing</span>
              </span>
            </div>
          </div>
        </div>

        <div className={styles.heroScene} aria-hidden="true">
          <div className={styles.sceneStage}>
            <div className={styles.sceneHalo} />

            <div className={`${styles.orbit} ${styles.orbitA}`}>
              <span className={styles.orbitNode} />
            </div>
            <div className={`${styles.orbit} ${styles.orbitB}`}>
              <span className={`${styles.orbitNode} ${styles.orbitNodeB}`} />
            </div>

            <div className={styles.sceneShadow} />

            <div className={styles.docStack}>
              <div className={`${styles.docSheet} ${styles.docSheetBack}`} />
              <div className={`${styles.docSheet} ${styles.docSheetMid}`} />

              <article className={styles.docCard}>
                <div className={styles.docTop}>
                  <div className={styles.docBrand}>
                    <BrandMark size={25} className={styles.docMark} />
                    <div>
                      <span className={styles.docMetaLabel}>Requirement brief</span>
                      <span className={styles.docMetaStrong}>Client workspace</span>
                    </div>
                  </div>
                  <span className={styles.docStatus}>
                    <span className={styles.docStatusDot} />
                    {stats.analysed > 0 ? 'Live brief' : 'Draft'}
                  </span>
                </div>

                <div className={styles.docTitle}>
                  {featuredProject?.title || 'Client requirement brief'}
                </div>
                <div className={styles.docSub}>
                  {stats.total > 0
                    ? `${stats.analysed} of ${stats.total} projects analysed`
                    : 'Awaiting first analysis'}
                </div>

                <div className={styles.docMeterRow}>
                  <span>Brief readiness</span>
                  <strong>{readiness}</strong>
                </div>
                <div className={styles.docMeter}>
                  <span
                    className={styles.docMeterFill}
                    style={{ width: `${readinessWidth}%` }}
                  />
                </div>

                <div className={styles.docReqList}>
                  <div className={styles.docReq}>
                    <span className={`${styles.docDot} ${styles.docDotSuccess}`} />
                    <span>Confirmed</span>
                    <strong>{stats.confirmed}</strong>
                  </div>
                  <div className={styles.docReq}>
                    <span className={`${styles.docDot} ${styles.docDotWarning}`} />
                    <span>Needs clarity</span>
                    <strong>{stats.unclear}</strong>
                  </div>
                  <div className={styles.docReq}>
                    <span className={`${styles.docDot} ${styles.docDotInfo}`} />
                    <span>Missing detail</span>
                    <strong>{stats.missing}</strong>
                  </div>
                </div>

                <div className={styles.docFooter}>
                  <span>Prepared for sign-off</span>
                  <strong>{stats.analysed > 0 ? 'Analysed' : 'Draft'}</strong>
                </div>
              </article>
            </div>

            <div className={`${styles.geo} ${styles.geoOne}`}>
              <span className={`${styles.geoFace} ${styles.geoFront}`} />
              <span className={`${styles.geoFace} ${styles.geoTop}`} />
              <span className={`${styles.geoFace} ${styles.geoRight}`} />
            </div>

            <div className={`${styles.geo} ${styles.geoTwo}`}>
              <span className={`${styles.geoFace} ${styles.geoFront}`} />
              <span className={`${styles.geoFace} ${styles.geoTop}`} />
              <span className={`${styles.geoFace} ${styles.geoRight}`} />
            </div>

            <div className={`${styles.floatChip} ${styles.chipConfirmed}`}>
              <CheckCircle2 size={15} />
              <div className={styles.floatChipText}>
                <strong>Brief validated</strong>
                <span>{stats.confirmed} confirmed requirements</span>
              </div>
            </div>

            <div className={`${styles.floatChip} ${styles.chipUnclear}`}>
              <AlertTriangle size={15} />
              <div className={styles.floatChipText}>
                <strong>Needs clarity</strong>
                <span>{stats.unclear} requirements to review</span>
              </div>
            </div>

            <div className={`${styles.floatChip} ${styles.chipQuestions}`}>
              <MessageSquareMore size={15} />
              <div className={styles.floatChipText}>
                <strong>Client questions</strong>
                <span>{stats.questions} open threads</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.statsGrid} aria-label="Workspace statistics">
        {statCards.map((item) => (
          <Card key={item.label} className={styles.statCard}>
            <div className={`${styles.statIcon} ${styles[`tone_${item.tone}`]}`}>
              <item.icon size={22} strokeWidth={2.2} />
            </div>
            <div className={styles.statContent}>
              <span className={styles.statValue}>{item.value}</span>
              <span className={styles.statLabel}>{item.label}</span>
            </div>
          </Card>
        ))}
      </section>

      <section className={styles.quickActions}>
        <button
          type="button"
          className={styles.quickActionCard}
          onClick={() => navigate('/analyze')}
        >
          <span className={styles.quickActionIcon}>
            <Sparkles size={21} strokeWidth={2.1} />
          </span>
          <div className={styles.quickActionText}>
            <strong>New Analysis</strong>
            <span>Analyse a client message</span>
          </div>
          <ArrowRight size={17} strokeWidth={2.25} className={styles.quickActionArrow} />
        </button>

        <button
          type="button"
          className={styles.quickActionCard}
          onClick={() => navigate('/projects')}
        >
          <span className={styles.quickActionIcon}>
            <FolderKanban size={21} strokeWidth={2.1} />
          </span>
          <div className={styles.quickActionText}>
            <strong>All Projects</strong>
            <span>Search, filter & manage</span>
          </div>
          <ArrowRight size={17} strokeWidth={2.25} className={styles.quickActionArrow} />
        </button>

        <button
          type="button"
          className={styles.quickActionCard}
          onClick={() => navigate('/briefs')}
        >
          <span className={styles.quickActionIcon}>
            <FileText size={21} strokeWidth={2.1} />
          </span>
          <div className={styles.quickActionText}>
            <strong>Project Briefs</strong>
            <span>Edit, copy & export PDF</span>
          </div>
          <ArrowRight size={17} strokeWidth={2.25} className={styles.quickActionArrow} />
        </button>

        <button
          type="button"
          className={styles.quickActionCard}
          onClick={() => navigate('/questions')}
        >
          <span className={styles.quickActionIcon}>
            <MessageSquareMore size={21} strokeWidth={2.1} />
          </span>
          <div className={styles.quickActionText}>
            <strong>Client Questions</strong>
            <span>Review open clarifications</span>
          </div>
          <ArrowRight size={17} strokeWidth={2.25} className={styles.quickActionArrow} />
        </button>
      </section>

      <div className={styles.contentGrid}>
        <Card className={styles.recentProjectsCard}>
          <div className={styles.sectionHeader}>
            <div>
              <h2>Recent projects</h2>
              <p>Latest client requests and requirement counts</p>
            </div>
            <Link to="/projects" className={styles.sectionLink}>
              View all <ArrowRight size={14} />
            </Link>
          </div>

          {recentProjects.length === 0 ? (
            <EmptyState
              icon={FolderKanban}
              title="No projects yet"
              description="Submit your first client request to classify confirmed, unclear, and missing requirements."
              action={() => navigate('/analyze')}
              actionLabel="Start New Analysis"
            />
          ) : (
            <div className={styles.projectList}>
              {recentProjects.map((project) => {
                const latest = project.latestAnalysis;
                const confirmedCount = latest?.confirmed_requirements?.length || 0;
                const unclearCount = latest?.unclear_requirements?.length || 0;
                const preview =
                  project.request_text?.length > 130
                    ? `${project.request_text.slice(0, 130)}...`
                    : project.request_text;

                return (
                  <div key={project.id} className={styles.projectRow}>
                    <div className={styles.projectMain}>
                      <div className={styles.projectTop}>
                        <Link to={`/projects/${project.id}`} className={styles.projectTitle}>
                          {project.title}
                        </Link>
                        <Badge variant="accent">
                          {CHANNEL_LABELS[project.source_channel] || project.source_channel}
                        </Badge>
                        <Badge variant={latest ? 'success' : 'warning'}>
                          {latest ? 'Analysed' : 'Awaiting analysis'}
                        </Badge>
                      </div>
                      <p className={styles.projectPreview}>{preview}</p>
                      <div className={styles.projectMeta}>
                        <span>{new Date(project.created_at).toLocaleDateString()}</span>
                        {latest && (
                          <>
                            <span>{confirmedCount} confirmed</span>
                            <span>{unclearCount} unclear</span>
                          </>
                        )}
                      </div>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate(`/projects/${project.id}`)}
                    >
                      Open workspace
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <div className={styles.sideColumn}>
          <Card className={styles.activityCard}>
            <div className={styles.sectionHeader}>
              <div>
                <h2>Workspace insights</h2>
                <p>Calculated from your real records</p>
              </div>
              <Link to="/insights" className={styles.sectionLink}>
                Reports <ArrowRight size={14} />
              </Link>
            </div>

            {projects.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="No insights yet"
                description="Metrics will appear once you analyse your first project."
              />
            ) : (
              <div className={styles.insightsList}>
                <div className={styles.insightRow}>
                  <span className={styles.insightLabel}>Requirement clarity rate</span>
                  <strong className={styles.insightValue}>
                    {stats.clarityRate !== null ? `${stats.clarityRate}%` : '—'}
                  </strong>
                </div>
                <div className={styles.insightRow}>
                  <span className={styles.insightLabel}>Generated client questions</span>
                  <strong className={styles.insightValue}>{stats.questions}</strong>
                </div>
                <div className={styles.insightRow}>
                  <span className={styles.insightLabel}>Top intake channel</span>
                  <strong className={styles.insightValue}>
                    {stats.topChannel
                      ? `${CHANNEL_LABELS[stats.topChannel[0]] || stats.topChannel[0]} (${stats.topChannel[1]})`
                      : '—'}
                  </strong>
                </div>
              </div>
            )}
          </Card>

          <Card className={styles.activityCard}>
            <div className={styles.sectionHeader}>
              <div>
                <h2>Recent activity</h2>
                <p>Database-backed workspace events</p>
              </div>
            </div>

            {recentActivity.length === 0 ? (
              <EmptyState
                icon={Activity}
                title="No activity yet"
                description="Events will appear here as you create projects, run analyses, and edit briefs."
              />
            ) : (
              <ul className={styles.activityList}>
                {recentActivity.map((event) => (
                  <li key={event.id} className={styles.activityItem}>
                    <div className={styles.activityDot} />
                    <div className={styles.activityBody}>
                      <Link to={event.href} className={styles.activityTitle}>
                        {event.type}: <span>{event.title}</span>
                      </Link>
                      <span className={styles.activityTime}>
                        {new Date(event.timestamp).toLocaleString()}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
