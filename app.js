let expenses = JSON.parse(localStorage.getItem("recordSpendingExpenses")) || [];

const typeOptions = {
  "Food": ["Breakfast", "Lunch", "Dinner", "Drinks", "Snacks"],
  "Transport": ["Train", "Bus", "Car"],
  "Shopping": [
    "Groceries", "Baby Items", "Household", "Personal Care",
    "Taobao", "Ping Duo Duo", "Amazon", "Shopee", "Lazada", "Klook",
    "Aliexpress", "Ezbuy", "Carousell", "Zalora", "Temu", "Shein",
    "Others"
  ],
  "Child Expenses": ["Medical", "Items"],
  "Medical": ["GP (General Practitioner)", "Specialist", "Chinese Physician"],
  "Grab Pay Topup": ["Wallet Top Up", "Others"],
  "Bills": ["SP Bills", "Telco", "Others"],
  "Subscriptions": ["iCloud", "Netflix", "Spotify", "ChatGPT", "Others"],
  "Fun": ["Movie", "Games", "Activities", "Others"],
  "Other": ["Others"]
};

let editingId = null;

function showPage(page) {
  if (page !== "add" && editingId !== null) {
    cancelEdit();
  }

  const pages = ["overview", "add", "activity", "settings"];

  pages.forEach((item) => {
    document.getElementById(item + "Page").classList.remove("active-page");
    document.getElementById(item + "Tab").classList.remove("active");
  });

  document.getElementById(page + "Page").classList.add("active-page");
  document.getElementById(page + "Tab").classList.add("active");

  const titleMap = {
    overview: "Overview",
    add: "Add Spending",
    activity: "Activity",
    settings: "Settings"
  };

  document.getElementById("pageTitle").textContent =
    page === "add" && editingId !== null ? "Edit Spending" : titleMap[page];

  renderAll();
}

function formatMoney(amount) {
  return "SGD " + Number(amount).toFixed(2);
}

function saveToStorage() {
  localStorage.setItem("recordSpendingExpenses", JSON.stringify(expenses));
}

function updateTypeOptions() {
  const category = document.getElementById("categoryInput").value;
  const typeInput = document.getElementById("typeInput");

  typeInput.innerHTML = "";

  const options = typeOptions[category] || ["Others"];

  options.forEach((type) => {
    const option = document.createElement("option");
    option.value = type;
    option.textContent = type;
    typeInput.appendChild(option);
  });
}

function setDefaultDateTime() {
  const dateInput = document.getElementById("dateInput");
  const now = new Date();

  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);

  dateInput.value = local;
}

function previewSelectedPhoto() {
  const file = document.getElementById("photoInput").files[0];
  const preview = document.getElementById("photoPreview");

  if (!file) {
    preview.style.display = "none";
    preview.src = "";
    return;
  }

  const reader = new FileReader();

  reader.onload = function (event) {
    preview.src = event.target.result;
    preview.style.display = "block";
  };

  reader.readAsDataURL(file);
}

function setSelect(id, value) {
  const select = document.getElementById(id);

  if (![...select.options].some((option) => option.value === value)) {
    select.add(new Option(value, value));
  }

  select.value = value;
}

function editExpense(id) {
  const expense = expenses.find((item) => item.id === id);
  if (!expense) return;

  editingId = id;

  document.getElementById("amountInput").value = expense.amount;
  document.getElementById("merchantInput").value =
    expense.merchant === expense.category ? "" : expense.merchant;
  setSelect("categoryInput", expense.category);
  updateTypeOptions();
  setSelect("typeInput", expense.type);
  setSelect("paymentInput", expense.payment);

  const saved = new Date(expense.date);
  document.getElementById("dateInput").value = new Date(
    saved.getTime() - saved.getTimezoneOffset() * 60000
  ).toISOString().slice(0, 16);

  document.getElementById("remarksInput").value = expense.remarks || "";

  const preview = document.getElementById("photoPreview");
  document.getElementById("photoInput").value = "";
  preview.src = expense.photo || "";
  preview.style.display = expense.photo ? "block" : "none";

  document.querySelector("#addPage .primary-button").textContent = "Update Spending";
  showPage("add");
}

function clearForm() {
  document.getElementById("amountInput").value = "";
  document.getElementById("merchantInput").value = "";
  document.getElementById("remarksInput").value = "";
  document.getElementById("photoInput").value = "";
  document.getElementById("photoPreview").style.display = "none";
  document.getElementById("photoPreview").src = "";
  setDefaultDateTime();
}

