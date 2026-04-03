import { gifts, affiliatePrograms, getCommissionRate, getCommissionAmount } from "../data/giftData";

function programTotals() {
  const totals = {};
  gifts.forEach((gift) => {
    const prog = gift.affiliateProgram;
    if (!totals[prog]) {
      totals[prog] = { productCount: 0, totalPotentialCommission: 0 };
    }
    totals[prog].productCount += 1;
    totals[prog].totalPotentialCommission += getCommissionAmount(gift);
  });
  return totals;
}

export default function CommissionBreakdown({ recommendedGifts = [] }) {
  const totals = programTotals();
  const grandTotal = Object.values(totals).reduce(
    (sum, t) => sum + t.totalPotentialCommission,
    0
  );

  // Per-program commission sum for recommended gifts
  const recommendedByProgram = {};
  recommendedGifts.forEach((gift) => {
    const prog = gift.affiliateProgram;
    if (!recommendedByProgram[prog]) recommendedByProgram[prog] = [];
    recommendedByProgram[prog].push(gift);
  });
  const recommendedTotal = recommendedGifts.reduce(
    (sum, g) => sum + getCommissionAmount(g),
    0
  );

  return (
    <div className="commission-breakdown">
      <div className="breakdown-header">
        <h2>Commission Breakdown</h2>
        <p>Revenue model based on affiliate commissions per product recommendation.</p>
      </div>

      {/* ─── Recommended Gifts Section ─── */}
      {recommendedGifts.length > 0 && (
        <div className="breakdown-section">
          <h3 className="section-title recommended-title">
            Current Recommendations
            <span className="total-badge">${recommendedTotal.toFixed(2)} est. commission</span>
          </h3>
          <div className="table-wrapper">
            <table className="commission-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Affiliate Program</th>
                  <th>Sale Price</th>
                  <th>Rate</th>
                  <th>Est. Commission</th>
                </tr>
              </thead>
              <tbody>
                {recommendedGifts.map((gift) => {
                  const rate = getCommissionRate(gift);
                  const commission = getCommissionAmount(gift);
                  const program = affiliatePrograms[gift.affiliateProgram];
                  return (
                    <tr key={gift.id} className="recommended-row">
                      <td>
                        <span className="product-emoji">{gift.image}</span>
                        {gift.name}
                      </td>
                      <td><span className="category-pill">{gift.category}</span></td>
                      <td>
                        <span className="program-name">{program?.name}</span>
                      </td>
                      <td className="num">${gift.price.toFixed(2)}</td>
                      <td className="num rate">{(rate * 100).toFixed(1)}%</td>
                      <td className="num commission">${commission.toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="totals-row">
                  <td colSpan={3}><strong>Subtotal — Current Recommendations</strong></td>
                  <td className="num">
                    ${recommendedGifts.reduce((s, g) => s + g.price, 0).toFixed(2)}
                  </td>
                  <td></td>
                  <td className="num commission total">
                    <strong>${recommendedTotal.toFixed(2)}</strong>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* ─── Full Catalog Section ─── */}
      <div className="breakdown-section">
        <h3 className="section-title">
          Full Product Catalog
          <span className="total-badge">${grandTotal.toFixed(2)} total potential commission</span>
        </h3>
        <div className="table-wrapper">
          <table className="commission-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Affiliate Program</th>
                <th>Sale Price</th>
                <th>Rate</th>
                <th>Est. Commission</th>
              </tr>
            </thead>
            <tbody>
              {gifts.map((gift) => {
                const rate = getCommissionRate(gift);
                const commission = getCommissionAmount(gift);
                const program = affiliatePrograms[gift.affiliateProgram];
                const isRecommended = recommendedGifts.some((r) => r.id === gift.id);
                return (
                  <tr key={gift.id} className={isRecommended ? "highlighted-row" : ""}>
                    <td>
                      <span className="product-emoji">{gift.image}</span>
                      {gift.name}
                      {isRecommended && <span className="rec-badge">Recommended</span>}
                    </td>
                    <td><span className="category-pill">{gift.category}</span></td>
                    <td>
                      <span className="program-name">{program?.name}</span>
                    </td>
                    <td className="num">${gift.price.toFixed(2)}</td>
                    <td className="num rate">{(rate * 100).toFixed(1)}%</td>
                    <td className="num commission">${commission.toFixed(2)}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="totals-row">
                <td colSpan={3}><strong>Grand Total — Full Catalog</strong></td>
                <td className="num">
                  ${gifts.reduce((s, g) => s + g.price, 0).toFixed(2)}
                </td>
                <td></td>
                <td className="num commission total">
                  <strong>${grandTotal.toFixed(2)}</strong>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* ─── By Program Summary ─── */}
      <div className="breakdown-section">
        <h3 className="section-title">Commission by Affiliate Program</h3>
        <div className="program-cards">
          {Object.entries(affiliatePrograms).map(([key, prog]) => {
            const t = totals[key] || { productCount: 0, totalPotentialCommission: 0 };
            const recommendedCount = recommendedByProgram[key]?.length || 0;
            const recommendedComm = (recommendedByProgram[key] || []).reduce(
              (s, g) => s + getCommissionAmount(g),
              0
            );
            return (
              <div className="program-card" key={key}>
                <div className="program-card-header">
                  <span className="program-card-name">{prog.name}</span>
                </div>
                <div className="program-card-stats">
                  <div className="stat">
                    <span className="stat-label">Products in Catalog</span>
                    <span className="stat-value">{t.productCount}</span>
                  </div>
                  <div className="stat">
                    <span className="stat-label">Catalog Commission</span>
                    <span className="stat-value">${t.totalPotentialCommission.toFixed(2)}</span>
                  </div>
                  {recommendedCount > 0 && (
                    <>
                      <div className="stat highlight">
                        <span className="stat-label">Recommended Items</span>
                        <span className="stat-value">{recommendedCount}</span>
                      </div>
                      <div className="stat highlight">
                        <span className="stat-label">Recommended Commission</span>
                        <span className="stat-value green">${recommendedComm.toFixed(2)}</span>
                      </div>
                    </>
                  )}
                  <div className="stat small">
                    <span className="stat-label">Commission Rates</span>
                    <span className="stat-value rates">
                      {Object.entries(prog.commissionRates)
                        .map(([cat, rate]) => `${cat}: ${(rate * 100).toFixed(0)}%`)
                        .join(" · ")}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Grand total summary bar */}
        <div className="grand-total-bar">
          <div className="grand-total-item">
            <span>Total Products</span>
            <strong>{gifts.length}</strong>
          </div>
          <div className="grand-total-item">
            <span>Total Catalog Commission Potential</span>
            <strong>${grandTotal.toFixed(2)}</strong>
          </div>
          {recommendedGifts.length > 0 && (
            <div className="grand-total-item highlight">
              <span>Current Recommendation Commission</span>
              <strong className="green">${recommendedTotal.toFixed(2)}</strong>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
