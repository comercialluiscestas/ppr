import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { ThemeToggle } from "@/components/ThemeToggle";

const Index = () => {
  const { user, signOut } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-accent/20 to-background/95 text-foreground transition-colors duration-300">
      <nav className="container mx-auto px-4 py-4 flex justify-between items-center border-b border-border/50 bg-card/30 backdrop-blur-sm">
        <h2 className="text-xl font-bold text-primary">SketchMaster AI</h2>
        <div className="flex items-center gap-4">
          <ThemeToggle />
          <span className="text-sm text-muted-foreground">Olá, {user?.email}</span>
          <Button variant="outline" size="sm" onClick={signOut} className="border-border hover:bg-accent">
            Sair
          </Button>
        </div>
      </nav>
      
      <div className="container mx-auto px-4 py-16">
        <div className="text-center space-y-8">
          <h1 className="text-6xl font-bold bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
            SketchMaster AI
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Transforme seus esboços simples em objetos 3D fotorealistas usando inteligência artificial avançada
          </p>
          
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/creation">
                <Button size="lg" className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-primary-foreground px-8 py-4 text-lg shadow-elegant">
                  Desenhar e Criar
                </Button>
              </Link>
              <Link to="/wrapping">
                <Button size="lg" variant="outline" className="border-primary text-primary hover:bg-primary hover:text-primary-foreground px-8 py-4 text-lg shadow-soft">
                  Envelopamento
                </Button>
              </Link>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-16">
            <div className="bg-card/60 backdrop-blur-sm rounded-lg p-6 border border-border/50 shadow-soft">
              <h3 className="text-xl font-semibold mb-3 text-foreground">Desenhe Livremente</h3>
              <p className="text-muted-foreground">Use nosso canvas intuitivo para criar seus esboços e transformá-los em objetos 3D</p>
            </div>
            <div className="bg-card/60 backdrop-blur-sm rounded-lg p-6 border border-border/50 shadow-soft">
              <h3 className="text-xl font-semibold mb-3 text-foreground">Envelopamento Avançado</h3>
              <p className="text-muted-foreground">Faça upload de design + objeto para criar envelopamentos profissionais</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-6">
            <div className="bg-card/60 backdrop-blur-sm rounded-lg p-6 border border-border/50 shadow-soft">
              <h3 className="text-xl font-semibold mb-3 text-foreground">Escolha o Material</h3>
              <p className="text-muted-foreground">Madeira, aço inox, mármore ou ferro - você decide</p>
            </div>
            <div className="bg-card/60 backdrop-blur-sm rounded-lg p-6 border border-border/50 shadow-soft">
              <h3 className="text-xl font-semibold mb-3 text-foreground">IA Transforma</h3>
              <p className="text-muted-foreground">Nossa IA cria objetos 3D fotorealistas incríveis</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