function cancelEdit() {
  editingId = null;
  document.querySelector("#addPage .primary-button").textContent = "Save Spending";
  clearForm();
}

async function saveSpending() {
  const amount = Number(document.getElementById("amountInput").value);
  const merchant = document.getElementById("merchantInput").value.trim();
  const category = document.getElementById("categoryInput").value;
  const type = document.getElementById("typeInput").value;
  const payment = document.getElementById("paymentInput").value;
  const date = document.getElementById("dateInput").value;
  const remarks = document.getElementById("remarksInput").value.trim();
  const photoFile = document.getElementById("photoInput").files[0];

  if (!amount || amount <= 0) {
    alert("Please enter amount.");
    return;
  }

  let photo = "";

  if (photoFile) {
    photo = await resizePhoto(photoFile);
  }

  const old = expenses.find((item) => item.id === editingId);

  const expense = {
    id: old ? old.id : Date.now(),
    amount,
    merchant: merchant || category,
    category,
    type,
    payment,
    date: date || new Date().toISOString(),
    remarks,
    photo: photo || (old ? old.photo : "")
  };

  const before = expenses;

  expenses = old
    ? expenses.map((item) => (item.id === old.id ? expense : item))
    : [expense, ...expenses];

  try {
    saveToStorage();
  } catch (error) {
    expenses = before;
    alert("Not saved. Storage is full. Try without a photo.");
    return;
  }

  const message = old ? "Spending updated." : "Spending saved.";

  cancelEdit();
  alert(message);
  showPage("activity");
}

function resizePhoto(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();

    reader.onload = function (event) {
      const img = new Image();

      img.onload = function () {
        const maxWidth = 1200;
        const scale = Math.min(1, maxWidth / img.width);

        const canvas = document.createElement("canvas");
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;

        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const compressedPhoto = canvas.toDataURL("image/jpeg", 0.75);
        resolve(compressedPhoto);
      };

      img.src = event.target.result;
    };

    reader.readAsDataURL(file);
  });
}

function deleteExpense(id) {
  const confirmDelete = confirm("Delete this spending record?");

  if (!confirmDelete) return;

  expenses = expenses.filter((expense) => expense.id !== id);
  saveToStorage();
  renderAll();
}

function renderOverview() {
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const thisMonth = expenses.filter((expense) => {
    const date = new Date(expense.date);
    return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
  });

  // GrabPay payments are left out: that money was counted at top-up.
  const total = thisMonth
    .filter((expense) => !String(expense.payment).toLowerCase().includes("grab"))
    .reduce((sum, expense) => sum + Number(expense.amount), 0);
  const count = thisMonth.length;
  const day = now.getDate();
  const average = day > 0 ? total / day : 0;

  document.getElementById("monthTotal").textContent = formatMoney(total);
  document.getElementById("transactionCount").textContent =
    count + (count === 1 ? " transaction" : " transactions") + " · v11";
  document.getElementById("miniTransactionCount").textContent = count;
  document.getElementById("dailyAverage").textContent = formatMoney(average);
  document.getElementById("totalRecords").textContent = expenses.length;

  renderGrabWallet();
  renderCharts(thisMonth);
  renderDaily();
  renderCardSpending(thisMonth);
  renderCategorySpending(thisMonth);
}

// The starting money is kept as a correction, so it never counts as spending.
function getGrabFix() {
  return JSON.parse(localStorage.getItem("recordSpendingGrabFix")) || { cents: 0, date: "" };
}

function setGrabBalance(recordedCents) {
  const answer = prompt("What balance does the Grab app show now? (SGD)");
  if (answer === null) return;

  const text = answer.trim();
  const value = Number(text);

  if (text === "" || !Number.isFinite(value) || value < 0) {
    alert("Enter a number, like 25.50.");
    return;
  }

  localStorage.setItem("recordSpendingGrabFix", JSON.stringify({
    cents: Math.round(value * 100) - recordedCents,
    date: new Date().toISOString()
  }));

  renderAll();
}

