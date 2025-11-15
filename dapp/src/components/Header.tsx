import { ConnectButton } from '@rainbow-me/rainbowkit';
import { History, BookOpen } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const Header = () => {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md bg-card/50 border-b border-border/50">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
            <img src="/Logo.png" alt="Logo" className="h-10 w-10" />
            <div>
              <h1 className="text-xl font-bold text-foreground">HeliosParityPool</h1>
              <p className="text-xs text-muted-foreground">Privacy-Preserving Predictions</p>
            </div>
          </Link>

          <div className="flex items-center gap-4">
            <Link to="/documentation">
              <Button variant="ghost" size="sm">
                <BookOpen className="h-4 w-4 mr-2" />
                Docs
              </Button>
            </Link>
            <Link to="/my-bets">
              <Button variant="ghost" size="sm">
                <History className="h-4 w-4 mr-2" />
                My Bets
              </Button>
            </Link>
            <ConnectButton />
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
