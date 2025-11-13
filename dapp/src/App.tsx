import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { RainbowProvider } from "@/providers/RainbowProvider";
import Index from "./pages/Index";
import Bet from "./pages/Bet";
import MyBets from "./pages/MyBets";
import Documentation from "./pages/Documentation";
import NotFound from "./pages/NotFound";

const App = () => (
  <RainbowProvider>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/bet/:symbol" element={<Bet />} />
          <Route path="/my-bets" element={<MyBets />} />
          <Route path="/documentation" element={<Documentation />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </RainbowProvider>
);

export default App;
