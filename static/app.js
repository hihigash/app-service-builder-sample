const form = document.querySelector("#estimate-form");
const items = document.querySelector("#items");
const addButton = document.querySelector("#add-item");
const printButton = document.querySelector("#print-button");
const status = document.querySelector("#status");
const preview = document.querySelector("#preview");
const emptyPreview = document.querySelector("#empty-preview");
let pendingRequest = null;

const yen = (value) => `¥${value.toLocaleString("ja-JP")}`;

function setStatus(message, { isError = false } = {}) {
  status.textContent = message;
  status.classList.toggle("is-error", isError);
}

function invalidatePreview() {
  if (pendingRequest) {
    pendingRequest.abort();
    pendingRequest = null;
  }
  preview.hidden = true;
  emptyPreview.hidden = false;
  printButton.disabled = true;
  setStatus("");
}

function updateItemControls() {
  const rows = [...items.children];
  addButton.disabled = rows.length >= 20;
  rows.forEach((row, index) => {
    const remove = row.querySelector(".remove-item");
    remove.disabled = rows.length === 1;
    remove.setAttribute("aria-label", `明細${index + 1}を削除`);
  });
}

function addItem(item = {}) {
  if (items.children.length >= 20) return;
  const row = document.createElement("div");
  row.className = "item";
  row.innerHTML = `
    <label>品名<input name="item-name" required maxlength="80" placeholder="品名"></label>
    <label>数量<input name="quantity" type="number" required min="1" max="9999" step="1" inputmode="numeric"></label>
    <label>単価（円）<input name="unit-price" type="number" required min="0" max="100000000" step="1" inputmode="numeric"></label>
    <button type="button" class="remove-item">削除</button>`;
  row.querySelector('[name="item-name"]').value = item.name ?? "";
  row.querySelector('[name="quantity"]').value = item.quantity ?? 1;
  row.querySelector('[name="unit-price"]').value = item.unit_price ?? "";
  row.querySelector(".remove-item").addEventListener("click", () => {
    row.remove();
    updateItemControls();
    invalidatePreview();
  });
  items.append(row);
  updateItemControls();
}

function setSample() {
  form.elements.customer.value = "株式会社青空商事";
  form.elements.subject.value = "Webサイト制作のお見積り";
  const today = new Date();
  const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000);
  form.elements.date.value = localDate.toISOString().slice(0, 10);
  items.replaceChildren();
  addItem({ name: "サイトデザイン", quantity: 1, unit_price: 150000 });
  addItem({ name: "ページ制作", quantity: 5, unit_price: 30000 });
  addItem({ name: "公開設定", quantity: 1, unit_price: 25000 });
  invalidatePreview();
}

function renderEstimate(data, details, estimateItems) {
  document.querySelector("#preview-date").textContent = `発行日 ${details.date.replaceAll("-", "/")}`;
  document.querySelector("#preview-customer").textContent = details.customer;
  document.querySelector("#preview-subject").textContent = details.subject;
  document.querySelector("#preview-total").textContent = yen(data.total);
  document.querySelector("#preview-subtotal").textContent = yen(data.subtotal);
  document.querySelector("#preview-tax").textContent = yen(data.tax);
  document.querySelector("#preview-grand-total").textContent = yen(data.total);
  const body = document.querySelector("#preview-items");
  body.replaceChildren();
  estimateItems.forEach((item, index) => {
    const row = document.createElement("tr");
    [item.name, item.quantity.toLocaleString("ja-JP"), yen(item.unit_price), yen(data.amounts[index])].forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(cell);
    });
    body.append(row);
  });
  preview.hidden = false;
  emptyPreview.hidden = true;
  printButton.disabled = false;
}

form.addEventListener("input", invalidatePreview);
addButton.addEventListener("click", () => {
  addItem();
  invalidatePreview();
  items.lastElementChild.querySelector("input").focus();
});
document.querySelector("#sample-button").addEventListener("click", setSample);
printButton.addEventListener("click", () => window.print());

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  invalidatePreview();
  const details = {
    customer: form.elements.customer.value.trim(),
    date: form.elements.date.value,
    subject: form.elements.subject.value.trim(),
  };
  const estimateItems = [...items.children].map((row) => ({
    name: row.querySelector('[name="item-name"]').value.trim(),
    quantity: Number(row.querySelector('[name="quantity"]').value),
    unit_price: Number(row.querySelector('[name="unit-price"]').value),
  }));
  if (!details.customer || !details.subject || estimateItems.some((item) => !item.name)) {
    setStatus("お客様名、件名、品名には空白以外の文字を入力してください。", { isError: true });
    return;
  }

  const controller = new AbortController();
  pendingRequest = controller;
  setStatus("Python で計算しています…");
  try {
    const response = await fetch("/api/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: estimateItems }),
      signal: controller.signal,
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || "計算に失敗しました。入力内容を確認してください。");
    if (pendingRequest !== controller) return;
    renderEstimate(result, details, estimateItems);
    setStatus("計算が完了しました。");
  } catch (error) {
    if (pendingRequest === controller && error.name !== "AbortError") {
      setStatus(error.message || "通信に失敗しました。もう一度お試しください。", { isError: true });
    }
  } finally {
    if (pendingRequest === controller) pendingRequest = null;
  }
});

setSample();
