import { useState } from "react";
import { gifts, interestOptions, getCommissionRate, getCommissionAmount, affiliatePrograms } from "../data/giftData";

function scoreGift(gift, criteria) {
  let score = 0;

  // Age fit
  if (criteria.age >= gift.ageRange.min && criteria.age <= gift.ageRange.max) {
    score += 30;
  } else {
    const ageGap = Math.min(
      Math.abs(criteria.age - gift.ageRange.min),
      Math.abs(criteria.age - gift.ageRange.max)
    );
    if (ageGap <= 5) score += 10;
  }

  // Gender fit
  if (gift.genders.includes("any") || gift.genders.includes(criteria.gender)) {
    score += 20;
  }

  // Budget fit (within budget)
  if (gift.price <= criteria.budget) {
    // closer to budget ceiling = better value signal
    const ratio = gift.price / criteria.budget;
    score += Math.round(ratio * 30);
  } else {
    return -1; // over budget — exclude
  }

  // Interest match
  const matchedInterests = criteria.interests.filter((i) =>
    gift.interests.includes(i)
  );
  score += matchedInterests.length * 15;

  return score;
}

function StarRating({ score, max = 100 }) {
  const stars = Math.round((score / max) * 5);
  return (
    <span className="star-rating" title={`Match score: ${score}`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <span key={i} className={i < stars ? "star filled" : "star"}>★</span>
      ))}
    </span>
  );
}

export default function GiftFinder({ onResultsChange }) {
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [budget, setBudget] = useState("");
  const [selectedInterests, setSelectedInterests] = useState([]);
  const [results, setResults] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  function toggleInterest(interest) {
    setSelectedInterests((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest]
    );
  }

  function handleFind() {
    if (!age || !gender || !budget) return;
    const criteria = {
      age: parseInt(age),
      gender,
      budget: parseFloat(budget),
      interests: selectedInterests,
    };

    const scored = gifts
      .map((g) => ({ gift: g, score: scoreGift(g, criteria) }))
      .filter((r) => r.score >= 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);

    setResults(scored);
    setSubmitted(true);
    if (onResultsChange) onResultsChange(scored.map((r) => r.gift));
  }

  function handleReset() {
    setAge("");
    setGender("");
    setBudget("");
    setSelectedInterests([]);
    setResults(null);
    setSubmitted(false);
    if (onResultsChange) onResultsChange([]);
  }

  const canSubmit = age && gender && budget;

  return (
    <div className="gift-finder">
      <div className="finder-header">
        <h2>Find the Perfect Gift</h2>
        <p>Tell us about the recipient and we'll find the best options.</p>
      </div>

      <div className="criteria-grid">
        <div className="field">
          <label>Age</label>
          <input
            type="number"
            placeholder="e.g. 28"
            min="1"
            max="100"
            value={age}
            onChange={(e) => setAge(e.target.value)}
          />
        </div>

        <div className="field">
          <label>Gender</label>
          <select value={gender} onChange={(e) => setGender(e.target.value)}>
            <option value="">Select gender</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="any">Prefer not to say / Any</option>
          </select>
        </div>

        <div className="field">
          <label>Budget ($)</label>
          <input
            type="number"
            placeholder="e.g. 100"
            min="1"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
          />
        </div>
      </div>

      <div className="interests-section">
        <label>Interests <span className="optional">(select all that apply)</span></label>
        <div className="interests-grid">
          {interestOptions.map((interest) => (
            <button
              key={interest}
              className={`interest-tag ${selectedInterests.includes(interest) ? "selected" : ""}`}
              onClick={() => toggleInterest(interest)}
              type="button"
            >
              {interest}
            </button>
          ))}
        </div>
      </div>

      <div className="actions">
        <button
          className="btn-primary"
          onClick={handleFind}
          disabled={!canSubmit}
        >
          Find Gifts
        </button>
        {submitted && (
          <button className="btn-secondary" onClick={handleReset}>
            Start Over
          </button>
        )}
      </div>

      {submitted && results !== null && (
        <div className="results-section">
          <h3>
            {results.length > 0
              ? `${results.length} Gift Recommendations`
              : "No gifts found — try a higher budget or fewer interest filters."}
          </h3>
          <div className="gifts-grid">
            {results.map(({ gift, score }) => {
              const rate = getCommissionRate(gift);
              const commission = getCommissionAmount(gift);
              const program = affiliatePrograms[gift.affiliateProgram];
              return (
                <div className="gift-card" key={gift.id}>
                  <div className="gift-emoji">{gift.image}</div>
                  <div className="gift-info">
                    <h4>{gift.name}</h4>
                    <p className="gift-desc">{gift.description}</p>
                    <div className="gift-tags">
                      {gift.tags.slice(0, 3).map((t) => (
                        <span key={t} className="tag">{t}</span>
                      ))}
                    </div>
                  </div>
                  <div className="gift-meta">
                    <div className="gift-price">${gift.price.toFixed(2)}</div>
                    <StarRating score={score} />
                    <div className="gift-commission">
                      <span className="commission-label">Est. Commission</span>
                      <span className="commission-value">${commission.toFixed(2)}</span>
                      <span className="commission-rate">({(rate * 100).toFixed(0)}%)</span>
                    </div>
                    <div className="affiliate-badge">{program?.name}</div>
                    <a
                      href={gift.affiliateLink}
                      className="btn-buy"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Shop Now →
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
