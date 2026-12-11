import { supabase } from '../lib/supabase';

/**
 * Fetch all projects for the authenticated user along with their analyses.
 */
export async function fetchUserProjectsWithAnalyses(userId) {
  if (!userId) return [];

  const { data, error } = await supabase
    .from('projects')
    .select('*, analyses(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;

  return (data || []).map((project) => {
    const sortedAnalyses = [...(project.analyses || [])].sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at),
    );
    return {
      ...project,
      analyses: sortedAnalyses,
      latestAnalysis: sortedAnalyses[0] || null,
    };
  });
}

/**
 * Fetch a single project by ID with its sorted analyses.
 */
export async function fetchProjectById(projectId, userId) {
  if (!projectId || !userId) return null;

  const { data, error } = await supabase
    .from('projects')
    .select('*, analyses(*)')
    .eq('id', projectId)
    .eq('user_id', userId)
    .single();

  if (error) throw error;

  const sortedAnalyses = [...(data.analyses || [])].sort(
    (a, b) => new Date(b.created_at) - new Date(a.created_at),
  );

  return {
    ...data,
    analyses: sortedAnalyses,
    latestAnalysis: sortedAnalyses[0] || null,
  };
}

/**
 * Delete a project owned by the authenticated user (cascades to analyses).
 */
export async function deleteUserProject(projectId, userId) {
  const { error } = await supabase
    .from('projects')
    .delete()
    .eq('id', projectId)
    .eq('user_id', userId);

  if (error) throw error;
}

/**
 * Save user-edited brief separately from the original AI-generated brief.
 */
export async function saveEditedBrief(analysisId, userId, editedBrief) {
  const { data, error } = await supabase
    .from('analyses')
    .update({
      edited_brief: editedBrief,
      updated_at: new Date().toISOString(),
    })
    .eq('id', analysisId)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}
