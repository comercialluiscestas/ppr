import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { generateRealisticObject } from '@/services/sketchToObject';
import type { MaterialType, ViewType } from '@/services/sketchToObject';
import { useAuth } from '@/contexts/AuthContext';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

interface ChatPanelProps {
  sketch: string;
  material: MaterialType;
  viewType: ViewType;
  onImageGenerated: (imageUrl: string) => void;
}

const ChatPanel = ({ sketch, material, viewType, onImageGenerated }: ChatPanelProps) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const { session } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !sketch || isGenerating) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsGenerating(true);

    try {
      // Concatenate all user messages for context
      const allMessages = [...messages, userMessage];
      const chatInstructions = allMessages
        .filter(msg => msg.role === 'user')
        .map(msg => msg.content)
        .join(' ');

      try {
        const result = await generateRealisticObject(
          sketch,
          material,
          viewType,
          chatInstructions,
          session?.access_token
        );
        
        onImageGenerated(result.image);
        
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: 'Objeto gerado com sucesso! Confira o resultado ao lado.'
        };
        
        setMessages(prev => [...prev, assistantMessage]);
      } catch (error: any) {
        const errorMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: `Erro ao gerar objeto: ${error.message}`
        };
        
        setMessages(prev => [...prev, errorMessage]);
      }
    } finally {
      setIsGenerating(false);
      setInput('');
    }
  };

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-lg">Chat com IA</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col h-[70vh] gap-4">
        <ScrollArea className="flex-1 pr-4">
          <div className="space-y-4">
            {messages.length === 0 ? (
              <div className="text-center text-muted-foreground">
                <p>Descreva como você quer que o objeto seja criado!</p>
                <p className="text-sm mt-2">
                  Exemplo: "Fazer uma mesa de escritório com acabamento brilhante"
                </p>
              </div>
            ) : (
              messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg px-4 py-2 ${
                      message.role === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted'
                    }`}
                  >
                    <p className="text-sm">{message.content}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
        
        <form onSubmit={handleSubmit} className="space-y-2">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Descreva como quer que o objeto seja criado..."
            className="min-h-[80px]"
            disabled={isGenerating}
          />
          <Button 
            type="submit" 
            className="w-full"
            disabled={isGenerating || !input.trim() || !sketch}
          >
            {isGenerating ? 'Gerando...' : 'Gerar Objeto'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export { ChatPanel };