import { useState } from "react";
import GiftFinder from "./components/GiftFinder";
import CommissionBreakdown from "./components/CommissionBreakdown";
import EmailAssistant from "./components/EmailAssistant";
import "./App.css";

export default function App() {
  const [activeTab, setActiveTab] = useState("finder");
  const [recommendedGifts, setRecommendedGifts] = useState([]);

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-inner">
          <div className="logo">
            <span className="logo-icon">🎁</span>
            <div>
              <h1>GiftGenius</h1>
              <p>AI-powered gift recommendations</p>
            </div>
          </div>
          <nav className="tabs">
            <button
              className={`tab ${activeTab === "finder" ? "active" : ""}`}
              onClick={() => setActiveTab("finder")}
            >
              🎁 Gift Finder
            </button>
            <button
              className={`tab ${activeTab === "commissions" ? "active" : ""}`}
              onClick={() => setActiveTab("commissions")}
            >
              💰 Commission Breakdown
              {recommendedGifts.length > 0 && (
                <span className="tab-badge">{recommendedGifts.length}</span>
              )}
            </button>
            <button
              className={`tab ${activeTab === "email" ? "active" : ""}`}
              onClick={() => setActiveTab("email")}
            >
              📧 Email Assistant
            </button>
          </nav>
        </div>
      </header>

      <main className="app-main">
        {activeTab === "finder" && (
          <GiftFinder onResultsChange={setRecommendedGifts} />
        )}
        {activeTab === "commissions" && (
          <CommissionBreakdown recommendedGifts={recommendedGifts} />
        )}
        {activeTab === "email" && <EmailAssistant />}
      </main>

      <footer className="app-footer">
        <p>
          GiftGenius earns affiliate commissions from partner programs including Amazon
          Associates, Target Affiliates, Best Buy, ShareASale, and Rakuten Advertising.
        </p>
      </footer>
    </div>
  );
}