function renderGrabWallet() {
  let box = document.getElementById("grabWalletCard");

  if (!box) {
    box = document.createElement("div");
    box.id = "grabWalletCard";
    box.className = "card";
    document.getElementById("cardSpendingList").closest(".card").before(box);
  }

  const isUse = (e) => String(e.payment).toLowerCase().includes("grab");
  const topUps = expenses
    .filter((e) => e.category === "Grab Pay Topup" && !isUse(e))
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  const uses = expenses.filter(isUse);

  // Add in cents so the balance doesn't pick up rounding errors.
  const cents = (list) =>
    list.reduce((sum, e) => sum + Math.round(Number(e.amount) * 100), 0);

  const latest = topUps[0];
  const usedSince = latest
    ? uses.filter((e) => new Date(e.date) >= new Date(latest.date))
    : uses;

  const latestText = latest
    ? formatMoney(latest.amount) + " (" +
      new Date(latest.date).toLocaleDateString("en-SG", { day: "numeric", month: "short" }) + ")"
    : "None yet";

  const row = (label, value) =>
    `<div class="summary-row"><span>${label}</span><strong>${value}</strong></div>`;

  const fix = getGrabFix();

  box.innerHTML =
    "<h2>Grab Wallet</h2>" +
    row("Latest top-up", latestText) +
    row("Used since top-up", formatMoney(cents(usedSince) / 100)) +
    row("Estimated balance", formatMoney((cents(topUps) - cents(uses) + fix.cents) / 100)) +
    (fix.date
      ? `<p class="help-text">Balance last set on ${new Date(fix.date).toLocaleDateString("en-SG", { day: "numeric", month: "short", year: "numeric" })}.</p>`
      : "") +
    `<button class="settings-button" style="text-align: center;" onclick="setGrabBalance(${cents(topUps) - cents(uses)})">Set balance</button>`;
}

function getCard(id) {
  let box = document.getElementById(id);

  if (!box) {
    box = document.createElement("div");
    box.id = id;
    box.className = "card";
    document.getElementById("cardSpendingList").closest(".card").before(box);
  }

  return box;
}

// One chart row: a label, an amount and a bar sized against the biggest value.
function barRow(label, value, biggest, note) {
  const width = biggest > 0 ? (value / biggest) * 100 : 0;

  return `
    <div style="margin-bottom: 14px;">
      <div style="display: flex; justify-content: space-between; gap: 12px;">
        <span>${label}</span><strong>${formatMoney(value)}</strong>
      </div>
      <div style="background: #eee9ff; border-radius: 8px; height: 10px; margin-top: 6px;">
        <div style="background: #5146e8; border-radius: 8px; height: 10px; width: ${width}%;"></div>
      </div>
      ${note ? `<p class="help-text" style="margin: 4px 0 0;">${note}</p>` : ""}
    </div>
  `;
}

// Adds up what was bought per category. Top-ups only move money, so skip them.
function byCategory(list) {
  const totals = {};

  list
    .filter((e) => e.category !== "Grab Pay Topup")
    .forEach((e) => {
      totals[e.category] = (totals[e.category] || 0) + Number(e.amount);
    });

  return Object.entries(totals).sort((a, b) => b[1] - a[1]);
}

function renderCharts(thisMonth) {
  const top = byCategory(thisMonth);

  getCard("topSpendingCard").innerHTML =
    "<h2>What You Buy Most</h2>" +
    (top.length
      ? top.map(([name, value]) => barRow(name, value, top[0][1])).join("")
      : `<p class="help-text">No purchases this month yet.</p>`) +
    `<p class="help-text">This month. Includes Grab purchases, not top-ups.</p>`;

  const now = new Date();
  const months = [];

  for (let back = 0; back < 12; back++) {
    const start = new Date(now.getFullYear(), now.getMonth() - back, 1);
    const list = expenses.filter((e) => {
      const date = new Date(e.date);
      return date.getMonth() === start.getMonth() &&
        date.getFullYear() === start.getFullYear();
    });
    const total = list
      .filter((e) => !String(e.payment).toLowerCase().includes("grab"))
      .reduce((sum, e) => sum + Number(e.amount), 0);

    months.push({
      name: start.toLocaleDateString("en-SG", { month: "short", year: "numeric" }),
      total,
      count: list.length,
      top: byCategory(list)[0]
    });
  }

  // Drop the empty months from before the first record.
  while (months.length > 1 && months[months.length - 1].count === 0) {
    months.pop();
  }

  const biggest = Math.max(...months.map((m) => m.total));
  const average = months.reduce((sum, m) => sum + m.total, 0) / months.length;

  getCard("monthlyCard").innerHTML =
    "<h2>Monthly Spending</h2>" +
    months
      .map((m) =>
        barRow(m.name, m.total, biggest,
          m.count + (m.count === 1 ? " record" : " records") +
          (m.top ? " · most bought: " + m.top[0] : ""))
      )
      .join("") +
    `<div class="summary-row"><span>Monthly average</span><strong>${formatMoney(average)}</strong></div>` +
    `<p class="help-text">Last 12 months at most. This month is still in progress.</p>`;
}

