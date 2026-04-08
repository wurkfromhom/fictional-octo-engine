import { useState, useEffect, useCallback } from "react";

const API = "http://localhost:3001";

function formatDate(isoString) {
  if (!isoString) return "";
  return new Date(isoString).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatEmailDate(rawDate) {
  if (!rawDate) return "";
  const d = new Date(rawDate);
  return isNaN(d.getTime()) ? rawDate : d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function EmailCard({ email, accent }) {
  const [expanded, setExpanded] = useState(false);
  const senderName = email.from.replace(/<.*>/, "").trim() || email.from;
  const senderEmail = (email.from.match(/<(.+)>/) || [])[1] || email.from;

  return (
    <div className={`ea-card ea-card--${accent}`} onClick={() => setExpanded((v) => !v)}>
      <div className="ea-card-main">
        <div className="ea-card-sender">
          <span className="ea-avatar">{(senderName[0] || "?").toUpperCase()}</span>
          <div className="ea-card-meta">
            <span className="ea-sender-name">{senderName}</span>
            <span className="ea-sender-email">{senderEmail}</span>
          </div>
        </div>
        <div className="ea-card-content">
          <span className="ea-subject">{email.subject}</span>
          {!expanded && <span className="ea-snippet">{email.snippet}</span>}
        </div>
        <span className="ea-date">{formatEmailDate(email.date)}</span>
      </div>
      {expanded && (
        <div className="ea-card-expanded">
          <p className="ea-snippet-full">{email.snippet}</p>
          <p className="ea-reason">
            <strong>Why:</strong> {email.reason}
          </p>
        </div>
      )}
    </div>
  );
}

function CategorySection({ title, icon, accent, emails, emptyText }) {
  return (
    <div className={`ea-category ea-category--${accent}`}>
      <div className="ea-category-header">
        <span className="ea-category-icon">{icon}</span>
        <h3 className="ea-category-title">{title}</h3>
        <span className="ea-category-count">{emails.length}</span>
      </div>
      {emails.length === 0 ? (
        <p className="ea-empty">{emptyText}</p>
      ) : (
        <div className="ea-card-list">
          {emails.map((email) => (
            <EmailCard key={email.id} email={email} accent={accent} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function EmailAssistant() {
  const [authenticated, setAuthenticated] = useState(false);
  const [results, setResults] = useState({ important: [], notImportant: [], trash: [] });
  const [lastRun, setLastRun] = useState(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStatus = useCallback(async () => {
    try {
      const [statusRes, resultsRes] = await Promise.all([
        fetch(`${API}/api/auth/status`),
        fetch(`${API}/api/emails/results`),
      ]);
      const { authenticated: auth } = await statusRes.json();
      const data = await resultsRes.json();
      setAuthenticated(auth);
      setResults(data.results || { important: [], notImportant: [], trash: [] });
      setLastRun(data.lastRun);
      setRunning(data.running || false);
    } catch {
      setError("Cannot reach server. Make sure it is running on port 3001.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Check for OAuth redirect result
    const params = new URLSearchParams(window.location.search);
    if (params.get("auth") === "success") {
      window.history.replaceState({}, "", window.location.pathname);
    }
    fetchStatus();
  }, [fetchStatus]);

  const handleConnect = async () => {
    try {
      const res = await fetch(`${API}/api/auth/url`);
      const { url } = await res.json();
      window.location.href = url;
    } catch {
      setError("Failed to get Gmail authorization URL.");
    }
  };

  const handleDisconnect = async () => {
    await fetch(`${API}/api/auth/disconnect`, { method: "POST" });
    setAuthenticated(false);
    setResults({ important: [], notImportant: [], trash: [] });
    setLastRun(null);
  };

  const handleRun = async () => {
    setRunning(true);
    setError(null);
    try {
      const res = await fetch(`${API}/api/emails/run`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unknown error");
      setResults(data.results);
      setLastRun(new Date().toISOString());
    } catch (err) {
      setError(err.message);
    } finally {
      setRunning(false);
    }
  };

  const totalEmails = results.important.length + results.notImportant.length + results.trash.length;

  if (loading) {
    return (
      <div className="ea-shell">
        <div className="ea-loading">Connecting to server...</div>
      </div>
    );
  }

  return (
    <div className="ea-shell">
      {/* Header */}
      <div className="ea-header">
        <div className="ea-header-left">
          <h2 className="ea-title">Email Assistant</h2>
          <p className="ea-subtitle">
            {authenticated
              ? "Claude reads your inbox every morning and sorts it for you."
              : "Connect Gmail to get started. Runs automatically at 8:00 AM daily."}
          </p>
        </div>
        <div className="ea-header-actions">
          {authenticated ? (
            <>
              <button className="btn-secondary" onClick={handleDisconnect}>
                Disconnect Gmail
              </button>
              <button className="btn-primary" onClick={handleRun} disabled={running}>
                {running ? "Sorting..." : "Run Now"}
              </button>
            </>
          ) : (
            <button className="btn-primary" onClick={handleConnect}>
              Connect Gmail
            </button>
          )}
        </div>
      </div>

      {/* Error */}
      {error && <div className="ea-error">{error}</div>}

      {/* Status bar */}
      {authenticated && (
        <div className="ea-status-bar">
          <div className="ea-status-item">
            <span className="ea-status-dot ea-status-dot--green" />
            Gmail connected
          </div>
          <div className="ea-status-item">
            Scheduled daily at <strong>8:00 AM</strong>
          </div>
          {lastRun && (
            <div className="ea-status-item">
              Last run: <strong>{formatDate(lastRun)}</strong>
            </div>
          )}
          {totalEmails > 0 && (
            <div className="ea-status-item">
              <strong>{totalEmails}</strong> emails processed
            </div>
          )}
        </div>
      )}

      {/* Empty state when not yet run */}
      {authenticated && !lastRun && !running && (
        <div className="ea-empty-state">
          <div className="ea-empty-icon">📬</div>
          <h3>Ready to sort your inbox</h3>
          <p>
            Click <strong>Run Now</strong> to categorize today&apos;s unread emails, or wait for the
            automatic 8:00 AM run.
          </p>
        </div>
      )}

      {/* Running spinner */}
      {running && (
        <div className="ea-empty-state">
          <div className="ea-spinner" />
          <h3>Sorting your inbox...</h3>
          <p>Claude is reading and categorizing your unread emails. This may take a moment.</p>
        </div>
      )}

      {/* Results */}
      {!running && lastRun && (
        <div className="ea-results">
          <CategorySection
            title="Important"
            icon="⭐"
            accent="important"
            emails={results.important}
            emptyText="No important emails found."
          />
          <CategorySection
            title="Not Important"
            icon="📄"
            accent="neutral"
            emails={results.notImportant}
            emptyText="No emails in this category."
          />
          <CategorySection
            title="Moved to Trash"
            icon="🗑️"
            accent="trash"
            emails={results.trash}
            emptyText="Nothing was trashed."
          />
        </div>
      )}

      {/* Not connected */}
      {!authenticated && (
        <div className="ea-empty-state">
          <div className="ea-empty-icon">📧</div>
          <h3>Connect your Gmail account</h3>
          <p>
            Claude will check your inbox every morning at <strong>8:00 AM</strong>, sort emails into
            categories, star the important ones, and delete the junk.
          </p>
          <button className="btn-primary" onClick={handleConnect} style={{ marginTop: 16 }}>
            Connect Gmail
          </button>
        </div>
      )}
    </div>
  );
}
