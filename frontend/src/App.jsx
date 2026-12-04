import { useState } from "react";
import "./App.css";

const SAMPLE_AGREEMENTS = {
  Rental: `RESIDENTIAL LEASE AGREEMENT
1. Monthly Rent: Rs. 14,000 payable on or before the 5th of every month. Late payment after the 10th incurs Rs. 500 per day.
2. Security Deposit: Two months' rent (Rs. 28,000), refundable within 30 days after vacating, subject to painting and repair deductions of Rs. 5,000.
3. Lock-in Period: Mandatory 6-month stay. Exiting earlier forfeits the security deposit.
4. Notice Period: 1 written month's notice required from either side after lock-in.`,
  NDA: `NON-DISCLOSURE AGREEMENT (NDA)
1. Confidential Information: All product roadmaps, source code, pricing, and client lists shared verbally or in writing.
2. Obligations: Receiving party must not disclose or use confidential information for personal or competing projects.
3. Duration: Confidentiality obligations remain active for 3 years from the date of disclosure.
4. Breach: Unauthorized disclosure may result in legal action and monetary damages.`,
  "Offer Letter": `INTERNSHIP & OFFER TERMS
1. Role: Junior Web Developer Intern (Remote / Hybrid).
2. Stipend: Rs. 10,000 per month, paid on the 7th working day of the following month.
3. Working Hours: 40 hours per week, Monday to Friday.
4. Termination: Either party may end the internship with 7 days' written notice. Company may terminate immediately for misconduct or data breach.`,
};

const TOPIC_RULES = [
  {
    id: "rent_pay",
    label: "Rent / Stipend / Pay",
    keywords: ["rent", "stipend", "salary", "pay", "payable", "paid", "payment", "compensation", "fee", "monthly", "amount"],
    type: "duty",
    easyRule: "Yeh batata hai ki kitna paisa dena ya milna hai aur kis date tak.",
  },
  {
    id: "deposit",
    label: "Security Deposit & Refund",
    keywords: ["deposit", "security", "refundable", "refund", "deduction", "painting", "repair", "30 days"],
    type: "duty",
    easyRule: "Yeh security deposit ki rakam, refund ka time, aur katauti (deduction) ke rules batata hai.",
  },
  {
    id: "lock_in",
    label: "Lock-in Period",
    keywords: ["lock-in", "lock in", "mandatory", "minimum stay", "forfeit", "early", "earlier"],
    type: "flag",
    easyRule: "Lock-in matlab itne time tak rukna zaroori hai; pehle chhodne par deposit ya nuksan ho sakta hai.",
  },
  {
    id: "notice",
    label: "Notice Period & Exit",
    keywords: ["notice", "terminate", "termination", "exit", "vacating", "resign", "leave", "end the internship"],
    type: "flag",
    easyRule: "Agreement khatam karne ya chhodne se pehle kitne din/mahine pehle likhit inform karna hoga.",
  },
  {
    id: "penalty",
    label: "Late Fee / Breach / Penalty",
    keywords: ["late", "incurs", "penalty", "fine", "damages", "breach", "misconduct", "violation", "legal"],
    type: "flag",
    easyRule: "Rule todne ya late hone par extra charge ya karwai ho sakti hai.",
  },
  {
    id: "confidentiality",
    label: "Confidentiality & Duration",
    keywords: ["confidential", "nda", "disclose", "secret", "source code", "roadmap", "duration", "years"],
    type: "duty",
    easyRule: "Company ya agreement ki secret baatein/data bahar share nahi karni hain, aur yeh rule kitne saal chalega.",
  },
  {
    id: "work_schedule",
    label: "Role & Working Hours",
    keywords: ["role", "position", "intern", "hours", "working", "remote", "hybrid", "monday", "friday", "schedule"],
    type: "duty",
    easyRule: "Isme aapka kaam/role, kaam karne ke din/ghante, aur work mode bataya gaya hai.",
  },
];

function splitClauses(text) {
  return text
    .split(/\r?\n+/)
    .flatMap((line) => line.split(/(?<=[.!?])\s+(?=\d+\.|[A-Z])/))
    .map((line) => line.trim())
    .filter((line) => line.length > 8);
}

function extractHighlights(line) {
  const matches = [];
  const moneyMatches = line.match(/(?:rs\.?|inr|₹|\$)\s*[\d,]+(?:\s*(?:per\s+day|per\s+month|\/month|\/day))?/gi);
  if (moneyMatches) matches.push(...moneyMatches.map((m) => m.trim()));

  const timeMatches = line.match(/\b\d+\s*(?:-\s*)?(?:day|days|week|weeks|month|months|year|years)\b/gi);
  if (timeMatches) matches.push(...timeMatches.map((t) => t.trim()));

  return [...new Set(matches)];
}