function renderDaily() {
  const now = new Date();
  const days = [];

  for (let back = 29; back >= 0; back--) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back);
    const total = expenses
      .filter((e) => new Date(e.date).toDateString() === day.toDateString())
      .filter((e) => !String(e.payment).toLowerCase().includes("grab"))
      .reduce((sum, e) => sum + Number(e.amount), 0);

    days.push({
      name: day.toLocaleDateString("en-SG", { day: "numeric", month: "short" }),
      total
    });
  }

  const biggest = Math.max(...days.map((d) => d.total));
  const sum = days.reduce((s, d) => s + d.total, 0);

  const columns = days
    .map((d) => {
      const height = biggest > 0 ? (d.total / biggest) * 100 : 0;
      const label = `${d.name}: ${formatMoney(d.total)}`;

      return `
        <button type="button" aria-label="${label}"
          onclick="document.getElementById('dayPicked').textContent = '${label}'"
          style="flex: 1; height: 100%; border: 0; padding: 0; background: transparent; display: flex; align-items: flex-end;">
          <span style="width: 100%; height: ${height}%; min-height: 2px; border-radius: 3px; background: #5146e8;"></span>
        </button>
      `;
    })
    .join("");

  const spentDays = days
    .filter((d) => d.total > 0)
    .reverse()
    .map((d) => `<div class="summary-row"><span>${d.name}</span><strong>${formatMoney(d.total)}</strong></div>`)
    .join("");

  getCard("dailyCard").innerHTML =
    "<h2>Daily Spending</h2>" +
    `<p class="help-text">Last 30 days. Tap a bar to see that day.</p>` +
    `<div style="display: flex; gap: 2px; height: 120px;">${columns}</div>` +
    `<div class="help-text" style="display: flex; justify-content: space-between;"><span>${days[0].name}</span><span>Today</span></div>` +
    `<p id="dayPicked" style="font-weight: 700; text-align: center;">${days[29].name}: ${formatMoney(days[29].total)}</p>` +
    `<div class="summary-row"><span>Average per day</span><strong>${formatMoney(sum / 30)}</strong></div>` +
    spentDays;
}

function renderCardSpending(thisMonth) {
  const cards = ["Citi", "TRUST", "POSB", "UOB", "Bank Of China(BOC)"];
  const container = document.getElementById("cardSpendingList");

  container.innerHTML = "";

  cards.forEach((card) => {
    const total = thisMonth
      .filter((expense) => expense.payment === card)
      .reduce((sum, expense) => sum + Number(expense.amount), 0);

    container.innerHTML += `
      <div class="summary-row">
        <span>${card}</span>
        <strong>${formatMoney(total)}</strong>
      </div>
    `;
  });
}

function renderCategorySpending(thisMonth) {
  const container = document.getElementById("categorySpendingList");
  container.innerHTML = "";

  const grouped = {};

  thisMonth.forEach((expense) => {
    const key = expense.category + " • " + expense.type;
    grouped[key] = (grouped[key] || 0) + Number(expense.amount);
  });

  const rows = Object.entries(grouped).sort((a, b) => b[1] - a[1]);

  if (rows.length === 0) {
    container.innerHTML = `<p class="help-text">No spending this month yet.</p>`;
    return;
  }

  rows.forEach(([name, total]) => {
    container.innerHTML += `
      <div class="summary-row">
        <span>${name}</span>
        <strong>${formatMoney(total)}</strong>
      </div>
    `;
  });
}

