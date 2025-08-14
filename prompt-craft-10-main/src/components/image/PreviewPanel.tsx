import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";

export interface PreviewPanelProps {
  dataUrl: string | null;
  onDownload: () => void;
}

export const PreviewPanel: React.FC<PreviewPanelProps> = ({ dataUrl, onDownload }) => {
  const [zoom, setZoom] = React.useState(100);

  return (
    <Card className="h-full">
      <CardHeader className="flex items-center justify-between space-y-0">
        <CardTitle className="text-base">Preview</CardTitle>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground w-16 text-right">{zoom}%</span>
          <Slider
            value={[zoom]}
            min={25}
            max={200}
            step={5}
            onValueChange={(v) => setZoom(v[0])}
            className="w-40"
            aria-label="Zoom"
          />
          <Button variant="secondary" onClick={onDownload} disabled={!dataUrl} aria-keyshortcuts="d">Baixar</Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="aspect-[1/1] w-full max-h-[70vh] overflow-auto rounded-md bg-muted flex items-center justify-center">
          {dataUrl ? (
            <img
              src={dataUrl}
              alt="Imagem gerada em alta qualidade"
              className="max-w-full max-h-full"
              style={{ transform: `scale(${zoom / 100})`, transformOrigin: "center" }}
              loading="eager"
            />
          ) : (
            <p className="text-sm text-muted-foreground p-6 text-center">
              Faça upload de uma imagem e clique em Gerar para visualizar aqui.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