function analyzeAgreement(text, category) {
  const clauses = splitClauses(text);
  const summary = [];
  const duties = [];
  const redFlags = [];

  clauses.forEach((rawLine) => {
    const clean = rawLine.replace(/^\d+\.\s*/, "");
    if (clean.endsWith("AGREEMENT") || clean.endsWith("TERMS")) return;

    const lower = clean.toLowerCase();
    const rule = TOPIC_RULES.find((r) => r.keywords.some((kw) => lower.includes(kw)));
    const highlights = extractHighlights(clean);
    const keyTag = highlights.length > 0 ? ` [Main points: ${highlights.join(", ")}]` : "";

    if (rule) {
      if (summary.length < 4) {
        summary.push(`• ${rule.label}: ${clean}${keyTag}`);
      }
      if (rule.type === "flag") {
        redFlags.push(`• ${clean}${keyTag}\n  → Aasan matlab: ${rule.easyRule}`);
      } else {
        duties.push(`• ${clean}${keyTag}`);
      }
    } else if (summary.length < 3) {
      summary.push(`• ${clean}${keyTag}`);
    }
  });

  if (summary.length === 0) {
    summary.push(`• Is ${category} agreement mein ${clauses.length} line(s) di gayi hain.`);
  }

  return [
    `1. AASAAN SUMMARY (${category.toUpperCase()})`,
    summary.join("\n"),
    "",
    "2. ZIMMEDARIYAN & PAYMENT / RULES",
    duties.length > 0
      ? duties.join("\n")
      : "• Is text mein alag se payment ya duty keyword nahi mila; poore points upar dekhein.",
    "",
    "3. DHYAN DENE WALI BAATEIN / RED FLAGS",
    redFlags.length > 0
      ? redFlags.join("\n")
      : "• Koi strict lock-in ya heavy penalty keyword nahi mila, lekin sign karne se pehle notice aur exit rules zaroor check karein.",
  ].join("\n");
}

function getGroundedBotReply(text, question) {
  const clauses = splitClauses(text).filter(
    (line) => !line.trim().endsWith("AGREEMENT") && !line.trim().endsWith("TERMS")
  );

  if (clauses.length === 0) {
    return "Pehle agreement upload ya paste karein, tabhi main uske andar ki baaton ka accurate jawab de paunga.";
  }

  const qLower = question.toLowerCase();
  const matchedRule = TOPIC_RULES.find((rule) =>
    rule.keywords.some((kw) => qLower.includes(kw))
  );

  const stopWords = new Set([
    "what", "when", "where", "which", "who", "whom", "whose", "why", "how",
    "is", "are", "was", "were", "the", "this", "that", "for", "and", "with",
    "about", "can", "will", "there", "any", "does", "do", "in", "on", "of",
    "to", "a", "an", "my", "me", "i", "kya", "hai", "hain", "kitna", "kitni",
    "kab", "kaun", "batao", "bataiye", "ke", "ki", "ka", "se", "mein", "aur"
  ]);

  const tokens = qLower
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !stopWords.has(w));

  let bestClause = "";
  let bestScore = 0;

  clauses.forEach((rawLine) => {
    const clean = rawLine.replace(/^\d+\.\s*/, "");
    const cLower = clean.toLowerCase();
    let score = 0;

    if (matchedRule && matchedRule.keywords.some((kw) => cLower.includes(kw))) {
      score += 6;
    }

    tokens.forEach((tok) => {
      if (tok.length >= 2 && cLower.includes(tok)) {
        score += 3;
      }
    });

    if (score > bestScore) {
      bestScore = score;
      bestClause = clean;
    }
  });

  if (bestScore <= 0 || !bestClause) {
    return "Yeh detail is uploaded/pasted agreement mein mention nahi hai. Aap agreement mein di gayi baaton (jaise rent/stipend, deposit, lock-in, notice period, ya confidentiality) ke baare mein pooch sakte hain.";
  }

  const highlights = extractHighlights(bestClause);
  const quickFact =
    highlights.length > 0
      ? `Seedha Jawab (${highlights.join(", ")}): `
      : "Seedha Jawab: ";

  const plainNote = matchedRule ? `\nAasan Bhasha Mein: ${matchedRule.easyRule}` : "";

  return `${quickFact}${bestClause}${plainNote}`;
}

