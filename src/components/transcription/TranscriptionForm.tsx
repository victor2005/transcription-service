import { useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";

interface SimJob {
  id: string;
  progress: number;
  status: 'idle' | 'running' | 'done' | 'error';
  result?: string;
  error?: string;
}

const demoTranscript = `Speaker 1: Welcome to your AI transcription demo.\n\nSpeaker 2: This is a simulated result to show how the interface will look once connected to a real transcription provider.\n\nSpeaker 1: Upload an audio or video file, or paste a URL, then click Transcribe.`;

export const TranscriptionForm = () => {
  const [tab, setTab] = useState<'upload' | 'url'>('upload');
  const [url, setUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [job, setJob] = useState<SimJob | null>(null);
  const timerRef = useRef<number | null>(null);

  const canSubmit = useMemo(() => {
    if (job?.status === 'running') return false;
    if (tab === 'url') return url.trim().length > 0;
    return !!file;
  }, [tab, url, file, job?.status]);

  useEffect(() => () => { if (timerRef.current) window.clearInterval(timerRef.current); }, []);

  const startSimulatedJob = () => {
    if (!canSubmit) return;
    const id = Math.random().toString(36).slice(2);
    setJob({ id, progress: 0, status: 'running' });
    toast({ title: 'Transcription started', description: 'We are processing your media. This is a demo simulation.' });

    timerRef.current = window.setInterval(() => {
      setJob(prev => {
        if (!prev) return prev;
        const next = Math.min(prev.progress + Math.random() * 17, 100);
        if (next >= 100) {
          if (timerRef.current) window.clearInterval(timerRef.current);
          return { ...prev, progress: 100, status: 'done', result: demoTranscript };
        }
        return { ...prev, progress: next };
      });
    }, 600);
  };

  const reset = () => {
    setJob(null);
    setUrl('');
    setFile(null);
  };

  const onCopy = async () => {
    if (!job?.result) return;
    await navigator.clipboard.writeText(job.result);
    toast({ title: 'Copied transcript', description: 'Text copied to clipboard.' });
  };

  const onDownload = () => {
    if (!job?.result) return;
    const blob = new Blob([job.result], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'transcript.txt';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <Card className="border-border/60">
      <CardHeader>
        <CardTitle>Transcribe your media</CardTitle>
        <CardDescription>Upload an audio/video file or paste a link. We support common formats like MP3, WAV, MP4, and more.</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={tab} onValueChange={(v) => setTab(v as 'upload' | 'url')}>
          <TabsList>
            <TabsTrigger value="upload">Upload file</TabsTrigger>
            <TabsTrigger value="url">Paste URL</TabsTrigger>
          </TabsList>

          <TabsContent value="upload" className="mt-4">
            <div className="flex items-center gap-3">
              <Input
                type="file"
                accept="audio/*,video/*"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                aria-label="Upload audio or video"
              />
              <Button variant="secondary" onClick={() => setFile(null)} disabled={!file}>Clear</Button>
            </div>
            {file && (
              <p className="mt-2 text-sm text-muted-foreground">Selected: {file.name}</p>
            )}
          </TabsContent>

          <TabsContent value="url" className="mt-4">
            <div className="flex items-center gap-3">
              <Input
                placeholder="https://example.com/audio-or-video.mp3"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                aria-label="Media URL"
              />
              <Button variant="secondary" onClick={() => setUrl('')} disabled={!url}>Clear</Button>
            </div>
          </TabsContent>
        </Tabs>

        <div className="mt-6">
          <Button variant="hero" size="lg" onClick={startSimulatedJob} disabled={!canSubmit}>
            {job?.status === 'running' ? 'Processing…' : 'Transcribe'}
          </Button>
        </div>

        {job && (
          <div className="mt-6 space-y-4">
            <Progress value={job.progress} />
            <p className="text-sm text-muted-foreground">Status: {job.status} • {Math.round(job.progress)}%</p>
            {job.status === 'done' && (
              <div className="space-y-3">
                <Textarea value={job.result} readOnly rows={8} className="resize-none" />
                <div className="flex gap-3">
                  <Button variant="secondary" onClick={onCopy}>Copy</Button>
                  <Button onClick={onDownload}>Download .txt</Button>
                  <Button variant="outline" onClick={reset}>New transcription</Button>
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
      <CardFooter className="justify-between">
        <p className="text-xs text-muted-foreground">This is a demo UI. Connect a real provider to enable production transcription.</p>
        <a href="#how-it-works" className="text-sm text-primary underline-offset-4 hover:underline">How it works</a>
      </CardFooter>
    </Card>
  );
};
