import { useState, useEffect, useCallback } from 'react';
import { githubStorage } from '@/services/githubStorage';
import { useToast } from '@/hooks/use-toast';

export interface ProjectNode {
  id: string;
  x: number;
  y: number;
  title: string;
  description?: string;
  color?: string;
  shape?: 'circle' | 'rectangle' | 'diamond' | 'star';
  fontSize?: number;
  notes?: string;
}

export interface ProjectConnection {
  id: string;
  from: string;
  to: string;
  color?: string;
  style?: 'solid' | 'dashed' | 'dotted';
  label?: string;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  nodes: ProjectNode[];
  connections: ProjectConnection[];
  settings: {
    layout?: 'freeform' | 'tree' | 'fishbone' | 'timeline' | 'radial';
    theme?: string;
    gridSize?: number;
    snapToGrid?: boolean;
  };
  created_at?: string;
  updated_at?: string;
}

const projectPath = (id: string) => `data/projects/${id}.json`;

export function useProjects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  // file SHAs so updates hit the GitHub Contents API correctly
  const [shas, setShas] = useState<Record<string, string>>({});
  const { toast } = useToast();

  const notConfigured = () => {
    toast({
      title: 'GitHub not connected',
      description: 'Private project storage is not connected yet. Existing legacy projects are unchanged.',
      variant: 'destructive',
    });
  };

  const loadProjects = useCallback(async () => {
    if (!githubStorage.isConfigured()) {
      setProjects([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const files = await githubStorage.listDir('data/projects');
      const jsonFiles = files.filter((f) => f.name.endsWith('.json'));
      const loaded: Project[] = [];
      const newShas: Record<string, string> = {};
      await Promise.all(
        jsonFiles.map(async (f) => {
          const file = await githubStorage.getFile(f.path);
          if (!file) return;
          try {
            const p = JSON.parse(file.content) as Project;
            loaded.push(p);
            newShas[p.id] = file.sha;
          } catch {
            console.error('Skipping unparseable project file:', f.path);
          }
        })
      );
      loaded.sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''));
      setProjects(loaded);
      setShas(newShas);
    } catch (error) {
      console.error('Error loading projects:', error);
      toast({ title: 'Error', description: 'Failed to load projects from GitHub', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const saveProject = async (project: Omit<Project, 'created_at' | 'updated_at'>) => {
    if (!githubStorage.isConfigured()) {
      notConfigured();
      return false;
    }
    setSaving(true);
    try {
      const existing = projects.find((p) => p.id === project.id);
      const now = new Date().toISOString();
      const full: Project = {
        ...project,
        created_at: existing?.created_at || now,
        updated_at: now,
      };
      const sha = await githubStorage.putFile(
        projectPath(project.id),
        JSON.stringify(full, null, 2),
        `projects: save "${project.name}"`,
        shas[project.id]
      );
      setShas((s) => ({ ...s, [project.id]: sha }));
      setProjects((ps) => {
        const rest = ps.filter((p) => p.id !== project.id);
        return [full, ...rest];
      });
      toast({ title: 'Saved', description: `"${project.name}" committed to GitHub` });
      return true;
    } catch (error) {
      console.error('Error saving project:', error);
      toast({ title: 'Error', description: 'Failed to save project to GitHub', variant: 'destructive' });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const createProject = async (name: string, description?: string) => {
    const newProject: Omit<Project, 'created_at' | 'updated_at'> = {
      id: crypto.randomUUID(),
      name,
      description,
      nodes: [],
      connections: [],
      settings: { layout: 'freeform', gridSize: 20, snapToGrid: false },
    };
    const success = await saveProject(newProject);
    return success ? (newProject as Project) : null;
  };

  const deleteProject = async (projectId: string) => {
    if (!githubStorage.isConfigured()) {
      notConfigured();
      return;
    }
    try {
      const name = projects.find((p) => p.id === projectId)?.name || projectId;
      await githubStorage.deleteFile(projectPath(projectId), `projects: delete "${name}"`, shas[projectId]);
      setProjects((ps) => ps.filter((p) => p.id !== projectId));
      setShas((s) => {
        const { [projectId]: _gone, ...rest } = s;
        return rest;
      });
      toast({ title: 'Deleted', description: 'Project removed from GitHub' });
    } catch (error) {
      console.error('Error deleting project:', error);
      toast({ title: 'Error', description: 'Failed to delete project', variant: 'destructive' });
    }
  };

  const exportProject = (project: Project, format: 'json' | 'pdf' | 'png' = 'json') => {
    if (format === 'json') {
      const dataStr = JSON.stringify(project, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${project.name}.json`;
      link.click();
      URL.revokeObjectURL(url);
    }
  };

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  return {
    projects,
    loading,
    saving,
    saveProject,
    createProject,
    deleteProject,
    exportProject,
    refreshProjects: loadProjects,
  };
}
