import Header from "@/components/Header";
import Hero from "@/components/Hero";
import PredictionCard from "@/components/PredictionCard";
import { SUPPORTED_ASSETS } from "@/config/assets";
import { BetHistorySection } from "@/components/BetHistory";

const Index = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gradient-from via-gradient-via to-gradient-to relative">
      {/* Animated background blobs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-gradient-to/5 rounded-full blur-3xl animate-pulse delay-1000" />
      </div>

      <Header />
      
      <main className="relative">
        <Hero />
        
        {/* Prediction Cards Section */}
        <section className="pb-20 px-4">
          <div className="container mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
                Active Predictions
              </h2>
              <p className="text-muted-foreground text-lg">
                Choose your asset and make your prediction for the next hour
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
              {SUPPORTED_ASSETS.map((asset) => (
                <PredictionCard key={asset.assetId} asset={asset} />
              ))}
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="py-20 px-4">
          <div className="container mx-auto">
            <div className="backdrop-blur-sm bg-card/60 rounded-2xl border border-border/50 p-8 md:p-12">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
                <div>
                  <div className="text-4xl md:text-5xl font-bold text-foreground mb-2">
                    $2.4M
                  </div>
                  <p className="text-muted-foreground">Total Volume</p>
                </div>
                <div>
                  <div className="text-4xl md:text-5xl font-bold text-foreground mb-2">
                    12.5K
                  </div>
                  <p className="text-muted-foreground">Active Predictions</p>
                </div>
                <div>
                  <div className="text-4xl md:text-5xl font-bold text-foreground mb-2">
                    89%
                  </div>
                  <p className="text-muted-foreground">Avg. Accuracy</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <BetHistorySection />
      </main>

      {/* Footer */}
      <footer className="py-8 px-4 border-t border-border/50 backdrop-blur-sm bg-card/30">
        <div className="container mx-auto text-center text-muted-foreground">
          <p className="text-sm">
            © 2024 CryptoPredict. All rights reserved. Predict responsibly.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
