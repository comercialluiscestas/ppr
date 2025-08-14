import React from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { UploadPanel } from "@/components/image/UploadPanel";
import { PreviewPanel } from "@/components/image/PreviewPanel";
import { SourcesPanel } from "@/components/image/SourcesPanel";
import { ChatPanel } from "@/components/image/ChatPanel";
import { editImageViaEdge } from "@/services/imageEditor";
import type { Mode, OutputFormat, PresetKey } from "@/services/imageEditor";
import { Progress } from "@/components/ui/progress";

const Wrapping = () => {
  const navigate = useNavigate();
  const { session } = useAuth();
  const { toast } = useToast();

  const [designFile, setDesignFile] = React.useState<File | null>(null);
  const [objectFile, setObjectFile] = React.useState<File | null>(null);
  const [maskFile, setMaskFile] = React.useState<File | null>(null);
  const [mode, setMode] = React.useState<Mode>("normal");
  const [preset, setPreset] = React.useState<PresetKey>("ig-square");
  const [format, setFormat] = React.useState<OutputFormat>("png");
  const [generating, setGenerating] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [resultUrl, setResultUrl] = React.useState<string | null>(null);
  const [chatInstructions, setChatInstructions] = React.useState<string>("");

  const handleGenerate = async () => {
    if (!designFile || !objectFile) {
      toast({
        title: "Arquivos necessários",
        description: "Selecione tanto o design quanto o objeto",
        variant: "destructive"
      });
      return;
    }

    try {
      setGenerating(true);
      setProgress(10);
      
      // Simulate progress
      const progressInterval = setInterval(() => {
        setProgress(prev => prev < 90 ? prev + 10 : prev);
      }, 500);
      
      const result = await editImageViaEdge({
        design: designFile,
        object: objectFile,
        mask: maskFile,
        preset,
        mode,
        context: chatInstructions,
        format
      }, session?.access_token);
      
      clearInterval(progressInterval);
      setProgress(100);
      
      setTimeout(() => {
        setResultUrl(result.image);
        setProgress(0);
        toast({
          title: "Imagem gerada!",
          description: "Seu envelopamento foi criado com sucesso"
        });
      }, 300);
    } catch (error: any) {
      setProgress(0);
      toast({
        title: "Erro na geração",
        description: error.message || "Falha ao gerar imagem",
        variant: "destructive"
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!resultUrl) return;
    const a = document.createElement("a");
    a.href = resultUrl;
    a.download = `envelopamento-${Date.now()}.${format}`;
    a.click();
  };

  const handleChatImageGenerated = (imageUrl: string) => {
    setResultUrl(imageUrl);
    toast({
      title: "Imagem gerada via chat!",
      description: "Seu envelopamento foi criado com instruções personalizadas"
    });
  };

  React.useEffect(() => {
    document.title = "Envelopamento de Objetos - SketchMaster AI";
  }, []);

  return (
    <main className="min-h-screen container py-6">
      <div className="mb-6 flex items-center gap-4">
        <Button 
          variant="outline" 
          size="sm" 
          onClick={() => navigate("/")}
          className="gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar
        </Button>
        <h1 className="text-2xl font-bold">Envelopamento de Objetos</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Painel de Upload e Configurações */}
        <section className="space-y-4">
          <UploadPanel
            designFile={designFile}
            onDesignChange={setDesignFile}
            objectFile={objectFile}
            onObjectChange={setObjectFile}
            maskFile={maskFile}
            onMaskChange={setMaskFile}
            mode={mode}
            onModeChange={setMode}
            preset={preset}
            onPresetChange={setPreset}
            format={format}
            onFormatChange={setFormat}
            onGenerate={handleGenerate}
            generating={generating}
          />

          {/* Barra de Progresso */}
          {generating && (
            <div className="bg-card rounded-lg p-4">
              <h3 className="font-semibold mb-2">Gerando imagem...</h3>
              <Progress value={progress} className="w-full" />
              <p className="text-sm text-muted-foreground mt-2">
                {progress}% concluído
              </p>
            </div>
          )}

          {/* Painel de Fontes */}
          <SourcesPanel
            designFile={designFile}
            objectFile={objectFile}
          />

          {/* Instruções de Chat */}
          <div className="bg-card rounded-lg p-4">
            <h3 className="font-semibold mb-2">Instruções Adicionais (Opcional)</h3>
            <textarea
              placeholder="Digite instruções específicas para personalizar o envelopamento..."
              value={chatInstructions}
              onChange={(e) => setChatInstructions(e.target.value)}
              className="w-full p-3 border rounded-md resize-none"
              rows={3}
            />
          </div>
        </section>

        {/* Painel de Preview */}
        <section>
          <PreviewPanel
            dataUrl={resultUrl}
            onDownload={handleDownload}
          />
        </section>
      </div>
    </main>
  );
};

export default Wrapping;