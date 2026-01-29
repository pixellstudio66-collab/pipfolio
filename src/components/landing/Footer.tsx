import { Link } from "react-router-dom";
import lucerraLogo from "@/assets/lucerra-logo.png";

export const Footer = () => {
  return (
    <footer className="border-t border-border/50 bg-card/30 backdrop-blur-sm">
      <div className="container mx-auto px-4 lg:pl-20 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img src={lucerraLogo} alt="Lucerra Lab" className="w-10 h-10 rounded-lg" />
              <span className="text-xl font-bold">Lucerra Lab</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Trade Like a System. Think Like a Pro.
            </p>
          </div>

          {/* Product */}
          <div>
            <h4 className="font-semibold mb-4">Product</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link to="/dashboard" className="hover:text-foreground transition-colors">Dashboard</Link></li>
              <li><Link to="/journal" className="hover:text-foreground transition-colors">Journal</Link></li>
              <li><Link to="/backtesting" className="hover:text-foreground transition-colors">Backtesting</Link></li>
              <li><Link to="/ai-insights" className="hover:text-foreground transition-colors">AI Insights</Link></li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h4 className="font-semibold mb-4">Resources</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link to="/strategy-vault" className="hover:text-foreground transition-colors">Strategy Vault</Link></li>
              <li><Link to="/gallery" className="hover:text-foreground transition-colors">Screenshot Library</Link></li>
              <li><Link to="/themes" className="hover:text-foreground transition-colors">Themes</Link></li>
              <li><Link to="/cars" className="hover:text-foreground transition-colors">Motivation</Link></li>
            </ul>
          </div>

          {/* Account */}
          <div>
            <h4 className="font-semibold mb-4">Account</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link to="/auth" className="hover:text-foreground transition-colors">Sign In</Link></li>
              <li><Link to="/auth" className="hover:text-foreground transition-colors">Get Started</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-border/30 flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-muted-foreground">
          <p>© 2024 Lucerra Lab. All rights reserved.</p>
          <p>Built for serious traders.</p>
        </div>
      </div>
    </footer>
  );
};
