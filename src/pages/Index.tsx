import { GradientBackdrop } from "@/components/GradientBackdrop";
import { SEO } from "@/components/SEO";
import heroVisual from "@/assets/hero-visual.png";
import { Button } from "@/components/ui/button";
import { TranscriptionForm } from "@/components/transcription/TranscriptionForm";

const Index = () => {
  const title = "VidtoText - AI Video & Audio Transcription | YouTube, URL, Upload";
  const description = "Transform videos and audio into text instantly. Support for YouTube, direct URLs, and file uploads with intelligent language detection.";

  const ld = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: "VidtoText - AI Transcription Service",
    description,
    areaServed: "Global",
    serviceType: "Automatic Speech Recognition",
    provider: { "@type": "Organization", name: "VidtoText" },
  };

  return (
    <>
      <SEO title={title} description={description} image={heroVisual} structuredData={ld} />
      <div className="relative min-h-screen bg-background text-foreground">
        <GradientBackdrop />
        <header className="container mx-auto py-6">
          <nav className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-8 rounded-md bg-gradient-to-tr from-[hsl(var(--brand))] to-[hsl(var(--brand-glow))] shadow-[var(--shadow-elegant)]" aria-hidden />
              <span className="font-semibold">VidtoText</span>
            </div>
            <div className="flex items-center gap-3">
              <a href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Features</a>
              <a href="#how-it-works" className="text-sm text-muted-foreground hover:text-foreground transition-colors">How it works</a>
              <Button asChild variant="outline"><a href="#get-started">Get started</a></Button>
            </div>
          </nav>
        </header>

        <main id="get-started" className="container mx-auto px-4">
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center py-10">
            <div>
              <h1 className="text-4xl md:text-5xl font-semibold tracking-tight">Video to Text in Seconds</h1>
              <p className="mt-4 text-lg text-muted-foreground">Transform YouTube videos, audio files, or any media URL into accurate text transcripts with AI-powered language detection.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button variant="hero" size="lg" asChild><a href="#form">Start transcribing</a></Button>
                <Button variant="secondary" size="lg" asChild>
                  <a href="#how-it-works">Learn more</a>
                </Button>
              </div>
            </div>
            <div className="relative">
              <img src={heroVisual} alt="Audio waveforms illustrating AI transcription" className="w-full h-auto rounded-lg border" loading="lazy" />
            </div>
          </section>

          <section className="py-10" aria-labelledby="form">
            <h2 id="form" className="sr-only">Transcription form</h2>
            <TranscriptionForm />
          </section>

          <section id="features" className="py-14 grid grid-cols-1 md:grid-cols-3 gap-6">
            <article className="rounded-lg border bg-card p-6 shadow-sm">
              <h3 className="font-medium">Multiple formats</h3>
              <p className="mt-2 text-sm text-muted-foreground">MP3, WAV, M4A, MP4, MOV and more. Paste YouTube or direct file URLs.</p>
            </article>
            <article className="rounded-lg border bg-card p-6 shadow-sm">
              <h3 className="font-medium">Accurate output</h3>
              <p className="mt-2 text-sm text-muted-foreground">Punctuation, casing, and speaker labels with low error rates when connected to a provider.</p>
            </article>
            <article className="rounded-lg border bg-card p-6 shadow-sm">
              <h3 className="font-medium">Fast turnaround</h3>
              <p className="mt-2 text-sm text-muted-foreground">Parallel processing and streaming for quick results at scale.</p>
            </article>
          </section>

          <section id="how-it-works" className="py-14">
            <h2 className="text-2xl font-semibold">How it works</h2>
            <ol className="mt-4 grid gap-4 md:grid-cols-3">
              <li className="rounded-lg border bg-card p-6 shadow-sm">
                <div className="text-sm font-medium">1. Provide media</div>
                <p className="mt-2 text-sm text-muted-foreground">Upload a file or paste a URL from any public source.</p>
              </li>
              <li className="rounded-lg border bg-card p-6 shadow-sm">
                <div className="text-sm font-medium">2. We transcribe</div>
                <p className="mt-2 text-sm text-muted-foreground">Your media is processed securely using state-of-the-art ASR.</p>
              </li>
              <li className="rounded-lg border bg-card p-6 shadow-sm">
                <div className="text-sm font-medium">3. Get results</div>
                <p className="mt-2 text-sm text-muted-foreground">Copy or download clean text with timestamps and speakers.</p>
              </li>
            </ol>
          </section>
        </main>

        <footer className="container mx-auto py-10 border-t">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">© {new Date().getFullYear()} VidtoText. All rights reserved.</p>
            <div className="flex gap-4 text-sm">
              <a href="#" className="text-muted-foreground hover:text-foreground">Privacy</a>
              <a href="#" className="text-muted-foreground hover:text-foreground">Terms</a>
              <a href="#" className="text-muted-foreground hover:text-foreground">Contact</a>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
};

export default Index;
