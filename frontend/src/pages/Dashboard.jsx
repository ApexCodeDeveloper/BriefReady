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

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroBackdrop} aria-hidden="true" />

        <div className={styles.heroContent}>
          <span className={styles.heroEyebrow}>
            <Sparkles size={13} />
            BriefReady workspace
          </span>

          <h1 className={styles.heroTitle}>
            Turn messy client requests into
            <span className={styles.heroHighlight}> clear, evidence-backed briefs</span>
          </h1>

          <p className={styles.heroSubtitle}>
            Welcome back, {displayName}. Sort every request into confirmed, unclear, and missing
            requirements — then ship a brief your client can sign off with confidence.
          </p>

          <div className={styles.heroActions}>
            <Button variant="primary" size="lg" onClick={() => navigate('/analyze')}>
              <Sparkles size={16} />
              Start New Analysis
            </Button>
            <Button variant="outline" size="lg" onClick={() => navigate('/projects')}>
              <FolderKanban size={16} />
              Browse Projects
            </Button>
          </div>

          <div className={styles.heroMeta}>
            <span>
              <CheckCircle2 size={14} /> {stats.confirmed} confirmed requirements
            </span>
            <span>
              <Clock size={14} /> {stats.awaiting} awaiting analysis
            </span>
          </div>
        </div>

        <div className={styles.heroVisual} aria-hidden="true">
          <div className={styles.heroCore}>
            <Sparkles size={30} />
          </div>
          <div className={`${styles.heroChip} ${styles.heroChipConfirmed}`}>
            <CheckCircle2 size={16} />
            <div>
              <strong>{stats.confirmed}</strong>
              <span>Confirmed</span>
            </div>
          </div>
          <div className={`${styles.heroChip} ${styles.heroChipUnclear}`}>
            <AlertTriangle size={16} />
            <div>
              <strong>{stats.unclear}</strong>
              <span>Unclear</span>
            </div>
          </div>
          <div className={`${styles.heroChip} ${styles.heroChipMissing}`}>
            <HelpCircle size={16} />
            <div>
              <strong>{stats.missing}</strong>
              <span>Missing</span>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.statsGrid} aria-label="Workspace statistics">
        {statCards.map((item) => (
          <Card key={item.label} className={styles.statCard}>
            <div className={`${styles.statIcon} ${styles[`tone_${item.tone}`]}`}>
              <item.icon size={18} />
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
          <Sparkles size={17} className={styles.quickActionIcon} />
          <div>
            <strong>New Analysis</strong>
            <span>Analyse a client message</span>
          </div>
          <ArrowRight size={15} className={styles.quickActionArrow} />
        </button>

        <button
          type="button"
          className={styles.quickActionCard}
          onClick={() => navigate('/projects')}
        >
          <FolderKanban size={17} className={styles.quickActionIcon} />
          <div>
            <strong>All Projects</strong>
            <span>Search, filter & manage</span>
          </div>
          <ArrowRight size={15} className={styles.quickActionArrow} />
        </button>

        <button
          type="button"
          className={styles.quickActionCard}
          onClick={() => navigate('/briefs')}
        >
          <FileText size={17} className={styles.quickActionIcon} />
          <div>
            <strong>Project Briefs</strong>
            <span>Edit, copy & export PDF</span>
          </div>
          <ArrowRight size={15} className={styles.quickActionArrow} />
        </button>

        <button
          type="button"
          className={styles.quickActionCard}
          onClick={() => navigate('/questions')}
        >
          <MessageSquareMore size={17} className={styles.quickActionIcon} />
          <div>
            <strong>Client Questions</strong>
            <span>Review open clarifications</span>
          </div>
          <ArrowRight size={15} className={styles.quickActionArrow} />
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
