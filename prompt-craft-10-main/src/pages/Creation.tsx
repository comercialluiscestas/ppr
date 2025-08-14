import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { SketchCanvas } from "@/components/creation/SketchCanvas";
import { ChatPanel } from "@/components/image/ChatPanel"; 
import { useToast } from "@/hooks/use-toast";
import { generateRealisticObject } from "@/services/sketchToObject";
import type { MaterialType, ViewType } from "@/services/sketchToObject";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/contexts/AuthContext";
import { ArrowLeft, Download, Upload, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Creation = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { session } = useAuth();
  
  const [sketchDataUrl, setSketchDataUrl] = React.useState<string | null>(null);
  const [material, setMaterial] = React.useState<MaterialType>("madeira");
  const [viewType, setViewType] = React.useState<ViewType>("normal");
  const [generating, setGenerating] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [resultUrl, setResultUrl] = React.useState<string | null>(null);
  const canvasRef = React.useRef<{ downloadSketch: () => void; uploadSketch: (file: File) => void }>(null);

  const handleChatImageGenerated = (imageUrl: string) => {
    setResultUrl(imageUrl);
    toast({ 
      title: "Objeto criado!", 
      description: "Seu esboço foi transformado em um objeto realista" 
    });
  };

  const handleDownloadSketch = () => {
    canvasRef.current?.downloadSketch();
  };

  const handleUploadSketch = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        canvasRef.current?.uploadSketch(file);
      }
    };
    input.click();
  };

  const handleGenerate = async () => {
    if (!sketchDataUrl) {
      toast({ 
        title: "Esboço necessário", 
        description: "Desenhe um esboço antes de gerar o objeto", 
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
      
      const result = await generateRealisticObject(
        sketchDataUrl,
        material,
        viewType,
        undefined,
        session?.access_token
      );
      
      clearInterval(progressInterval);
      setProgress(100);
      
      setTimeout(() => {
        setResultUrl(result.image);
        setProgress(0);
        toast({ 
          title: "Objeto criado!", 
          description: "Seu esboço foi transformado em um objeto realista" 
        });
      }, 300);
    } catch (error: any) {
      setProgress(0);
      toast({ 
        title: "Erro na geração", 
        description: error.message || "Falha ao gerar objeto", 
        variant: "destructive" 
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadResult = () => {
    if (!resultUrl) return;
    const a = document.createElement("a");
    a.href = resultUrl;
    a.download = `objeto-criado-${Date.now()}.png`;
    a.click();
  };

  React.useEffect(() => {
    document.title = "Criação de Objetos IA";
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
        <h1 className="text-2xl font-bold">Criação de Objetos IA</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Canvas e Controles */}
        <section className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5" />
                Canvas de Desenho
              </CardTitle>
            </CardHeader>
            <CardContent>
              <SketchCanvas 
                ref={canvasRef}
                onSketchChange={setSketchDataUrl}
              />
              <div className="flex gap-2 mt-4">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleDownloadSketch}
                  className="gap-2"
                >
                  <Download className="w-4 h-4" />
                  Baixar Esboço
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleUploadSketch}
                  className="gap-2"
                >
                  <Upload className="w-4 h-4" />
                  Carregar Imagem
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Chat Panel */}
          {sketchDataUrl && (
            <ChatPanel
              sketch={sketchDataUrl}
              material={material}
              viewType={viewType}
              onImageGenerated={handleChatImageGenerated}
            />
          )}
        </section>

        {/* Opções e Preview */}
        <section className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configurações</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Material */}
              <div className="space-y-2">
                <Label htmlFor="material">Material do Objeto</Label>
                <Select value={material} onValueChange={(value) => setMaterial(value as MaterialType)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o material" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="madeira">Madeira</SelectItem>
                    <SelectItem value="aco-inox">Aço Inox</SelectItem>
                    <SelectItem value="marmore">Pedra de Mármore</SelectItem>
                    <SelectItem value="ferro">Ferro</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Tipo de Visão */}
              <div className="space-y-3">
                <Label>Tipo de Visão</Label>
                <RadioGroup value={viewType} onValueChange={(value) => setViewType(value as ViewType)}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="normal" id="normal" />
                    <Label htmlFor="normal">Normal</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="3d" id="3d" />
                    <Label htmlFor="3d">Visão 3D</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="top-view" id="top-view" />
                    <Label htmlFor="top-view">Vista Superior</Label>
                  </div>
                </RadioGroup>
              </div>

              <Button 
                onClick={handleGenerate} 
                disabled={generating || !sketchDataUrl}
                className="w-full gap-2"
              >
                <Sparkles className="w-4 h-4" />
                {generating ? "Gerando..." : "Criar Objeto"}
              </Button>

              {/* Barra de Progresso */}
              {generating && (
                <div className="mt-4">
                  <h4 className="font-medium mb-2">Gerando objeto...</h4>
                  <Progress value={progress} className="w-full" />
                  <p className="text-sm text-muted-foreground mt-2">
                    {progress}% concluído
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Preview do Resultado */}
          {resultUrl && (
            <Card>
              <CardHeader>
                <CardTitle>Objeto Criado</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="aspect-square bg-muted rounded-lg overflow-hidden mb-4">
                  <img 
                    src={resultUrl} 
                    alt="Objeto criado" 
                    className="w-full h-full object-contain"
                  />
                </div>
                <Button 
                  onClick={handleDownloadResult}
                  className="w-full gap-2"
                >
                  <Download className="w-4 h-4" />
                  Baixar Resultado
                </Button>
              </CardContent>
            </Card>
          )}
        </section>
      </div>
    </main>
  );
};

export default Creation;