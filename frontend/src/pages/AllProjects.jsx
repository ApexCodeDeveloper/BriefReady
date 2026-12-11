import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { deleteUserProject, fetchUserProjectsWithAnalyses } from '../services/projects';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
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
import { FolderKanban, Plus, Search, Trash2, ArrowUpRight } from 'lucide-react';
import styles from './WorkspacePages.module.css';

export function AllProjects() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [channelFilter, setChannelFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    setSearch(searchParams.get('q') || '');
  }, [searchParams]);

  async function loadProjects() {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchUserProjectsWithAnalyses(user.id);
      setProjects(data);
    } catch (err) {
      setError(err.message || 'Failed to load projects.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProjects();
  }, [user]);

  const filteredProjects = useMemo(() => {
    return projects
      .filter((p) => {
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          if (!p.title?.toLowerCase().includes(q)) return false;
        }
        if (channelFilter !== 'all' && p.source_channel !== channelFilter) {
          return false;
        }
        const isAnalysed = Boolean(p.latestAnalysis);
        if (statusFilter === 'analysed' && !isAnalysed) return false;
        if (statusFilter === 'awaiting' && isAnalysed) return false;
        return true;
      })
      .sort((a, b) => {
        const diff = new Date(b.created_at) - new Date(a.created_at);
        return sortOrder === 'newest' ? diff : -diff;
      });
  }, [projects, search, channelFilter, statusFilter, sortOrder]);

  const handleDelete = async (projectId) => {
    setDeletingId(projectId);
    try {
      await deleteUserProject(projectId, user.id);
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err.message || 'Failed to delete project.');
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) return <LoadingState size="lg" message="Loading projects..." />;
  if (error) return <ErrorState title="Could not load projects" description={error} onRetry={loadProjects} />;

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1>All Projects</h1>
          <p>Search, filter, and open any project workspace.</p>
        </div>
        <Button variant="primary" onClick={() => navigate('/analyze')}>
          <Plus size={16} />
          New Analysis
        </Button>
      </div>

      <Card className={styles.cardPad}>
        <div className={styles.toolbar}>
          <div className={styles.searchInputWrap}>
            <Search size={15} className={styles.searchIcon} />
            <input
              type="text"
              className={`${styles.input} ${styles.inputWithIcon}`}
              placeholder="Search by project title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className={`${styles.select} ${styles.selectCompact}`}
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            aria-label="Filter by source channel"
          >
            <option value="all">All channels</option>
            <option value="manual">Manual</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="telegram">Telegram</option>
            <option value="instagram">Instagram</option>
            <option value="email">Email</option>
            <option value="other">Other</option>
          </select>

          <select
            className={`${styles.select} ${styles.selectCompact}`}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            <option value="analysed">Analysed</option>
            <option value="awaiting">Awaiting analysis</option>
          </select>

          <select
            className={`${styles.select} ${styles.selectCompact}`}
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            aria-label="Sort by creation date"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>
      </Card>

      {filteredProjects.length === 0 ? (
        <Card className={styles.cardPad}>
          <EmptyState
            icon={FolderKanban}
            title={projects.length === 0 ? 'No projects yet' : 'No matching projects'}
            description={
              projects.length === 0
                ? 'Create your first analysis to start organising client requirements.'
                : 'Try adjusting your search or filter criteria.'
            }
            action={projects.length === 0 ? () => navigate('/analyze') : undefined}
            actionLabel={projects.length === 0 ? 'New Analysis' : undefined}
          />
        </Card>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Project</TableHead>
              <TableHead>Channel</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Requirements</TableHead>
              <TableHead>Last Updated</TableHead>
              <TableHead style={{ textAlign: 'right' }}>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredProjects.map((project) => {
              const latest = project.latestAnalysis;
              const confirmed = latest?.confirmed_requirements?.length || 0;
              const unclear = latest?.unclear_requirements?.length || 0;
              const missing = latest?.missing_information?.length || 0;
              const lastUpdated =
                latest?.updated_at || latest?.created_at || project.updated_at || project.created_at;

              return (
                <TableRow key={project.id}>
                  <TableCell>
                    <Link
                      to={`/projects/${project.id}`}
                      style={{
                        display: 'block',
                        fontWeight: 600,
                        color: 'var(--color-text-primary)',
                        marginBottom: '0.2rem',
                      }}
                    >
                      {project.title}
                    </Link>
                    <div
                      className={styles.muted}
                      style={{
                        maxWidth: 360,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {project.request_text}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="accent">{project.source_channel}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={latest ? 'success' : 'warning'}>
                      {latest ? 'Analysed' : 'Awaiting'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {latest ? (
                      <div className={styles.rowGap}>
                        <Badge variant="success">{confirmed} Confirmed</Badge>
                        <Badge variant="warning">{unclear} Unclear</Badge>
                        <Badge variant="info">{missing} Missing</Badge>
                      </div>
                    ) : (
                      <span className={styles.muted}>—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <span className={styles.muted}>
                      {new Date(lastUpdated).toLocaleDateString()}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className={styles.rowGap} style={{ justifyContent: 'flex-end' }}>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/projects/${project.id}`)}
                      >
                        Open
                        <ArrowUpRight size={13} />
                      </Button>

                      {confirmDeleteId === project.id ? (
                        <>
                          <Button
                            variant="danger"
                            size="sm"
                            loading={deletingId === project.id}
                            onClick={() => handleDelete(project.id)}
                          >
                            Confirm
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </Button>
                        </>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setConfirmDeleteId(project.id)}
                          aria-label={`Delete ${project.title}`}
                        >
                          <Trash2 size={14} />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
