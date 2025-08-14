import React, { useRef, useEffect, forwardRef, useImperativeHandle } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { Eraser, RotateCcw, Square, Circle, Minus as LineIcon, Paintbrush2, PaintBucket } from "lucide-react";

type DrawTool = "draw" | "line" | "rectangle" | "circle" | "fill" | "eraser";

interface SketchCanvasProps {
  onSketchChange?: (dataUrl: string | null) => void;
}

export interface SketchCanvasRef {
  downloadSketch: () => void;
  uploadSketch: (file: File) => void;
}

export const SketchCanvas = forwardRef<SketchCanvasRef, SketchCanvasProps>(
  ({ onSketchChange }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const contextRef = useRef<CanvasRenderingContext2D | null>(null);
    const [isDrawing, setIsDrawing] = React.useState(false);
    const [currentTool, setCurrentTool] = React.useState<DrawTool>("draw");
    const [brushSize, setBrushSize] = React.useState(3);
    const [strokeColor, setStrokeColor] = React.useState("#000000");
    const [fillColor, setFillColor] = React.useState("#ff0000");
    const [startPos, setStartPos] = React.useState({ x: 0, y: 0 });

    useImperativeHandle(ref, () => ({
      downloadSketch: () => {
        if (!canvasRef.current) return;
        const dataUrl = canvasRef.current.toDataURL();
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = `esboço-${Date.now()}.png`;
        a.click();
      },
      uploadSketch: (file: File) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const img = new Image();
          img.onload = () => {
            if (!canvasRef.current || !contextRef.current) return;
            const ctx = contextRef.current;
            ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
            
            const scale = Math.min(
              canvasRef.current.width / img.width,
              canvasRef.current.height / img.height
            );
            const x = (canvasRef.current.width - img.width * scale) / 2;
            const y = (canvasRef.current.height - img.height * scale) / 2;
            
            ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
            notifySketchChange();
          };
          img.src = e.target?.result as string;
        };
        reader.readAsDataURL(file);
      }
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      canvas.width = 600;
      canvas.height = 600;
      
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = brushSize;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      contextRef.current = ctx;
    }, []);

    useEffect(() => {
      if (contextRef.current) {
        contextRef.current.lineWidth = brushSize;
        contextRef.current.strokeStyle = currentTool === "eraser" ? "#fff" : strokeColor;
        contextRef.current.globalCompositeOperation = currentTool === "eraser" ? "destination-out" : "source-over";
      }
    }, [brushSize, strokeColor, currentTool]);

    const notifySketchChange = () => {
      if (canvasRef.current && onSketchChange) {
        const dataUrl = canvasRef.current.toDataURL();
        onSketchChange(dataUrl);
      }
    };

    const getMousePos = (e: React.MouseEvent<HTMLCanvasElement>) => {
      const rect = canvasRef.current!.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    };

    const floodFill = (x: number, y: number, newColor: string) => {
      if (!canvasRef.current || !contextRef.current) return;
      
      const canvas = canvasRef.current;
      const ctx = contextRef.current;
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      
      const targetColor = getPixelColor(data, x, y, canvas.width);
      const fillColorRgb = hexToRgb(newColor);
      
      if (colorsMatch(targetColor, fillColorRgb)) return;
      
      const stack = [{x, y}];
      
      while (stack.length > 0) {
        const {x: currentX, y: currentY} = stack.pop()!;
        
        if (currentX < 0 || currentX >= canvas.width || currentY < 0 || currentY >= canvas.height) continue;
        
        const currentColor = getPixelColor(data, currentX, currentY, canvas.width);
        
        if (!colorsMatch(currentColor, targetColor)) continue;
        
        setPixelColor(data, currentX, currentY, canvas.width, fillColorRgb);
        
        stack.push({x: currentX + 1, y: currentY});
        stack.push({x: currentX - 1, y: currentY});
        stack.push({x: currentX, y: currentY + 1});
        stack.push({x: currentX, y: currentY - 1});
      }
      
      ctx.putImageData(imageData, 0, 0);
    };

    const getPixelColor = (data: Uint8ClampedArray, x: number, y: number, width: number) => {
      const index = (y * width + x) * 4;
      return {
        r: data[index],
        g: data[index + 1],
        b: data[index + 2],
        a: data[index + 3]
      };
    };

    const setPixelColor = (data: Uint8ClampedArray, x: number, y: number, width: number, color: {r: number, g: number, b: number}) => {
      const index = (y * width + x) * 4;
      data[index] = color.r;
      data[index + 1] = color.g;
      data[index + 2] = color.b;
      data[index + 3] = 255;
    };

    const hexToRgb = (hex: string) => {
      const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
      } : {r: 0, g: 0, b: 0};
    };

    const colorsMatch = (a: any, b: any) => {
      return a.r === b.r && a.g === b.g && a.b === b.b;
    };

    const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!contextRef.current) return;
      
      const pos = getMousePos(e);
      setStartPos(pos);
      setIsDrawing(true);

      if (currentTool === "fill") {
        floodFill(Math.floor(pos.x), Math.floor(pos.y), fillColor);
        notifySketchChange();
        return;
      }

      if (currentTool === "draw" || currentTool === "eraser") {
        contextRef.current.beginPath();
        contextRef.current.moveTo(pos.x, pos.y);
      }
    };

    const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!isDrawing || !contextRef.current) return;
      
      const pos = getMousePos(e);

      if (currentTool === "draw" || currentTool === "eraser") {
        contextRef.current.lineTo(pos.x, pos.y);
        contextRef.current.stroke();
      }
    };

    const stopDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!isDrawing || !contextRef.current) return;
      
      const pos = getMousePos(e);

      if (currentTool === "line") {
        contextRef.current.beginPath();
        contextRef.current.moveTo(startPos.x, startPos.y);
        contextRef.current.lineTo(pos.x, pos.y);
        contextRef.current.stroke();
      } else if (currentTool === "rectangle") {
        const width = pos.x - startPos.x;
        const height = pos.y - startPos.y;
        contextRef.current.beginPath();
        contextRef.current.rect(startPos.x, startPos.y, width, height);
        contextRef.current.stroke();
      } else if (currentTool === "circle") {
        const radius = Math.sqrt(Math.pow(pos.x - startPos.x, 2) + Math.pow(pos.y - startPos.y, 2));
        contextRef.current.beginPath();
        contextRef.current.arc(startPos.x, startPos.y, radius, 0, 2 * Math.PI);
        contextRef.current.stroke();
      }

      setIsDrawing(false);
      notifySketchChange();
    };

    const clearCanvas = () => {
      if (!canvasRef.current || !contextRef.current) return;
      contextRef.current.fillStyle = "#fff";
      contextRef.current.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      notifySketchChange();
    };

    const toolButtons = [
      { tool: "draw" as DrawTool, icon: Paintbrush2, label: "Desenho Livre" },
      { tool: "line" as DrawTool, icon: LineIcon, label: "Linha Reta" },
      { tool: "rectangle" as DrawTool, icon: Square, label: "Retângulo" },
      { tool: "circle" as DrawTool, icon: Circle, label: "Círculo" },
      { tool: "fill" as DrawTool, icon: PaintBucket, label: "Preenchimento" },
      { tool: "eraser" as DrawTool, icon: Eraser, label: "Borracha" }
    ];

    return (
      <div className="space-y-4">
        {/* Ferramentas */}
        <div className="flex items-center gap-2 flex-wrap">
          {toolButtons.map(({ tool, icon: Icon, label }) => (
            <Button
              key={tool}
              variant={currentTool === tool ? "default" : "outline"}
              size="sm"
              onClick={() => setCurrentTool(tool)}
              className="gap-2"
            >
              <Icon className="w-4 h-4" />
              {label}
            </Button>
          ))}
        </div>

        <Separator />

        {/* Controles de Espessura */}
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium">Espessura:</span>
          <div className="flex items-center gap-2 flex-1 max-w-[200px]">
            <span className="text-xs">{brushSize}px</span>
            <Slider
              value={[brushSize]}
              onValueChange={(value) => setBrushSize(value[0])}
              max={20}
              min={1}
              step={1}
              className="flex-1"
            />
          </div>
        </div>

        {/* Seletores de Cor */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Cor da Linha:</span>
            <input
              type="color"
              value={strokeColor}
              onChange={(e) => setStrokeColor(e.target.value)}
              className="w-8 h-8 rounded border border-border cursor-pointer"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Cor de Preenchimento:</span>
            <input
              type="color"
              value={fillColor}
              onChange={(e) => setFillColor(e.target.value)}
              className="w-8 h-8 rounded border border-border cursor-pointer"
            />
          </div>
        </div>

        <Separator />

        {/* Botão Limpar */}
        <div className="flex justify-center">
          <Button
            variant="outline"
            size="sm"
            onClick={clearCanvas}
            className="gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Limpar Canvas
          </Button>
        </div>

        {/* Canvas */}
        <Card className="p-4 bg-muted/30">
          <canvas
            ref={canvasRef}
            className="border-2 border-border rounded-lg bg-white cursor-crosshair w-full max-w-[600px] mx-auto block"
            style={{ aspectRatio: '1/1', maxHeight: '600px' }}
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={() => setIsDrawing(false)}
          />
        </Card>
        
        <p className="text-sm text-muted-foreground text-center">
          Selecione uma ferramenta acima e desenhe no canvas. Use o preenchimento para colorir áreas fechadas.
        </p>
      </div>
    );
  }
);

SketchCanvas.displayName = "SketchCanvas";