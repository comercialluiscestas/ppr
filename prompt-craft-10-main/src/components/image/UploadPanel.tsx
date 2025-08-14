import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { Mode, OutputFormat, PresetKey } from "@/services/imageEditor";

export interface UploadPanelProps {
  designFile: File | null;
  onDesignChange: (file: File | null) => void;
  objectFile: File | null;
  onObjectChange: (file: File | null) => void;
  maskFile: File | null;
  onMaskChange: (file: File | null) => void;
  mode: Mode;
  onModeChange: (m: Mode) => void;
  preset: PresetKey;
  onPresetChange: (p: PresetKey) => void;
  format: OutputFormat;
  onFormatChange: (f: OutputFormat) => void;
  onGenerate: () => void;
  generating: boolean;
}

export const UploadPanel: React.FC<UploadPanelProps> = ({
  designFile,
  onDesignChange,
  objectFile,
  onObjectChange,
  maskFile,
  onMaskChange,
  mode,
  onModeChange,
  preset,
  onPresetChange,
  format,
  onFormatChange,
  onGenerate,
  generating,
}) => {
  const designInputRef = React.useRef<HTMLInputElement | null>(null);
  const objectInputRef = React.useRef<HTMLInputElement | null>(null);
  const maskInputRef = React.useRef<HTMLInputElement | null>(null);
  const [isDragOverDesign, setDragOverDesign] = React.useState(false);
  const [isDragOverObject, setDragOverObject] = React.useState(false);

  const onDropDesign: React.DragEventHandler<HTMLDivElement> = (e) => {
    e.preventDefault();
    setDragOverDesign(false);
    const file = e.dataTransfer.files?.[0];
    if (file && /image\/(png|jpeg)/.test(file.type)) {
      onDesignChange(file);
    }
  };
  const onDropObject: React.DragEventHandler<HTMLDivElement> = (e) => {
    e.preventDefault();
    setDragOverObject(false);
    const file = e.dataTransfer.files?.[0];
    if (file && /image\/(png|jpeg)/.test(file.type)) {
      onObjectChange(file);
    }
  };
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base">Upload e Configurações</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOverDesign(true); }}
          onDragLeave={() => setDragOverDesign(false)}
          onDrop={onDropDesign}
          className={`border-2 border-dashed rounded-md p-4 text-sm cursor-pointer transition-colors ${isDragOverDesign ? "bg-accent" : "bg-background"}`}
          onClick={() => designInputRef.current?.click()}
          aria-label="Área para soltar ou selecionar Design (estampa)"
        >
          <p className="mb-2 font-medium">Design (estampa)</p>
          {designFile ? (
            <p className="text-muted-foreground">Selecionado: {designFile.name}</p>
          ) : (
            <p className="text-muted-foreground">PNG/JPG • Tamanho máx. ~25MB</p>
          )}
          <Input
            ref={designInputRef}
            type="file"
            accept="image/png,image/jpeg"
            className="hidden"
            onChange={(e) => onDesignChange(e.target.files?.[0] || null)}
          />
        </div>

        <div
          onDragOver={(e) => { e.preventDefault(); setDragOverObject(true); }}
          onDragLeave={() => setDragOverObject(false)}
          onDrop={onDropObject}
          className={`border-2 border-dashed rounded-md p-4 text-sm cursor-pointer transition-colors ${isDragOverObject ? "bg-accent" : "bg-background"}`}
          onClick={() => objectInputRef.current?.click()}
          aria-label="Área para soltar ou selecionar Objeto"
        >
          <p className="mb-2 font-medium">Objeto (alvo a ser envelopado)</p>
          {objectFile ? (
            <p className="text-muted-foreground">Selecionado: {objectFile.name}</p>
          ) : (
            <p className="text-muted-foreground">PNG/JPG • Tamanho máx. ~25MB</p>
          )}
          <Input
            ref={objectInputRef}
            type="file"
            accept="image/png,image/jpeg"
            className="hidden"
            onChange={(e) => onObjectChange(e.target.files?.[0] || null)}
          />
        </div>

        <div>
          <Label htmlFor="mask">Máscara (opcional)</Label>
          <div className="mt-1 flex items-center gap-3">
            <Input
              ref={maskInputRef}
              id="mask"
              type="file"
              accept="image/png,image/jpeg"
              onChange={(e) => onMaskChange(e.target.files?.[0] || null)}
            />
            {maskFile && (
              <Button variant="secondary" onClick={() => onMaskChange(null)}>Remover</Button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <Label htmlFor="mode">Modo 3D</Label>
          <Switch id="mode" checked={mode === "3d"} onCheckedChange={(v) => onModeChange(v ? "3d" : "normal")} />
        </div>

        <div>
          <Label>Formato de Saída</Label>
          <Select value={preset} onValueChange={(v) => onPresetChange(v as PresetKey)}>
            <SelectTrigger className="mt-1"><SelectValue placeholder="Selecione um preset" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ig-square">Instagram Quadrado (1080×1080)</SelectItem>
              <SelectItem value="ig-portrait">Instagram Retrato (1080×1350)</SelectItem>
              <SelectItem value="story">Stories/Reels (1080×1920)</SelectItem>
              <SelectItem value="fb-horizontal">Facebook Horizontal (1200×630)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label>Formato do Arquivo</Label>
          <Select value={format} onValueChange={(v) => onFormatChange(v as OutputFormat)}>
            <SelectTrigger className="mt-1"><SelectValue placeholder="PNG" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="png">PNG (padrão)</SelectItem>
              <SelectItem value="jpeg">JPEG</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button className="w-full" onClick={onGenerate} disabled={!designFile || !objectFile || generating} aria-keyshortcuts="g">
          {generating ? "Gerando imagem…" : "Gerar"}
        </Button>
      </CardContent>
    </Card>
  );
};