function renderActivity() {
  const container = document.getElementById("activityList");
  container.innerHTML = "";

  if (expenses.length === 0) {
    container.innerHTML = `
      <div class="card">
        <h2>No expenses yet</h2>
        <p class="help-text">Tap Add to save your first spending record.</p>
      </div>
    `;
    return;
  }

  const searchBox = document.getElementById("searchInput");
  const words = (searchBox ? searchBox.value : "").toLowerCase().split(/\s+/).filter(Boolean);

  const matches = expenses.filter((expense) => {
    const text = [
      expense.merchant,
      expense.category,
      expense.type,
      expense.payment,
      expense.remarks,
      Number(expense.amount).toFixed(2),
      new Date(expense.date).toLocaleString("en-SG", {
        day: "numeric",
        month: "short",
        year: "numeric"
      })
    ].join(" ").toLowerCase();

    return words.every((word) => text.includes(word));
  });

  if (matches.length === 0) {
    container.innerHTML = `<p class="help-text">No matching records.</p>`;
    return;
  }

  // Newest date first, whatever order the records were entered in.
  matches.sort((a, b) => new Date(b.date) - new Date(a.date));

  let lastDay = "";

  matches.forEach((expense) => {
    const date = new Date(expense.date);
    const day = date.toLocaleDateString("en-SG", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric"
    });

    if (day !== lastDay) {
      container.innerHTML += `<h2 style="margin: 8px 4px 12px; font-size: 18px;">${day}</h2>`;
      lastDay = day;
    }

    const dateText = date.toLocaleString("en-SG", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });

    container.innerHTML += `
      <div class="card">
        <div class="expense-row">
          <div class="circle">${iconForCategory(expense.category)}</div>
          <div>
            <h3>${expense.merchant}</h3>
            <p>${expense.type} · ${expense.payment}</p>
            <p>${dateText}</p>
          </div>
          <strong>${formatMoney(expense.amount)}</strong>
        </div>

        ${expense.remarks ? `<p class="help-text">${expense.remarks}</p>` : ""}

        ${
          expense.photo
            ? `
              <img class="expense-photo" src="${expense.photo}" />
              <p class="help-text">Long press photo to save to Photos.</p>
            `
            : ""
        }

        <button class="settings-button" style="text-align: center;" onclick="editExpense(${expense.id})">
          Edit
        </button>

        <button class="delete-button" onclick="deleteExpense(${expense.id})">
          Delete
        </button>
      </div>
    `;
  });
}

function addSearchBox() {
  const box = document.createElement("input");
  box.id = "searchInput";
  box.type = "search";
  box.placeholder = "Search e.g. lunch, POSB, Jan";
  box.setAttribute("aria-label", "Search records");
  box.style.background = "white";
  box.style.marginBottom = "16px";
  box.addEventListener("input", renderActivity);

  document.getElementById("activityList").before(box);
}

function iconForCategory(category) {
  switch (category) {
    case "Food":
      return "🍴";
    case "Transport":
      return "🚗";
    case "Shopping":
      return "🛍️";
    case "Child Expenses":
      return "👶";
    case "Medical":
      return "🏥";
    case "Grab Pay Topup":
      return "💳";
    case "Bills":
      return "📄";
    case "Subscriptions":
      return "🔁";
    case "Fun":
      return "🎮";
    default:
      return "⬛";
  }
}

function exportCSV() {
  if (expenses.length === 0) {
    alert("No records to export.");
    return;
  }

  const headers = [
    "Amount",
    "Merchant",
    "Category",
    "Type",
    "Payment",
    "Date",
    "Remarks"
  ];

  const rows = expenses.map((expense) => [
    expense.amount,
    csvEscape(expense.merchant),
    csvEscape(expense.category),
    csvEscape(expense.type),
    csvEscape(expense.payment),
    csvEscape(expense.date),
    csvEscape(expense.remarks)
  ]);

  const csv = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const dateText = new Date()
    .toISOString()
    .slice(0, 19)
    .replaceAll(":", "-");

  const link = document.createElement("a");
  link.href = url;
  link.download = `RecordSpendingBackup_${dateText}.csv`;
  link.click();

  URL.revokeObjectURL(url);
}

function importCSVBackup() {
  const input = document.getElementById("importCSVInput");
  const file = input.files[0];

  if (!file) return;

  const confirmImport = confirm(
    "Import CSV backup? This will replace all current records in this browser. Photos will not be restored from CSV."
  );

  if (!confirmImport) {
    input.value = "";
    return;
  }

  const reader = new FileReader();

  reader.onload = function (event) {
    try {
      const csvText = event.target.result;
      const rows = parseCSV(csvText);

      if (rows.length < 2) {
        alert("CSV file is empty or invalid.");
        input.value = "";
        return;
      }

      const headers = rows[0].map((header) => header.trim().toLowerCase());
      const importedRecords = [];

      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];

        if (!row || row.length === 0 || row.every((cell) => String(cell).trim() === "")) {
          continue;
        }

        const record = rowToExpense(headers, row);

        if (record) {
          importedRecords.push(record);
        }
      }

      if (importedRecords.length === 0) {
        alert("No valid records found in CSV.");
        input.value = "";
        return;
      }

      expenses = importedRecords;
      saveToStorage();

      alert(`CSV imported successfully. ${importedRecords.length} records restored.`);

      input.value = "";
      showPage("activity");
      renderAll();
    } catch (error) {
      alert("Failed to import CSV file.");
      input.value = "";
    }
  };

  reader.readAsText(file);
}

