import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, ArrowRight, Globe } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { createRule, updateRule, deleteRule } from '@/lib/db';
import type { Rule, RuleMatchType } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ColorDot } from '@/app/components/ColorPicker';

type FormState = {
  pattern: string;
  matchType: RuleMatchType;
  clientId: string;
  projectId: string;
  taskId: string;
};

const MATCH_LABELS: Record<RuleMatchType, string> = {
  domain: 'Domain',
  prefix: 'URL Prefix',
  wildcard: 'Wildcard',
};

const MATCH_PLACEHOLDERS: Record<RuleMatchType, string> = {
  domain: 'github.com',
  prefix: 'https://github.com/company/',
  wildcard: 'linear.app/*',
};

const emptyForm = (clientId = ''): FormState => ({
  pattern: '',
  matchType: 'domain',
  clientId,
  projectId: '',
  taskId: '',
});

export function RulesPage() {
  const { clients, projects, tasks, rules } = useAppStore();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Rule | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());

  const clientById = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);
  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);
  const taskById = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks]);

  const sortedRules = useMemo(() => [...rules].sort((a, b) => b.priority - a.priority), [rules]);

  const projectsForClient = projects.filter((p) => p.clientId === form.clientId);
  const tasksForProject = tasks.filter((t) => t.projectId === form.projectId);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm(clients[0]?.id ?? ''));
    setDialogOpen(true);
  }

  function openEdit(rule: Rule) {
    setEditing(rule);
    setForm({
      pattern: rule.pattern,
      matchType: rule.matchType,
      clientId: rule.clientId,
      projectId: rule.projectId,
      taskId: rule.taskId ?? '',
    });
    setDialogOpen(true);
  }

  async function handleSave() {
    if (!form.pattern.trim() || !form.clientId || !form.projectId) return;
    const payload = {
      pattern: form.pattern.trim(),
      matchType: form.matchType,
      clientId: form.clientId,
      projectId: form.projectId,
      taskId: form.taskId || undefined,
      enabled: editing?.enabled ?? true,
      priority: editing?.priority ?? Date.now(),
    };
    if (editing) await updateRule(editing.id, payload);
    else await createRule(payload);
    setDialogOpen(false);
  }

  async function handleDelete(rule: Rule) {
    if (!confirm(`Delete rule "${rule.pattern}"?`)) return;
    await deleteRule(rule.id);
  }

  if (clients.length === 0 || projects.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        Add a client and project first, then create Browser Rules to auto-track them.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          When the active tab matches a rule, BrowserBill starts tracking automatically. First match wins.
        </p>
        <Button onClick={openCreate} size="sm">
          <Plus className="h-4 w-4" /> Add rule
        </Button>
      </div>

      {sortedRules.length === 0 && (
        <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-muted-foreground">
          <Globe className="h-8 w-8" />
          No rules yet — nothing will be tracked automatically until you add one.
        </div>
      )}

      <div className="flex flex-col gap-2">
        {sortedRules.map((rule) => {
          const client = clientById.get(rule.clientId);
          const project = projectById.get(rule.projectId);
          const task = rule.taskId ? taskById.get(rule.taskId) : undefined;
          return (
            <Card key={rule.id} className={!rule.enabled ? 'opacity-60' : undefined}>
              <CardContent className="flex items-center justify-between gap-3 p-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Badge variant="outline">{MATCH_LABELS[rule.matchType]}</Badge>
                  <code className="truncate rounded bg-secondary px-2 py-1 text-xs">{rule.pattern}</code>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <div className="flex items-center gap-1.5 text-sm min-w-0">
                    {client && <ColorDot color={client.color} />}
                    <span className="truncate font-medium">{client?.name}</span>
                    <span className="text-muted-foreground">/</span>
                    <span className="truncate">{project?.name}</span>
                    {task && (
                      <>
                        <span className="text-muted-foreground">/</span>
                        <span className="truncate text-muted-foreground">{task.name}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Switch checked={rule.enabled} onCheckedChange={(v) => updateRule(rule.id, { enabled: v })} />
                  <Button variant="ghost" size="icon" onClick={() => openEdit(rule)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(rule)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit rule' : 'Add rule'}</DialogTitle>
            <DialogDescription>Map a URL pattern to a client, project, and optional task.</DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3">
            <div>
              <Label>Match type</Label>
              <Select value={form.matchType} onValueChange={(v) => setForm({ ...form, matchType: v as RuleMatchType })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(MATCH_LABELS) as RuleMatchType[]).map((mt) => (
                    <SelectItem key={mt} value={mt}>
                      {MATCH_LABELS[mt]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Pattern</Label>
              <Input
                value={form.pattern}
                onChange={(e) => setForm({ ...form, pattern: e.target.value })}
                placeholder={MATCH_PLACEHOLDERS[form.matchType]}
                autoFocus
              />
            </div>
            <div>
              <Label>Client</Label>
              <Select
                value={form.clientId}
                onValueChange={(v) => setForm({ ...form, clientId: v, projectId: '', taskId: '' })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select client" />
                </SelectTrigger>
                <SelectContent>
                  {clients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Project</Label>
              <Select
                value={form.projectId}
                onValueChange={(v) => setForm({ ...form, projectId: v, taskId: '' })}
                disabled={!form.clientId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select project" />
                </SelectTrigger>
                <SelectContent>
                  {projectsForClient.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Task (optional)</Label>
              <Select
                value={form.taskId || '__none'}
                onValueChange={(v) => setForm({ ...form, taskId: v === '__none' ? '' : v })}
                disabled={!form.projectId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="No task" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">No task</SelectItem>
                  {tasksForProject.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={!form.pattern.trim() || !form.clientId || !form.projectId}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
