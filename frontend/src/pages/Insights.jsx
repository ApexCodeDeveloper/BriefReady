import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { fetchUserProjectsWithAnalyses } from '../services/projects';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingState } from '../components/ui/LoadingState';
import { ErrorState } from '../components/ui/ErrorState';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/Table';
import { BarChart3 } from 'lucide-react';
import styles from './WorkspacePages.module.css';

export function Insights() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadInsights() {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchUserProjectsWithAnalyses(user.id);
      setProjects(data);
    } catch (err) {
      setError(err.message || 'Failed to load insights.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadInsights();
  }, [user]);

  const metrics = useMemo(() => {
    let analysed = 0;
    let confirmed = 0;
    let unclear = 0;
    let missing = 0;
    const channels = {};
    const history = [];

    for (const p of projects) {
      const ch = p.source_channel || 'manual';
      channels[ch] = (channels[ch] || 0) + 1;

      if (p.latestAnalysis) {
        analysed += 1;
        const c = p.latestAnalysis.confirmed_requirements?.length || 0;
        const u = p.latestAnalysis.unclear_requirements?.length || 0;
        const m = p.latestAnalysis.missing_information?.length || 0;
        confirmed += c;
        unclear += u;
        missing += m;
        history.push({
          projectId: p.id,
          title: p.title,
          channel: ch,
          analysedAt: p.latestAnalysis.created_at,
          confirmed: c,
          unclear: u,
          missing: m,
        });
      }
    }

    const totalReqs = confirmed + unclear + missing;
    const channelEntries = Object.entries(channels).sort((a, b) => b[1] - a[1]);

    return {
      totalProjects: projects.length,
      analysed,
      confirmed,
      unclear,
      missing,
      totalReqs,
      channelEntries,
      history,
    };
  }, [projects]);

  if (loading) return <LoadingState size="lg" message="Calculating insights..." />;
  if (error) return <ErrorState title="Could not load insights" description={error} onRetry={loadInsights} />;

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1>Insights & Reports</h1>
          <p>Real analytics calculated from your analysed projects and requirements.</p>
        </div>
      </div>

      {projects.length === 0 ? (
        <Card className={styles.cardPad}>
          <EmptyState
            icon={BarChart3}
            title="No analytics data yet"
            description="Charts and requirement breakdowns will appear once you have analysed at least one project."
            action={() => navigate('/analyze')}
            actionLabel="Start New Analysis"
          />
        </Card>
      ) : (
        <>
          <div className={styles.gridCards}>
            <Card className={styles.cardPad}>
              <span className={styles.muted}>Projects analysed</span>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 600, letterSpacing: '-0.02em', marginTop: '0.25rem' }}>
                {metrics.analysed} / {metrics.totalProjects}
              </h2>
            </Card>
            <Card className={styles.cardPad}>
              <span className={styles.muted}>Confirmed requirements</span>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 600, letterSpacing: '-0.02em', marginTop: '0.25rem' }}>{metrics.confirmed}</h2>
            </Card>
            <Card className={styles.cardPad}>
              <span className={styles.muted}>Unclear requirements</span>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 600, letterSpacing: '-0.02em', marginTop: '0.25rem' }}>{metrics.unclear}</h2>
            </Card>
            <Card className={styles.cardPad}>
              <span className={styles.muted}>Missing information items</span>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 600, letterSpacing: '-0.02em', marginTop: '0.25rem' }}>{metrics.missing}</h2>
            </Card>
          </div>

          <div className={styles.gridCards}>
            <Card className={styles.cardPad}>
              <div className={styles.stack}>
                <div>
                  <h2 style={{ fontSize: '1rem' }}>Requirement Classification Breakdown</h2>
                  <p className={styles.muted}>Distribution across all analysed projects</p>
                </div>
                {metrics.totalReqs === 0 ? (
                  <p className={styles.secondaryText}>No classified items yet.</p>
                ) : (
                  <div className={styles.stackSm}>
                    {[
                      { label: 'Confirmed', count: metrics.confirmed, color: 'var(--color-success)' },
                      { label: 'Unclear', count: metrics.unclear, color: 'var(--color-warning)' },
                      { label: 'Missing', count: metrics.missing, color: 'var(--color-info)' },
                    ].map((row) => {
                      const pct = Math.round((row.count / metrics.totalReqs) * 100);
                      return (
                        <div key={row.label} className={styles.barRow}>
                          <div className={styles.rowBetween}>
                            <span className={styles.secondaryText}>{row.label}</span>
                            <span className={styles.muted}>
                              {row.count} ({pct}%)
                            </span>
                          </div>
                          <div className={styles.barTrack}>
                            <div
                              className={styles.barFill}
                              style={{ width: `${pct}%`, background: row.color }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </Card>

            <Card className={styles.cardPad}>
              <div className={styles.stack}>
                <div>
                  <h2 style={{ fontSize: '1rem' }}>Source-Channel Distribution</h2>
                  <p className={styles.muted}>Where your client requests originate</p>
                </div>
                <div className={styles.stackSm}>
                  {metrics.channelEntries.map(([channel, count]) => {
                    const pct = Math.round((count / metrics.totalProjects) * 100);
                    return (
                      <div key={channel} className={styles.barRow}>
                        <div className={styles.rowBetween}>
                          <span className={styles.secondaryText} style={{ textTransform: 'capitalize' }}>
                            {channel}
                          </span>
                          <span className={styles.muted}>
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div className={styles.barTrack}>
                          <div className={styles.barFill} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </Card>
          </div>

          {metrics.history.length > 0 && (
            <Card className={styles.cardPad}>
              <div className={styles.stack}>
                <div>
                  <h2 style={{ fontSize: '1rem' }}>Project Analysis History</h2>
                  <p className={styles.muted}>Chronological log of completed analyses</p>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Project</TableHead>
                      <TableHead>Channel</TableHead>
                      <TableHead>Confirmed</TableHead>
                      <TableHead>Unclear</TableHead>
                      <TableHead>Missing</TableHead>
                      <TableHead>Analysed</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {metrics.history.map((row) => (
                      <TableRow key={row.projectId}>
                        <TableCell>
                          <Link
                            to={`/projects/${row.projectId}`}
                            style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}
                          >
                            {row.title}
                          </Link>
                        </TableCell>
                        <TableCell>
                          <Badge variant="accent">{row.channel}</Badge>
                        </TableCell>
                        <TableCell>{row.confirmed}</TableCell>
                        <TableCell>{row.unclear}</TableCell>
                        <TableCell>{row.missing}</TableCell>
                        <TableCell className={styles.muted}>
                          {new Date(row.analysedAt).toLocaleDateString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