function rowToExpense(headers, row) {
  const amount = Number(getCSVValue(headers, row, "amount"));

  if (!amount || amount <= 0) {
    return null;
  }

  const merchant = getCSVValue(headers, row, "merchant") || "Unknown";
  const category = getCSVValue(headers, row, "category") || "Other";
  const type = getCSVValue(headers, row, "type") || "Others";
  const payment = getCSVValue(headers, row, "payment") || "Cash";
  const dateValue = getCSVValue(headers, row, "date") || new Date().toISOString();
  const remarks = getCSVValue(headers, row, "remarks") || "";

  return {
    id: Date.now() + Math.floor(Math.random() * 1000000),
    amount,
    merchant,
    category,
    type,
    payment,
    date: normalizeDate(dateValue),
    remarks,
    photo: ""
  };
}

function getCSVValue(headers, row, name) {
  const index = headers.indexOf(name.toLowerCase());

  if (index === -1) {
    return "";
  }

  return row[index] || "";
}

function normalizeDate(value) {
  if (!value) {
    return new Date().toISOString();
  }

  if (value.includes("T")) {
    return value;
  }

  const parsed = new Date(value);

  if (isNaN(parsed.getTime())) {
    return new Date().toISOString();
  }

  return parsed.toISOString();
}

function parseCSV(text) {
  const rows = [];
  let currentRow = [];
  let currentValue = "";
  let insideQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (char === '"' && insideQuotes && nextChar === '"') {
      currentValue += '"';
      i++;
    } else if (char === '"') {
      insideQuotes = !insideQuotes;
    } else if (char === "," && !insideQuotes) {
      currentRow.push(currentValue);
      currentValue = "";
    } else if ((char === "\n" || char === "\r") && !insideQuotes) {
      if (char === "\r" && nextChar === "\n") {
        i++;
      }

      currentRow.push(currentValue);
      rows.push(currentRow);

      currentRow = [];
      currentValue = "";
    } else {
      currentValue += char;
    }
  }

  if (currentValue !== "" || currentRow.length > 0) {
    currentRow.push(currentValue);
    rows.push(currentRow);
  }

  return rows;
}

function exportFullBackup() {
  if (expenses.length === 0) {
    alert("No records to export.");
    return;
  }

  const backup = {
    appName: "Record Spending Web",
    version: "1.2",
    exportedAt: new Date().toISOString(),
    records: expenses,
    grabFix: getGrabFix()
  };

  const json = JSON.stringify(backup, null, 2);
  const blob = new Blob([json], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const dateText = new Date()
    .toISOString()
    .slice(0, 19)
    .replaceAll(":", "-");

  const link = document.createElement("a");
  link.href = url;
  link.download = `RecordSpendingFullBackup_${dateText}.json`;
  link.click();

  URL.revokeObjectURL(url);
}

function importFullBackup() {
  const input = document.getElementById("importFullBackupInput");
  const file = input.files[0];

  if (!file) return;

  const confirmImport = confirm(
    "Import full backup? This will replace all current records in this browser."
  );

  if (!confirmImport) {
    input.value = "";
    return;
  }

  const reader = new FileReader();

  reader.onload = function (event) {
    try {
      const backup = JSON.parse(event.target.result);

      if (!backup.records || !Array.isArray(backup.records)) {
        alert("Invalid backup file.");
        input.value = "";
        return;
      }

      expenses = backup.records;
      saveToStorage();
      if (backup.grabFix) {
        localStorage.setItem("recordSpendingGrabFix", JSON.stringify(backup.grabFix));
      }
      renderAll();

      alert("Full backup imported successfully.");
      input.value = "";
      showPage("activity");
    } catch (error) {
      alert("Failed to import backup file.");
      input.value = "";
    }
  };

  reader.readAsText(file);
}

function csvEscape(value) {
  const text = String(value || "");
  const escaped = text.replaceAll('"', '""');

  if (escaped.includes(",") || escaped.includes('"') || escaped.includes("\n")) {
    return `"${escaped}"`;
  }

  return escaped;
}

function renderAll() {
  renderOverview();
  renderActivity();
}

document.addEventListener("DOMContentLoaded", () => {
  addSearchBox();
  updateTypeOptions();
  setDefaultDateTime();
  renderAll();
});
