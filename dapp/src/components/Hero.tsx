import { ArrowUpRight, ArrowDownRight, TrendingUp } from 'lucide-react';

const Hero = () => {
  return (
    <section className="pt-32 pb-20 px-4">
      <div className="container mx-auto text-center max-w-4xl">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
          <TrendingUp className="h-4 w-4 text-primary" />
          <span className="text-sm font-medium text-primary">Predict Hourly Crypto Movements</span>
        </div>
        
        <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-foreground mb-6 leading-tight">
          Predict. Win.
          <br />
          <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Earn Rewards.
          </span>
        </h1>
        
        <p className="text-xl text-muted-foreground mb-12 max-w-2xl mx-auto leading-relaxed">
          Join the next generation prediction market. Forecast hourly price movements for BTC, ETH, BNB, and SOL. 
          Make informed predictions and earn from your insights.
        </p>
        
        <div className="flex flex-wrap gap-6 justify-center items-center">
          <div className="flex items-center gap-3 px-6 py-3 rounded-xl bg-card/60 backdrop-blur-sm border border-border/50">
            <ArrowUpRight className="h-5 w-5 text-success" />
            <div className="text-left">
              <p className="text-sm text-muted-foreground">Predict UP</p>
              <p className="text-lg font-bold text-foreground">Bull Market</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3 px-6 py-3 rounded-xl bg-card/60 backdrop-blur-sm border border-border/50">
            <ArrowDownRight className="h-5 w-5 text-destructive" />
            <div className="text-left">
              <p className="text-sm text-muted-foreground">Predict DOWN</p>
              <p className="text-lg font-bold text-foreground">Bear Market</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
