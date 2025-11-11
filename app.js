const REQUIRED_COLUMNS = ["Top queries", "Clicks", "Impressions", "CTR", "Position"];

const state = {
  rows: [],
  lastFileName: null,
  threshold: 10,
  showNeedsOnly: false,
};

document.addEventListener("DOMContentLoaded", () => {
  const fileInput = document.getElementById("csvFile");
  const domainInput = document.getElementById("domainInput");
  const locationInput = document.getElementById("locationInput");
  const processBtn = document.getElementById("processCsv");
  const summaryCard = document.getElementById("statusCard");
  const summaryText = document.getElementById("summaryText");
  const statusMessage = document.getElementById("statusMessage");
  const tableCard = document.getElementById("tableCard");
  const tableBody = document.querySelector("#resultsTable tbody");
  const downloadCsvBtn = document.getElementById("downloadCsv");
  const downloadJsonBtn = document.getElementById("downloadJson");
  const thresholdInput = document.getElementById("thresholdInput");
  const needsOnlyToggle = document.getElementById("needsOnlyToggle");

  processBtn.addEventListener("click", () => {
    const file = fileInput.files?.[0];
    if (!file) {
      alert("Please choose a Top queries CSV export first.");
      return;
    }
    parseCsvFile(file, locationInput.value.trim());
  });

  thresholdInput.addEventListener("input", () => {
    state.threshold = normalizeThreshold(thresholdInput.value);
    evaluateRows();
    renderTable(tableCard, tableBody);
    updateSummary(summaryCard, summaryText, domainInput.value.trim());
  });

  needsOnlyToggle.addEventListener("change", () => {
    state.showNeedsOnly = Boolean(needsOnlyToggle.checked);
    renderTable(tableCard, tableBody);
  });

  downloadCsvBtn.addEventListener("click", () => {
    if (state.rows.length) {
      const csvContent = buildReportCsv(state.rows);
      downloadBlob(csvContent, "serp_review_links.csv", "text/csv");
    }
  });

  downloadJsonBtn.addEventListener("click", () => {
    if (state.rows.length) {
      const jsonContent = JSON.stringify(state.rows, null, 2);
      downloadBlob(jsonContent, "serp_review_links.json", "application/json");
    }
  });

  domainInput.addEventListener("input", () => {
    updateSummary(summaryCard, summaryText, domainInput.value.trim());
  });

  locationInput.addEventListener("change", () => {
    const location = locationInput.value.trim();
    state.rows.forEach((row) => {
      row.googleSearchUrl = buildGoogleSearchLink(row.query, location);
    });
    renderTable(tableCard, tableBody);
  });

  function parseCsvFile(file, location) {
    setStatus(statusMessage, "Parsing CSV…");
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        try {
          validateHeaders(results.meta.fields || []);
          const rawRows = results.data.filter((row) => row && row["Top queries"]);
          state.rows = rawRows.map((row) => ({
            query: String(row["Top queries"]).trim(),
            clicks: String(row["Clicks"] || "").trim(),
            impressions: String(row["Impressions"] || "").trim(),
            ctr: String(row["CTR"] || "").trim(),
            avgPosition: String(row["Position"] || "").trim(),
            googleSearchUrl: buildGoogleSearchLink(String(row["Top queries"]).trim(), location),
          }));
          evaluateRows();
          state.lastFileName = file.name;
          renderTable(tableCard, tableBody);
          summaryCard.hidden = false;
          tableCard.hidden = !state.rows.length;
          downloadCsvBtn.disabled = !state.rows.length;
          downloadJsonBtn.disabled = !state.rows.length;
          updateSummary(summaryCard, summaryText, domainInput.value.trim());
          setStatus(statusMessage, state.rows.length
            ? `Loaded ${state.rows.length} queries from ${file.name}. Marking avg position ≤ ${state.threshold} as already ranking.`
            : "No rows found in the CSV.");
        } catch (error) {
          console.error(error);
          alert(error.message);
          clearState(summaryCard, summaryText, statusMessage, tableCard, tableBody);
        }
      },
      error: (error) => {
        console.error(error);
        alert("Failed to read CSV. Please ensure the file is a standard Search Console export.");
        clearState(summaryCard, summaryText, statusMessage, tableCard, tableBody);
      },
    });
  }
});

