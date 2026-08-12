import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAppStore } from '@/store/useAppStore';
import { useChartColors } from '@/lib/useChartColors';
import { entryDuration } from '@/lib/stats';
import { dayKey, startOfDay } from '@/lib/time';
import { calcRevenue, formatMoney } from '@/lib/currency';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { ColorDot } from '@/app/components/ColorPicker';

function toInputDate(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function ReportsPage() {
  const { clients, projects, tasks, timeEntries, settings } = useAppStore();
  const colors = useChartColors();

  const [clientFilter, setClientFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [taskFilter, setTaskFilter] = useState('all');
  const [billableFilter, setBillableFilter] = useState<'all' | 'billable' | 'nonbillable'>('all');
  const [dateFrom, setDateFrom] = useState(toInputDate(Date.now() - 29 * 86_400_000));
  const [dateTo, setDateTo] = useState(toInputDate(Date.now()));
  const [groupMode, setGroupMode] = useState<'client' | 'project'>('client');

  const clientById = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);
  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const rangeStart = startOfDay(new Date(dateFrom).getTime());
  const rangeEnd = startOfDay(new Date(dateTo).getTime()) + 86_400_000 - 1;

  const filtered = useMemo(() => {
    return timeEntries.filter((e) => {
      if (e.startTime < rangeStart || e.startTime > rangeEnd) return false;
      if (clientFilter !== 'all' && e.clientId !== clientFilter) return false;
      if (projectFilter !== 'all' && e.projectId !== projectFilter) return false;
      if (taskFilter !== 'all' && e.taskId !== taskFilter) return false;
      if (billableFilter === 'billable' && !e.billable) return false;
      if (billableFilter === 'nonbillable' && e.billable) return false;
      return true;
    });
  }, [timeEntries, rangeStart, rangeEnd, clientFilter, projectFilter, taskFilter, billableFilter]);

  const projectOptions = clientFilter === 'all' ? projects : projects.filter((p) => p.clientId === clientFilter);
  const taskOptions = projectFilter === 'all' ? tasks : tasks.filter((t) => t.projectId === projectFilter);

  const byDay = useMemo(() => {
    const map = new Map<string, { day: string; hours: number; revenue: number }>();
    for (const e of filtered) {
      const key = dayKey(e.startTime);
      const duration = entryDuration(e);
      const client = clientById.get(e.clientId);
      const revenue = e.billable && client ? calcRevenue(duration, client.hourlyRate) : 0;
      const row = map.get(key) ?? { day: key.slice(5), hours: 0, revenue: 0 };
      row.hours += duration / 3_600_000;
      row.revenue += revenue;
      map.set(key, row);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, v]) => v);
  }, [filtered, clientById]);

  const byClient = useMemo(() => {
    const map = new Map<string, { name: string; hours: number; revenue: number }>();
    for (const e of filtered) {
      const client = clientById.get(e.clientId);
      const name = client?.name ?? 'Unknown';
      const duration = entryDuration(e);
      const revenue = e.billable && client ? calcRevenue(duration, client.hourlyRate) : 0;
      const row = map.get(e.clientId) ?? { name, hours: 0, revenue: 0 };
      row.hours += duration / 3_600_000;
      row.revenue += revenue;
      map.set(e.clientId, row);
    }
    return [...map.values()].sort((a, b) => b.revenue - a.revenue);
  }, [filtered, clientById]);

  const byProject = useMemo(() => {
    const map = new Map<string, { name: string; hours: number; revenue: number }>();
    for (const e of filtered) {
      const client = clientById.get(e.clientId);
      const project = projectById.get(e.projectId);
      const name = project?.name ?? 'Unknown';
      const duration = entryDuration(e);
      const revenue = e.billable && client ? calcRevenue(duration, client.hourlyRate) : 0;
      const row = map.get(e.projectId) ?? { name, hours: 0, revenue: 0 };
      row.hours += duration / 3_600_000;
      row.revenue += revenue;
      map.set(e.projectId, row);
    }
    return [...map.values()].sort((a, b) => b.revenue - a.revenue);
  }, [filtered, clientById, projectById]);

  const currency = settings.defaultCurrency;
  const tableRows = groupMode === 'client' ? byClient : byProject;

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardContent className="flex flex-wrap items-end gap-3 p-4">
          <div>
            <Label>Client</Label>
            <Select value={clientFilter} onValueChange={(v) => { setClientFilter(v); setProjectFilter('all'); setTaskFilter('all'); }}>
              <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All clients</SelectItem>
                {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Project</Label>
            <Select value={projectFilter} onValueChange={(v) => { setProjectFilter(v); setTaskFilter('all'); }}>
              <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All projects</SelectItem>
                {projectOptions.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Task</Label>
            <Select value={taskFilter} onValueChange={setTaskFilter}>
              <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All tasks</SelectItem>
                {taskOptions.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Billable</Label>
            <Select value={billableFilter} onValueChange={(v) => setBillableFilter(v as typeof billableFilter)}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="billable">Billable</SelectItem>
                <SelectItem value="nonbillable">Non-billable</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>From</Label>
            <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-36" />
          </div>
          <div>
            <Label>To</Label>
            <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-36" />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle>Hours per day</CardTitle></CardHeader>
          <CardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byDay}>
                <CartesianGrid stroke={colors.grid} vertical={false} />
                <XAxis dataKey="day" stroke={colors.axis} fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke={colors.axis} fontSize={11} tickLine={false} axisLine={false} width={30} />
                <Tooltip formatter={(v: number) => `${v.toFixed(1)}h`} contentStyle={{ fontSize: 12 }} />
                <Bar dataKey="hours" fill={colors.primary} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Revenue per day</CardTitle></CardHeader>
          <CardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byDay}>
                <CartesianGrid stroke={colors.grid} vertical={false} />
                <XAxis dataKey="day" stroke={colors.axis} fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke={colors.axis} fontSize={11} tickLine={false} axisLine={false} width={40} />
                <Tooltip formatter={(v: number) => formatMoney(v, currency)} contentStyle={{ fontSize: 12 }} />
                <Bar dataKey="revenue" fill={colors.palette[2]} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Hours by client</CardTitle></CardHeader>
          <CardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byClient} layout="vertical" margin={{ left: 12 }}>
                <CartesianGrid stroke={colors.grid} horizontal={false} />
                <XAxis type="number" stroke={colors.axis} fontSize={11} tickLine={false} axisLine={false} />
                <YAxis dataKey="name" type="category" stroke={colors.axis} fontSize={11} tickLine={false} axisLine={false} width={90} />
                <Tooltip formatter={(v: number) => `${v.toFixed(1)}h`} contentStyle={{ fontSize: 12 }} />
                <Bar dataKey="hours" fill={colors.palette[1]} radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Hours by project</CardTitle></CardHeader>
          <CardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byProject} layout="vertical" margin={{ left: 12 }}>
                <CartesianGrid stroke={colors.grid} horizontal={false} />
                <XAxis type="number" stroke={colors.axis} fontSize={11} tickLine={false} axisLine={false} />
                <YAxis dataKey="name" type="category" stroke={colors.axis} fontSize={11} tickLine={false} axisLine={false} width={90} />
                <Tooltip formatter={(v: number) => `${v.toFixed(1)}h`} contentStyle={{ fontSize: 12 }} />
                <Bar dataKey="hours" fill={colors.palette[3]} radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle>Breakdown</CardTitle>
          <Tabs value={groupMode} onValueChange={(v) => setGroupMode(v as typeof groupMode)}>
            <TabsList>
              <TabsTrigger value="client">By client</TabsTrigger>
              <TabsTrigger value="project">By project</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{groupMode === 'client' ? 'Client' : 'Project'}</TableHead>
                <TableHead>Hours</TableHead>
                <TableHead>Revenue</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tableRows.map((row) => (
                <TableRow key={row.name}>
                  <TableCell className="flex items-center gap-2">
                    <ColorDot color={colors.palette[tableRows.indexOf(row) % colors.palette.length]} />
                    {row.name}
                  </TableCell>
                  <TableCell className="tabular-nums">{row.hours.toFixed(2)}h</TableCell>
                  <TableCell className="tabular-nums">{formatMoney(row.revenue, currency)}</TableCell>
                </TableRow>
              ))}
              {tableRows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground">
                    No data for this range.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
