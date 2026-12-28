import { useState, useCallback, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PageHero } from "@/components/PageHero";
import { Header } from "@/components/Header";
import { InputSection } from "@/components/InputSection";
import { ControlPanel } from "@/components/ControlPanel";
import { PDFPreview } from "@/components/PDFPreview";
import { ProgressModal } from "@/components/ProgressModal";
import { SuccessModal } from "@/components/SuccessModal";
import { TemplateSelector } from "@/components/TemplateSelector";
import { Footer } from "@/components/Footer";

import { useToast } from "@/hooks/use-toast";
import { DocumentSection } from "@/types/pdf";
import { Button } from "@/components/ui/button";
import { Plus, ShieldCheck, Lock, Wifi, Sparkles } from "lucide-react";
import { generatePdfsClient } from "@/lib/clientPdfGenerator";
import { SEOHead } from "@/components/SEOHead";

const createDoc = (title = "Untitled Document"): DocumentSection => ({
  id: crypto.randomUUID(),
  title,
  content: "",
});

const Index = () => {
  const [documents, setDocuments] = useState<DocumentSection[]>([createDoc("Document 1")]);
  const [language, setLanguage] = useState("auto");
  const [pageSize, setPageSize] = useState("A4");
  const [selectedTemplate, setSelectedTemplate] = useState("professional");
  const [isGenerating, setIsGenerating] = useState(false);
  const [progressStage, setProgressStage] = useState("");
  const [progressCurrent, setProgressCurrent] = useState(0);
  const [progressTotal, setProgressTotal] = useState(0);
  const [showSuccess, setShowSuccess] = useState(false);
  const [generatedPdfs, setGeneratedPdfs] = useState<
    Array<{ title: string; url: string; sizeBytes: number }>
  >([]);

  const { toast } = useToast();
  const navigate = useNavigate();

  // Revoke old blob URLs when PDFs are replaced/unmounted
  useEffect(() => {
    return () => {
      generatedPdfs.forEach((p) => {
        if (p.url?.startsWith("blob:")) URL.revokeObjectURL(p.url);
      });
    };
  }, [generatedPdfs]);

  const addDocument = () => {
    if (documents.length >= 5) {
      toast({
        title: "Limit Reached",
        description: "Maximum 5 documents at once",
        variant: "destructive",
      });
      return;
    }
    setDocuments((prev) => [...prev, createDoc(`Document ${prev.length + 1}`)]);
  };

  const removeDocument = (id: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== id));
  };

  const updateDocTitle = (id: string, title: string) => {
    setDocuments((prev) => prev.map((d) => (d.id === id ? { ...d, title } : d)));
  };

  const updateDocContent = (id: string, content: string) => {
    setDocuments((prev) => prev.map((d) => (d.id === id ? { ...d, content } : d)));
  };

  const handleGenerate = useCallback(async () => {
    const nonEmpty = documents.filter((d) => d.content.trim());
    if (nonEmpty.length === 0) {
      toast({
        title: "Input Required",
        description: "Please enter content for at least one document",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    setProgressCurrent(0);
    setProgressTotal(nonEmpty.length);
    setProgressStage("Generating in your browser...");

    try {
      const pdfs = await generatePdfsClient({
        documents: nonEmpty,
        template: selectedTemplate,
        pageSize,
        language,
        onProgress: (current, total, stage) => {
          setProgressCurrent(current);
          setProgressTotal(total);
          setProgressStage(stage);
        },
      });

      setGeneratedPdfs(pdfs.map((p) => ({ title: p.title, url: p.url, sizeBytes: p.sizeBytes })));
      setIsGenerating(false);
      setShowSuccess(true);
    } catch (err: unknown) {
      console.error("Client PDF generation failed:", err);
      setIsGenerating(false);
      const message =
        err instanceof Error ? err.message : "Something went wrong generating your PDFs";
      toast({ title: "Generation Failed", description: message, variant: "destructive" });
    }
  }, [documents, selectedTemplate, pageSize, language, toast]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SEOHead />
      <Header />

      <PageHero slug="app" title="Text to PDF" tagline="Type or paste your text, pick a look and get a PDF. 15 templates, up to 5 documents at once." wide />

      <main className="container mx-auto px-4 sm:px-5 pb-10 max-w-6xl flex-1">
        <TemplateSelector selectedTemplate={selectedTemplate} onTemplateChange={setSelectedTemplate} />

        <ControlPanel
          language={language}
          setLanguage={setLanguage}
          pageSize={pageSize}
          setPageSize={setPageSize}
          onGenerate={handleGenerate}
          disabled={isGenerating}
        />

        <div className="grid md:grid-cols-2 gap-6 mb-4">
          {documents.map((doc, idx) => (
            <InputSection
              key={doc.id}
              id={doc.id}
              title={doc.title}
              value={doc.content}
              onTitleChange={(t) => updateDocTitle(doc.id, t)}
              onContentChange={(c) => updateDocContent(doc.id, c)}
              onRemove={() => removeDocument(doc.id)}
              canRemove={documents.length > 1}
              language={language}
              index={idx}
            />
          ))}
        </div>

        <Button onClick={addDocument} variant="outline" className="w-full mb-8 border-dashed border-2 h-14 text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors">
          <Plus className="w-5 h-5 mr-2" />
          Add Document ({documents.length}/5)
        </Button>

        {generatedPdfs.length > 0 && (
          <PDFPreview pdfs={generatedPdfs} />
        )}
      </main>

      <ProgressModal isOpen={isGenerating} current={progressCurrent} total={progressTotal} stage={progressStage} />
      <SuccessModal isOpen={showSuccess} onClose={() => setShowSuccess(false)} pdfs={generatedPdfs} />
      <Footer />
    </div>
  );
};

export default Index;