function renderTable(tableCard, tableBody) {
  if (!state.rows.length) {
    tableCard.hidden = true;
    tableBody.innerHTML = "";
    return;
  }
  tableCard.hidden = false;
  const visibleRows = state.rows.filter((row) =>
    state.showNeedsOnly ? row.status === "Needs review" : true
  );
  const rowsHtml = visibleRows
    .map((row, idx) => `
        <tr>
          <td>${idx + 1}</td>
          <td>${escapeHtml(row.query)}</td>
          <td>${escapeHtml(row.clicks)}</td>
          <td>${escapeHtml(row.impressions)}</td>
          <td>${escapeHtml(row.ctr)}</td>
          <td>${escapeHtml(row.avgPosition)}</td>
          <td>${buildStatusTag(row)}</td>
          <td><a href="${encodeURI(row.googleSearchUrl)}" target="_blank" rel="noopener">Google</a></td>
        </tr>`)
    .join("");
  tableBody.innerHTML = rowsHtml || `<tr><td colspan="8">No rows match this filter.</td></tr>`;
}

function updateSummary(summaryCard, summaryText, domain) {
  if (!state.rows.length) {
    summaryCard.hidden = true;
    summaryText.textContent = "Upload a CSV to begin.";
    return;
  }
  summaryCard.hidden = false;
  const total = state.rows.length;
  const fileNote = state.lastFileName ? `${state.lastFileName}: ` : "";
  const hits = state.rows.filter((row) => row.status === "Likely ranking").length;
  const misses = total - hits;
  const domainNote = domain ? `Confirm "${domain}" appears in the highlighted SERPs.` : "Confirm your client domain appears in the highlighted SERPs.";
  summaryText.textContent = `${fileNote}${total} queries loaded. ${hits} look already ranked (avg position ≤ ${state.threshold}). ${misses} still need a manual check. ${domainNote}`;
}

function validateHeaders(headers) {
  const missing = REQUIRED_COLUMNS.filter((column) => !headers.includes(column));
  if (missing.length) {
    throw new Error(`CSV is missing required columns: ${missing.join(", ")}`);
  }
}

function buildGoogleSearchLink(query, location) {
  const params = new URLSearchParams({ q: query, hl: "en" });
  if (location) {
    params.set("near", location);
  }
  return `https://www.google.com/search?${params.toString()}`;
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function clearState(summaryCard, summaryText, statusMessage, tableCard, tableBody) {
  state.rows = [];
  state.lastFileName = null;
  state.showNeedsOnly = false;
  summaryText.textContent = "Upload a CSV to begin.";
  summaryCard.hidden = true;
  setStatus(statusMessage, "");
  tableCard.hidden = true;
  tableBody.innerHTML = "";
  document.getElementById("downloadCsv").disabled = true;
  document.getElementById("downloadJson").disabled = true;
  const toggle = document.getElementById("needsOnlyToggle");
  if (toggle) toggle.checked = false;
}

function buildReportCsv(rows) {
  const headers = [
    "query",
    "clicks",
    "impressions",
    "ctr",
    "avg_position",
    "status",
    "google_search_url",
  ];
  const csvRows = rows.map((row) => [
    row.query,
    row.clicks,
    row.impressions,
    row.ctr,
    row.avgPosition,
    row.status,
    row.googleSearchUrl,
  ]);
  return [headers.join(","), ...csvRows.map((cells) => cells.map(csvEscape).join(","))].join("\n");
}

function csvEscape(value) {
  const text = String(value ?? "");
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function downloadBlob(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function setStatus(element, message) {
  if (!element) return;
  element.textContent = message;
}

function evaluateRows() {
  state.rows.forEach((row) => {
    const positionNumber = parseFloat(row.avgPosition);
    const hasPosition = Number.isFinite(positionNumber) && positionNumber > 0;
    const threshold = state.threshold || 10;
    if (hasPosition && positionNumber <= threshold) {
      row.status = "Likely ranking";
      row.statusTag = "success";
    } else if (hasPosition) {
      row.status = "Needs review";
      row.statusTag = "warning";
    } else {
      row.status = "No position";
      row.statusTag = "neutral";
    }
  });
}

function buildStatusTag(row) {
  const tagClass = row.statusTag || "neutral";
  const label = row.status || "Needs review";
  return `<span class="tag ${tagClass}">${label}</span>`;
}

function normalizeThreshold(value) {
  const num = parseInt(value, 10);
  if (!Number.isFinite(num) || num <= 0) {
    return 10;
  }
  return Math.min(Math.max(num, 1), 50);
}