function App() {
  const [category, setCategory] = useState("Rental");
  const [agreementText, setAgreementText] = useState("");
  const [fileName, setFileName] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [explanation, setExplanation] = useState("");
  const [question, setQuestion] = useState("");
  const [chatMessages, setChatMessages] = useState([
    {
      sender: "bot",
      text: "Namaste! Agreement upload ya paste karne ke baad uske baare mein koi bhi sawal poochhein—main sirf agreement ke hisaab se aasaan bhasha mein jawab dunga.",
    },
  ]);
  const [copied, setCopied] = useState(false);

  const loadSample = (type) => {
    setCategory(type);
    setAgreementText(SAMPLE_AGREEMENTS[type]);
    setFileName(`Sample_${type.replace(/\s+/g, "_")}.txt`);
    setUploadError("");
    setExplanation("");
    setCopied(false);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError("");
    const allowedExtensions = [".txt", ".md", ".csv", ".json"];
    const lowerName = file.name.toLowerCase();
    const isSupported = allowedExtensions.some((ext) => lowerName.endsWith(ext)) || file.type.startsWith("text/");

    if (!isSupported) {
      setUploadError("Please upload a readable text file (.txt, .md, .csv, or .json) or paste agreement text directly.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = String(event.target?.result || "");
      if (!content.trim()) {
        setUploadError("Uploaded file is empty.");
        return;
      }
      setAgreementText(content);
      setFileName(file.name);
      setExplanation(analyzeAgreement(content, category));
      setCopied(false);
    };
    reader.onerror = () => {
      setUploadError("Could not read this file. Please try again or paste text.");
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleClear = () => {
    setAgreementText("");
    setFileName("");
    setUploadError("");
    setExplanation("");
    setQuestion("");
    setCopied(false);
    setChatMessages([
      {
        sender: "bot",
        text: "Cleared! Naya agreement upload ya paste karein aur uske baare mein sawal poochhein.",
      },
    ]);
  };

  const handleCopy = async () => {
    if (!explanation) return;
    try {
      await navigator.clipboard.writeText(explanation);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleExplain = () => {
    if (!agreementText.trim()) {
      setExplanation("Pehle agreement upload karein, paste karein, ya sample button dabayein.");
      return;
    }
    setExplanation(analyzeAgreement(agreementText, category));
    setCopied(false);
  };

  const sendChatQuestion = (qText) => {
    const trimmed = qText.trim();
    if (!trimmed) return;

    const reply = getGroundedBotReply(agreementText, trimmed);
    setChatMessages((prev) => [
      ...prev,
      { sender: "user", text: trimmed },
      { sender: "bot", text: reply },
    ]);
    setQuestion("");
  };

  const handleAsk = (e) => {
    e.preventDefault();
    sendChatQuestion(question);
  };

  const quickQuestions = ["Notice period kya hai?", "Deposit kitna aur kab milega?", "Lock-in ya penalty?", "Payment / stipend kitna hai?"];

  return (
    <div>
      <header className="navbar">
        <h1>ClauseClear</h1>
        <span>Agreement Upload, Simple Summary &amp; Grounded Chat Bot</span>
      </header>

      <main className="container">
        <section className="card">
          <div className="card-header-row">
            <h2>1. Upload or Paste Agreement</h2>
            <button type="button" className="ghost-btn" onClick={handleClear}>
              Clear All
            </button>
          </div>

          <div className="sample-buttons">
            {Object.keys(SAMPLE_AGREEMENTS).map((type) => (
              <button
                key={type}
                type="button"
                className="sample-btn"
                onClick={() => loadSample(type)}
              >
                Sample: {type}
              </button>
            ))}
          </div>

          <div className="upload-box">
            <div className="upload-top">
              <label htmlFor="agreement-file" className="upload-label-btn">
                Upload Agreement File (.txt, .md, .csv)
              </label>
              <span className="file-meta">
                {fileName ? `Loaded: ${fileName}` : "No file uploaded yet"}
              </span>
            </div>
            <input
              id="agreement-file"
              type="file"
              accept=".txt,.md,.csv,.json,text/*"
              onChange={handleFileUpload}
              style={{ display: "none" }}
            />
            {uploadError && <p className="status-error">{uploadError}</p>}
          </div>

          <label htmlFor="category-select">Agreement Category</label>
          <select
            id="category-select"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="Rental">Rental Agreement</option>
            <option value="NDA">Non-Disclosure Agreement (NDA)</option>
            <option value="Offer Letter">Job / Internship Offer Letter</option>
            <option value="Other">Other Agreement</option>
          </select>

          <label htmlFor="agreement-textarea">Agreement Text</label>
          <textarea
            id="agreement-textarea"
            placeholder="Upload a file above, choose a sample, or paste agreement text here..."
            value={agreementText}
            onChange={(e) => setAgreementText(e.target.value)}
          />

          <button type="button" className="primary-btn" onClick={handleExplain}>
            Explain in Simpler Language
          </button>
        </section>

        <section className="card">
          <div className="card-header-row">
            <h2>2. Simple Summary &amp; Agreement Chat Bot</h2>
            {explanation && (
              <button type="button" className="ghost-btn" onClick={handleCopy}>
                {copied ? "Copied!" : "Copy Summary"}
              </button>
            )}
          </div>

          <div className="result-box">
            {explanation || "Agreement upload ya explain karne par aasaan summary, duties, aur red flags yahan dikhenge."}
          </div>

          <div className="qa-section">
            <h2>Chat Bot (Agreement Ke Hisaab Se Jawab)</h2>

            <div className="quick-chips">
              {quickQuestions.map((qq) => (
                <button
                  key={qq}
                  type="button"
                  className="chip-btn"
                  onClick={() => sendChatQuestion(qq)}
                >
                  {qq}
                </button>
              ))}
            </div>

            <div className="chat-thread">
              {chatMessages.map((msg, idx) => (
                <div
                  key={idx}
                  className={msg.sender === "user" ? "msg-user" : "msg-bot"}
                >
                  {msg.text}
                </div>
              ))}
            </div>

            <form className="qa-row" onSubmit={handleAsk}>
              <input
                type="text"
                placeholder="Agreement se juda sawal poochhein..."
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
              />
              <button type="submit" className="ask-btn">
                Send
              </button>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
