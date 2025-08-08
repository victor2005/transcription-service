import { useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

interface TranscriptionJob {
  id: string;
  progress: number;
  status: 'idle' | 'running' | 'done' | 'error';
  result?: string;
  error?: string;
  language?: string;
  engine?: string;
  model?: string;
  title?: string;
}

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const TranscriptionForm = () => {
  const [tab, setTab] = useState<'upload' | 'url'>('upload');
  const [url, setUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [job, setJob] = useState<TranscriptionJob | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const canSubmit = useMemo(() => {
    if (job?.status === 'running') return false;
    if (tab === 'url') return url.trim().length > 0;
    return !!file;
  }, [tab, url, file, job?.status]);

  useEffect(() => () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  const startTranscription = async () => {
    if (!canSubmit) return;

    abortControllerRef.current = new AbortController();
    const id = Math.random().toString(36).slice(2);
    setJob({ id, progress: 0, status: 'running' });

    try {
      let response: Response;
      
      if (tab === 'url') {
        // URL transcription
        toast({ title: 'Processing URL', description: 'Downloading and transcribing media...' });
        
        response = await fetch(`${API_BASE_URL}/api/transcribe`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: url.trim() }),
          signal: abortControllerRef.current.signal,
        });
      } else {
        // File upload transcription
        if (!file) return;
        
        toast({ title: 'Uploading file', description: 'Processing your media file...' });
        
        const formData = new FormData();
        formData.append('file', file);
        
        response = await fetch(`${API_BASE_URL}/api/transcribe`, {
          method: 'POST',
          body: formData,
          signal: abortControllerRef.current.signal,
        });
      }

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Transcription failed');
      }

      setJob({
        id: data.jobId || id,
        progress: 100,
        status: 'done',
        result: data.text,
        language: data.language,
        engine: data.engine,
        model: data.model,
        title: data.title,
      });

      toast({ 
        title: 'Transcription complete!', 
        description: `Language: ${data.language} • Engine: ${data.engine}` 
      });
      
    } catch (error) {
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          toast({ title: 'Cancelled', description: 'Transcription was cancelled' });
        } else {
          setJob(prev => ({ ...prev!, status: 'error', error: error.message }));
          toast({ 
            title: 'Error', 
            description: error.message,
            variant: 'destructive'
          });
        }
      }
    }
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
          <Button variant="hero" size="lg" onClick={startTranscription} disabled={!canSubmit}>
            {job?.status === 'running' && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {job?.status === 'running' ? 'Processing…' : 'Transcribe'}
          </Button>
        </div>

        {job && (
          <div className="mt-6 space-y-4">
            {job.status === 'running' && (
              <>
                <Progress value={job.progress} className="animate-pulse" />
                <p className="text-sm text-muted-foreground">Processing... Please wait</p>
              </>
            )}
            {job.status === 'error' && (
              <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20">
                <p className="text-sm text-destructive">Error: {job.error}</p>
              </div>
            )}
            {job.status === 'done' && (
              <div className="space-y-3">
                {job.title && (
                  <div className="p-3 bg-muted/50 rounded-lg">
                    <p className="text-sm font-medium">{job.title}</p>
                  </div>
                )}
                <Textarea value={job.result} readOnly rows={10} className="resize-none font-mono text-sm" />
                <div className="flex flex-wrap gap-3 items-center justify-between">
                  <div className="flex gap-3">
                    <Button variant="secondary" onClick={onCopy}>Copy</Button>
                    <Button onClick={onDownload}>Download .txt</Button>
                    <Button variant="outline" onClick={reset}>New transcription</Button>
                  </div>
                  {(job.language || job.engine) && (
                    <p className="text-xs text-muted-foreground">
                      {job.language && `Language: ${job.language}`}
                      {job.language && job.engine && ' • '}
                      {job.engine && `Engine: ${job.engine}`}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
      <CardFooter className="justify-between">
        <p className="text-xs text-muted-foreground">Powered by Whisper & SenseVoice AI models</p>
        <a href="#how-it-works" className="text-sm text-primary underline-offset-4 hover:underline">How it works</a>
      </CardFooter>
    </Card>
  );
};
