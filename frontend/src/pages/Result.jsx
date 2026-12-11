import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { LoadingState } from '../components/ui/LoadingState';
import { ErrorState } from '../components/ui/ErrorState';

/**
 * Resolves an analysis ID to its parent Project Details Workspace (/projects/:id).
 */
export function Result() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id || !user) return;
    supabase
      .from('analyses')
      .select('project_id')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()
      .then(({ data, error: err }) => {
        if (err || !data?.project_id) {
          setError(err?.message || 'Analysis not found.');
          return;
        }
        navigate(`/projects/${data.project_id}`, { replace: true });
      });
  }, [id, user, navigate]);

  if (error) {
    return (
      <ErrorState
        title="Analysis not found"
        description={error}
        onRetry={() => navigate('/projects')}
        retryLabel="Back to All Projects"
      />
    );
  }

  return <LoadingState size="lg" message="Opening project workspace..." />;
}
