import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export interface SourcesPanelProps {
  designFile: File | null;
  objectFile: File | null;
}

export const SourcesPanel: React.FC<SourcesPanelProps> = ({ designFile, objectFile }) => {
  const [designUrl, setDesignUrl] = React.useState<string | null>(null);
  const [objectUrl, setObjectUrl] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (designFile) {
      const u = URL.createObjectURL(designFile);
      setDesignUrl(u);
      return () => URL.revokeObjectURL(u);
    } else {
      setDesignUrl(null);
    }
  }, [designFile]);

  React.useEffect(() => {
    if (objectFile) {
      const u = URL.createObjectURL(objectFile);
      setObjectUrl(u);
      return () => URL.revokeObjectURL(u);
    } else {
      setObjectUrl(null);
    }
  }, [objectFile]);

  return (
    <Card className="mb-4">
      <CardHeader>
        <CardTitle className="text-base">Fontes: Design e Objeto</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3">
          <div className="aspect-square rounded-md overflow-hidden bg-muted flex items-center justify-center">
            {designUrl ? (
              <img src={designUrl} alt="Design (estampa) selecionado" className="max-w-full max-h-full" />
            ) : (
              <p className="text-sm text-muted-foreground p-4 text-center">Envie o Design (estampa)</p>
            )}
          </div>
          <div className="aspect-square rounded-md overflow-hidden bg-muted flex items-center justify-center">
            {objectUrl ? (
              <img src={objectUrl} alt="Objeto selecionado" className="max-w-full max-h-full" />
            ) : (
              <p className="text-sm text-muted-foreground p-4 text-center">Envie o Objeto</p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
