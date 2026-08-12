import { useRef } from 'react';
import { Download, Upload, FileJson, FileSpreadsheet } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { updateKey } from '@/lib/storage';
import { CURRENCIES } from '@/types';
import type { ThemeMode, TimeFormat, BadgeMode, WeekStart } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { exportBackupJson, exportEntriesCsv, exportEntriesJson, importBackupJson } from '@/lib/export';

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-2">
      <Label className="text-sm">{label}</Label>
      {children}
    </div>
  );
}

export function SettingsPage() {
  const settings = useAppStore((s) => s.settings);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function patch<K extends keyof typeof settings>(key: K, value: (typeof settings)[K]) {
    updateKey('settings', (s) => ({ ...s, [key]: value }));
  }

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!confirm('Importing will replace all local data with the contents of this backup. Continue?')) return;
    await importBackupJson(file);
    alert('Backup imported.');
  }

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <Card>
        <CardHeader><CardTitle>Appearance</CardTitle></CardHeader>
        <CardContent className="divide-y divide-border">
          <Row label="Theme">
            <Select value={settings.theme} onValueChange={(v) => patch('theme', v as ThemeMode)}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="light">Light</SelectItem>
                <SelectItem value="dark">Dark</SelectItem>
                <SelectItem value="system">System</SelectItem>
              </SelectContent>
            </Select>
          </Row>
          <Row label="Time format">
            <Select value={settings.timeFormat} onValueChange={(v) => patch('timeFormat', v as TimeFormat)}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="12">12-hour</SelectItem>
                <SelectItem value="24">24-hour</SelectItem>
              </SelectContent>
            </Select>
          </Row>
          <Row label="Week starts on">
            <Select value={String(settings.weekStartsOn)} onValueChange={(v) => patch('weekStartsOn', Number(v) as WeekStart)}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="1">Monday</SelectItem>
                <SelectItem value="0">Sunday</SelectItem>
              </SelectContent>
            </Select>
          </Row>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Tracking</CardTitle></CardHeader>
        <CardContent className="divide-y divide-border">
          <Row label="Idle timeout">
            <Select
              value={String(settings.idleTimeoutMinutes)}
              onValueChange={(v) => patch('idleTimeoutMinutes', Number(v) as typeof settings.idleTimeoutMinutes)}
            >
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                {[1, 5, 10, 15, 30].map((m) => (
                  <SelectItem key={m} value={String(m)}>
                    {m} min
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Row>
          <Row label="Default currency">
            <Select value={settings.defaultCurrency} onValueChange={(v) => patch('defaultCurrency', v)}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Row>
          <Row label="Extension badge shows">
            <Select value={settings.badgeMode} onValueChange={(v) => patch('badgeMode', v as BadgeMode)}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="hours">Hours</SelectItem>
                <SelectItem value="revenue">Revenue</SelectItem>
              </SelectContent>
            </Select>
          </Row>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Export</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={exportEntriesCsv}>
            <FileSpreadsheet className="h-4 w-4" /> Export entries (CSV)
          </Button>
          <Button variant="outline" onClick={exportEntriesJson}>
            <FileJson className="h-4 w-4" /> Export entries (JSON)
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Backup</CardTitle></CardHeader>
        <CardContent className="flex flex-col gap-2">
          <p className="text-sm text-muted-foreground">
            All data lives only in this browser. Back it up regularly — there is no cloud sync.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={exportBackupJson}>
              <Download className="h-4 w-4" /> Export backup
            </Button>
            <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
              <Upload className="h-4 w-4" /> Import backup
            </Button>
            <input ref={fileInputRef} type="file" accept="application/json" className="hidden" onChange={handleImportFile} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
