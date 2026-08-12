import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Archive, ArchiveRestore } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { createClient, updateClient, deleteClient } from '@/lib/db';
import { formatMoney } from '@/lib/currency';
import type { Client } from '@/types';
import { CURRENCIES, CLIENT_COLORS } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ColorPicker, ColorDot } from '@/app/components/ColorPicker';

type FormState = {
  name: string;
  company: string;
  hourlyRate: string;
  currency: string;
  color: string;
  notes: string;
};

const EMPTY_FORM: FormState = {
  name: '',
  company: '',
  hourlyRate: '0',
  currency: 'USD',
  color: CLIENT_COLORS[0],
  notes: '',
};

export function ClientsPage({ search }: { search: string }) {
  const { clients, projects } = useAppStore();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [showArchived, setShowArchived] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients
      .filter((c) => (showArchived ? true : !c.archived))
      .filter((c) => !q || c.name.toLowerCase().includes(q) || (c.company ?? '').toLowerCase().includes(q));
  }, [clients, search, showArchived]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  }

  function openEdit(client: Client) {
    setEditing(client);
    setForm({
      name: client.name,
      company: client.company ?? '',
      hourlyRate: String(client.hourlyRate),
      currency: client.currency,
      color: client.color,
      notes: client.notes ?? '',
    });
    setDialogOpen(true);
  }

  async function handleSave() {
    const payload = {
      name: form.name.trim(),
      company: form.company.trim() || undefined,
      hourlyRate: Number(form.hourlyRate) || 0,
      currency: form.currency,
      color: form.color,
      notes: form.notes.trim() || undefined,
    };
    if (!payload.name) return;

    if (editing) await updateClient(editing.id, payload);
    else await createClient(payload);
    setDialogOpen(false);
  }

  async function handleDelete(client: Client) {
    const usedByProject = projects.some((p) => p.clientId === client.id);
    if (usedByProject) {
      if (!confirm(`${client.name} has projects attached. Delete anyway? This does not delete the projects.`)) return;
    } else if (!confirm(`Delete ${client.name}?`)) {
      return;
    }
    await deleteClient(client.id);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <button
          onClick={() => setShowArchived((v) => !v)}
          className="text-sm text-muted-foreground underline-offset-2 hover:underline"
        >
          {showArchived ? 'Hide archived' : 'Show archived'}
        </button>
        <Button onClick={openCreate} size="sm">
          <Plus className="h-4 w-4" /> Add client
        </Button>
      </div>

      {filtered.length === 0 && (
        <p className="py-10 text-center text-sm text-muted-foreground">No clients yet.</p>
      )}

      <div className="grid grid-cols-2 gap-3">
        {filtered.map((client) => (
          <Card key={client.id} className={client.archived ? 'opacity-60' : undefined}>
            <CardContent className="flex items-start justify-between gap-3 p-4">
              <div className="flex items-start gap-3 min-w-0">
                <ColorDot color={client.color} className="mt-1.5 h-3 w-3" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium">{client.name}</span>
                    {client.archived && <Badge variant="secondary">Archived</Badge>}
                  </div>
                  {client.company && <div className="text-sm text-muted-foreground">{client.company}</div>}
                  <div className="mt-1 text-sm">
                    {formatMoney(client.hourlyRate, client.currency)}
                    <span className="text-muted-foreground">/hr</span>
                  </div>
                  {client.notes && <div className="mt-1 text-xs text-muted-foreground">{client.notes}</div>}
                </div>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button variant="ghost" size="icon" onClick={() => openEdit(client)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => updateClient(client.id, { archived: !client.archived })}
                >
                  {client.archived ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                </Button>
                <Button variant="ghost" size="icon" onClick={() => handleDelete(client)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit client' : 'Add client'}</DialogTitle>
          </DialogHeader>

          <div className="flex flex-col gap-3">
            <div>
              <Label>Name</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
            </div>
            <div>
              <Label>Company</Label>
              <Input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Hourly rate</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.hourlyRate}
                  onChange={(e) => setForm({ ...form, hourlyRate: e.target.value })}
                />
              </div>
              <div>
                <Label>Currency</Label>
                <Select value={form.currency} onValueChange={(v) => setForm({ ...form, currency: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CURRENCIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Color</Label>
              <div className="mt-1.5">
                <ColorPicker value={form.color} onChange={(color) => setForm({ ...form, color })} />
              </div>
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={!form.name.trim()}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
