const tr = document.createElement("tr");

const categorySelect = document.getElementById("categorySelect");
const unit = document.getElementById("unit");
const tableBody = document.querySelector("#productsTable tbody");
const addBtn = document.getElementById("addBtn");
const modal = document.getElementById("productModal");
const form = document.getElementById("productForm");
const cancelBtn = document.getElementById("cancelBtn");
const modalTitle = document.getElementById("modalTitle");
const toggleDark = document.getElementById("toggleDark");
const nameInput = document.getElementById("name");
const manufacturerInput = document.getElementById("manufacturer");
const notesInput = document.getElementById("notes");
const unitInput = document.getElementById("unit");
const stockBoxesInput = document.getElementById("stock_boxes");
const priceBoxInput = document.getElementById("price_unit");
const stockStripsInput = document.getElementById("stock_strips");
const stripsPerBoxInput = document.getElementById("strips_per_box");
const priceStripInput = document.getElementById("price_strip");
const tabletsPerStripInput = document.getElementById("tablets_per_strip");
const categoryInput = document.getElementById("cate_row");
const rowInput = document.getElementById("row");
const batchNumberInput = document.getElementById("ba_num");
const barcodeNumberInput = document.getElementById("bar_num");
const expiryInput = document.getElementById("expiry");

let products = [];

let currentCategory = "";

let addInterval = null;
let subInterval = null;
let lastAction = null;
let undoTimer = null;
let editIndex = null;

let debounceTimer;
let sortDirection;


function openModal(edit = false, index = null) {
  modal.classList.add("show");
  modal.classList.remove("hidden");
  modalTitle.textContent = edit ? "Edit Product" : "Add Product";
  UnitChange();
  nameInput.focus();
  editIndex = index;
  document.getElementById("cate_row").value = categorySelect.value;

  if (edit && index !== null) {
    const p = products[index];
    for (const key in p) {
      const input = document.getElementById(key);
      if (input) input.value = p[key];
    }
    UnitChange();

  }
}
function closeModal() {
  modal.classList.remove("show");
  setTimeout(() => modal.classList.add("hidden"), 200);
  UnitChange();
}
async function loadCat() {
  try {
    const res = await fetch("/get_config");
    const config = await res.json();

    // --- Restore sort direction ---
    sortDirection = config.sort_direction || "asc";
    if (sortDirection === "desc")
      document.getElementById("sortDirectionBtn").classList.add("active");
    else document.getElementById("sortDirectionBtn").classList.remove("active");

    // --- Restore search & sort fields ---
    document.getElementById("searchInput").value = config.searchInput || "";
    document.getElementById("searchField").value = config.searchField || "name";
    document.getElementById("sortField").value = config.sortField || "name";

    // --- Restore category ---
    if (config.last_category) {
      categorySelect.value = config.last_category;
      currentCategory = categorySelect.value;
      loadProducts();
    } else {
      categorySelect.value = "";
    }

    // --- Update header text ---
    document.querySelector(".inv-header h1").textContent =
      categorySelect.value === "all"
        ? "All Products"
        : categorySelect.options[categorySelect.selectedIndex]?.text || "";

    CSAP();
    renderTable();
  } catch (err) {
    console.error("⚠️ Failed to load config:", err);
  }
}
async function loadProducts() {
  // clear previous
  tableBody.innerHTML = "";

  // If no category selected, show nothing
  if (!categorySelect.value || categorySelect.value === "select category")
    return;

  // Handle “All” case — load all categories
  if (categorySelect.value === "all") {
    try {
      const res = await fetch("/get_all_products");
      if (!res.ok) throw new Error("Failed to fetch all products");
      products = await res.json();
      currentCategory = "all";
      renderTable();
    } catch (err) {
      console.error("❌ Error loading all products:", err);
    }
    return;
  }

  // Otherwise, load only one category
  currentCategory = categorySelect.value;
  const res = await fetch(`/get_products/${currentCategory}`);
  products = await res.json();
  renderTable();
}
function renderTable() {
  tableBody.innerHTML = "";

  const searchValue = document.getElementById("searchInput").value.trim().toLowerCase();
  const searchField = document.getElementById("searchField").value;
  const sortField = document.getElementById("sortField").value;
  let filtered = products.filter((p) => {
    const fieldValue = (p[searchField] || "").toString().toLowerCase();
    const barcode = (p.bar_num || "").toString().toLowerCase();
    return fieldValue.includes(searchValue) || barcode.includes(searchValue);
  });

  filtered.sort((a, b) => {
    const dir = sortDirection === "asc" ? 1 : -1;

    // Handle expiry date separately (convert to timestamp)
    if (sortField === "expiry") {
      const dateA = a.expiry ? new Date(a.expiry).getTime() : Infinity;
      const dateB = b.expiry ? new Date(b.expiry).getTime() : Infinity;
      return (dateA - dateB) * dir;
    }

    // Handle quantity numerically
    if (sortField === "stock_boxes") {
      const qA = parseFloat(a.stock_boxes || 0);
      const qB = parseFloat(b.stock_boxes || 0);
      return (qA - qB) * dir;
    }

    // Handle price or unit (if needed)
    // if (sortField === "unit") {
    //   return (a.unit || "").localeCompare(b.unit || "") * dir;
    // }

    // Default alphabetical sort
    const valA = (a[sortField] || "").toString().toLowerCase();
    const valB = (b[sortField] || "").toString().toLowerCase();
    return valA.localeCompare(valB) * dir;
  });

  filtered.forEach((p, i) => {
      const realIndex = products.indexOf(p);
    const tr = document.createElement("tr");
    tr.className = `${expiryClassFinality(
      `${getExpiryClass(p.expiry)} ${getQuantityDiff(
        p.stock_boxes,
        p.stock_strips
      )}`
    )} `;
    tr.style.color = "#000";
    tr.id = realIndex;

    tr.innerHTML = `
      <td title="Notes : ${p.notes || "—————"}">${i + 1}</td>

      <td title="Manufacturer : ${p.manufacturer || "Unknown"}">${
      p.name || "Medicine"
    }</td>
      
      <td title="Strips Per Box : ${
        p.strips_per_box || "—————"
      }"  class="${getQuantityDiff(p.stock_boxes, null, 2)}">
        <div class="column ${getQuantityDiff(p.stock_boxes, null, 2)}">
          <span>Quantity Of ${p.unit || "Medicine"}:</span>
          <span class="">${p.stock_boxes ?? "—————"}</span>
        </div>
      </td>
      
      <td title="Tablets Per Strip : ${
        p.tablets_per_strip || "—————"
      }" class="${getQuantityDiff(p.stock_strips, null, 2)}">
        <div class="column ${getQuantityDiff(p.stock_strips, null, 2)}">
          <span>Quantity Of Strips:</span>
          <span class="" >${p.stock_strips ?? "—————"}</span>
        </div>
      </td>
      
      <td title="Category : ${p.cate_row || "Unknown"}">${
      fmt(p.price_unit) || "—————"
    }</td>
      
      <td title="Row : ${p.row || "—————"}">${
      fmt(p.price_strip) || "—————"
    }</td>
      
      <td title="Days until expiry : ${
        getExpiryClass(p.expiry, 2) || "—————"
      } \n Batch Number : ${p.ba_num || "—————"}"
       class="${getExpiryClass(p.expiry, 3)}">
       <div class="${getExpiryClass(p.expiry, 3)}"> ${p.expiry || "—————"}</div>
      </td>
      
      <td>
        <div class="row" style="gap: 10px">
          <div class="column" style="gap: 10px; display: ${
            p.stock_boxes ?? "none"
          }">
            <button class="action green" onclick="addStock(${realIndex}, 'box')">+ ${
      p.unit || "Unit"
    }
            </button>
            <button class="action" onclick="sell(${realIndex}, 'box')">− ${
      p.unit || "Unit"
    }</button>
          </div>
          <div class="column" style="gap: 10px; display: ${displayClassFinality(
            `${p.unit === "Box" ? "flex" : "none"} ${
              p.stock_strips === null ? "none" : "flex"
            }`
          )} ">
            <button class="action green" onclick="addStock(${realIndex}, 'strip')">+ Strip</button>
            <button class="action" onclick="sell(${realIndex}, 'strip')">− Strip</button>
          </div>
          <button class="action" onclick="editProduct(${realIndex})">✏️</button>
          <button class="action delete" onclick="deleteProduct(${realIndex})">🗑️</button>
        </div>
      </td>
    `;

    tableBody.appendChild(tr);
  });
}
function displayClassFinality(a) {
  let b = a.split(" ");
  if (b.includes("none")) {
    return "none";
  }
  if (b.includes("flex") && !b.includes("none")) return "flex";
  return "";
}
function expiryClassFinality(a) {
  let b = a.split(" ");
  if (b.includes("expired")) {
    return "expired";
  }
  if (b.includes("near-expiry") && !b.includes("expired")) {
    return "near-expiry";
  }
  if (b.includes("valid") && !b.includes("near-expiry")) {
    return "valid";
  }
  return "";
}
function fmt(num) {
  return num ? parseFloat(num).toLocaleString("en-US") : "—————";
}
function getExpiryClass(dateStr, i = 1) {
  if (dateStr === null) return "";
  const today = new Date();
  const exp = new Date(dateStr);
  const diffDays = (exp - today) / (1000 * 60 * 60 * 24);
  if (i === 1) {
    if (diffDays <= 0) return "expired";
    if (diffDays <= 30) return "near-expiry";
    return "valid";
  }
  if (i === 2) {
    return Math.round(diffDays);
  }
  if (i === 3) {
    if (diffDays <= 30) return "s";
    return "";
  }
}
function getQuantityDiff(num1, num2, i = 1) {
  if (i === 1) {
    if (num1 === null && num2 === null) return "";
    if (num1 === null) {
      if (num2 <= 2) return "expired";
      if (num2 <= 4) return "near-expiry";
      return "valid";
    }
    if (num2 === null) {
      if (num1 <= 2) return "expired";
      if (num1 <= 4) return "near-expiry";
      return "valid";
    }
    if (!(num1 === null) && !(num2 === null)) {
      if (num1 <= 2 || num2 <= 2) return "expired";
      if (num1 <= 4 || num2 <= 4) return "near-expiry";
      return "valid";
    }
    return "";
  }
  if (i === 2) {
    if (num1 === null) return "";
    if (num1 <= 4) return "s";
    return "";
  }
}
async function saveProduct(e) {
  e.preventDefault();

  const data = {
    name: nameInput.value.trim() || null,
    manufacturer: manufacturerInput.value.trim() || null,
    unit: unitInput.value,

    stock_boxes: parseInt(stockBoxesInput.value),
    price_unit: parseFloat(priceBoxInput.value) || null,
    stock_strips: parseInt(stockStripsInput.value),
    price_strip: parseFloat(priceStripInput.value) || null,
    strips_per_box: parseInt(stripsPerBoxInput.value) || null,
    tablets_per_strip: parseInt(tabletsPerStripInput.value) || null,

    ba_num: batchNumberInput.value.trim() || null,
    bar_num: barcodeNumberInput.value.trim() || null,

    cate_row: categoryInput.value,
    row: parseInt(rowInput.value) || null,

    expiry: expiryInput.value || null,
    notes: notesInput.value.trim() || null,
  };

  // Choose route & method
  const method = editIndex !== null ? "PUT" : "POST";

  const url =
    editIndex !== null
      ? `/edit_product/${products[editIndex].cate_row}/${editIndex}`
      : `/add_product/${currentCategory}`;

  try {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!res.ok) throw new Error(`Server responded ${res.status}`);

    closeModal();
    await loadProducts();
    // console.log("✅ Product saved successfully:", data);
    form.reset();
    let input = document.querySelectorAll("#productForm select");
    input.forEach((el) => {
      if (el.id === "unit") {
        el.selectedIndex = 0;
      } else {
        el.value = currentCategory === "all" ? "" : currentCategory;
      }
      UnitChange();
    });
    UnitChange();
    editIndex = null;
  } catch (err) {
    console.error("❌ Failed to save product:", err);
    alert("Error saving product. Check console for details.");
  }
}
async function addStock(index, type) {
  const product = products[index];
  if (!product) return;

  const response = await fetch(`/add_product/${product.cate_row}/${index}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ units_added: 1, unit_type: type }),
  });

  if (!response.ok) return console.error("Add stock request failed");

  if (type === "box") product.stock_boxes++;
  if (type === "strip") product.stock_strips++;

  updateRow(index, product);
}
async function sell(index, type) {
  const product = products[index];
  if (!product) return;

  const response = await fetch(`/sell_product/${product.cate_row}/${index}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ units_sold: 1, unit_type: type }),
  });

  if (!response.ok) return console.error("Add stock request failed");

  if (type === "box") product.stock_boxes--;
  if (type === "strip") product.stock_strips--;

  updateRow(index, product);
}
function updateRow(index, product) {
  const row = document.getElementById(index);
  if (!row) return;

  // --- Update box cell ---
  const boxCell = row.querySelector("td:nth-child(3)");
  const boxDiv = boxCell?.querySelector("div");
  const boxValue = boxDiv?.querySelector("span:last-child");

  if (boxValue) boxValue.textContent = product.stock_boxes ?? "—————";

  const boxClass = getQuantityDiff(product.stock_boxes, null, 2);
  boxCell.className = boxClass;
  if (boxDiv) boxDiv.className = `column ${boxClass}`;

  // --- Update strip cell ---
  const stripCell = row.querySelector("td:nth-child(4)");
  const stripDiv = stripCell?.querySelector("div");
  const stripValue = stripDiv?.querySelector("span:last-child");

  if (stripValue) stripValue.textContent = product.stock_strips ?? "—————";

  const stripClass = getQuantityDiff(product.stock_strips, null, 2);
  stripCell.className = stripClass;
  if (stripDiv) stripDiv.className = `column ${stripClass}`;

  // --- Update expiry cell ---
  const expiryCell = row.querySelector("td:nth-child(7)");
  const expiryDiv = expiryCell?.querySelector("div");
  const expiryClass = getExpiryClass(product.expiry, 3);
  expiryCell.className = expiryClass;
  if (expiryDiv) expiryDiv.className = expiryClass;

  // --- Update overall row class ---
  const newRowClass = `${expiryClassFinality(
    `${getExpiryClass(product.expiry)} ${getQuantityDiff(
      product.stock_boxes,
      product.stock_strips
    )}`
  )}`;
  row.className = newRowClass;

  // --- Optional visual cue ---
  // row.style.transition = "background-color 0.3s";
  // row.style.backgroundColor = "#ffefc6";
  // setTimeout(() => (row.style.backgroundColor = ""), 300);
}
async function deleteProduct(index) {
  const product = products[index];

  const check = confirm(
    `Are you sure you want to delete this product?\nName: ${
      product.name
    }\nManufacturer: ${product.manufacturer || "Unknown"}`
  );
  if (!check) return;

  // --- Cache deleted item for Undo ---
  lastAction = {
    type: "delete",
    data: { ...product },
    category: product.cate_row, // store its category
    index: index,
  };

  try {
    const res = await fetch(`/delete_product/${product.cate_row}/${index}`, {
      method: "DELETE",
    });
    if (!res.ok) throw new Error("Failed to delete on server.");

    showUndoToast(`Deleted: ${product.name}`);
    loadProducts();
  } catch (err) {
    console.error("⚠️ Delete failed:", err);
  }
}
async function undoLastAction() {
  if (!lastAction) return;

  try {
    if (lastAction.type === "delete") {
      // Re-add deleted product
      await fetch(`/add_product/${lastAction.category}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(lastAction.data),
      });
      console.log("✅ Undo restore:", lastAction.data.name);
    }
    // else if (lastAction.type === "edit") {
    //   // Revert to previous version
    //   await fetch(`/edit_product/${lastAction.category}/${lastAction.index}`, {
    //     method: "PUT",
    //     headers: { "Content-Type": "application/json" },
    //     body: JSON.stringify(lastAction.data),
    //   });     
    //   console.log("✅ Undo edit restore:", lastAction.data.name);
    // }
 
    // loadProducts();
    // clearUndoCache();
  } catch (err) {
    console.error("⚠️ Undo failed:", err);
  }
}
function clearUndoCache() {
  lastAction = null;
  if (undoTimer) clearTimeout(undoTimer);
  undoTimer = null;
}
function showUndoToast(message) {
  const existingToast = document.querySelector(".undo-toast");
  if (existingToast) existingToast.remove();

  const toast = document.createElement("div");
  toast.className = "undo-toast";
  toast.innerHTML = `
    <span>${message}</span>
    <button id="undoBtn">Undo</button>
  `;
  document.body.appendChild(toast);

  document.getElementById("undoBtn").addEventListener("click", () => {
    toast.style.animation = "fadeOut 2s ease ";
    setTimeout(() => {
      undoLastAction();
      toast.remove();
    }, 1800);  });

  // Auto-clear after 60 seconds
  undoTimer = setTimeout(() => {
    clearUndoCache();
    toast.remove();
  }, 60000);



  undoTimer = setTimeout(() => {
    toast.style.animation = "fadeOut 2s ease ";

    setTimeout(() => {
      clearUndoCache();
      toast.remove();
    }, 59500);
  }, 60000);
}
function editProduct(index) {
  openModal(true, index);
}
// const product = products[i];
// // --- Cache deleted item for Undo ---
// lastAction = {
//   type: "edit",
//   data: { ...product },
//   category: product.cate_row, // store its category
//   index: i,
// };
function UnitChange() {
  if (unit.value === "Box") {
    document.getElementById("strip").style.display = "block";
  } else {
    document.getElementById("strip").style.display = "none";
  }
  document.querySelectorAll(".UTC").forEach((el) => {
    el.textContent = unit.value;
  });
}
function clearform() {
  let check = confirm("Are you sure you want to clear the data ? ");
  if (check) {
    form.reset();
    let input = document.querySelectorAll("#productForm select");
    input.forEach((el) => {
      if (el.id === "unit") {
        el.selectedIndex = 0;
      } else {
        el.value = currentCategory === "all" ? "" : currentCategory;
      }
      UnitChange();
    });
    UnitChange();
  } else return;
}
function clearThis(btn) {
  const box = btn.closest(".row");
  const input = box.querySelector("input, select");
  if (input) {
    input.value = "";
    if (input.tagName === "SELECT") {
      input.selectedIndex = 0;
      UnitChange();
    }
  }
}
function addThis(btn) {
  const box = btn.closest(".row");
  const input = box.querySelector("input");

  const current = parseFloat(input.value) || 0;
  if (input.classList.contains("pricess")) {
    input.value = current + 0.25;
  } else {
    input.value = current + 1;
  }
}
function subThis(btn) {
  const box = btn.closest(".row");
  const input = box.querySelector("input");

  const current = parseFloat(input.value) || 0;
  if (current <= 0) {
    return;
  }
  if (input.classList.contains("pricess")) {
    input.value = current - 0.25;
  } else {
    input.value = current - 1;
  }
}
function CSAP() {
  if (categorySelect.value === "" || categorySelect.value === "all") {
    addBtn.disabled = true;
    addBtn.style.backgroundColor = "#ccc";
    addBtn.style.color = "#666";
    addBtn.style.cursor = "not-allowed";
  } else {
    addBtn.disabled = false;
    addBtn.style.backgroundColor = "#ffffff";
    addBtn.style.color = "#2563eb";
    addBtn.style.cursor = "pointer";
  }
}
function startAdd(btn) {
  addThis(btn); // do one immediately
  addInterval = setInterval(() => addThis(btn), 150); // keep repeating
}
function stopAdd() {
  clearInterval(addInterval);
  addInterval = null;
}
function startSub(btn) {
  subThis(btn); // do one immediately
  subInterval = setInterval(() => subThis(btn), 150);
}
function stopSub() {
  clearInterval(subInterval);
  subInterval = null;
}
function clearSearch() {
  document.getElementById("searchInput").value = "";
  document.getElementById("searchField").value = "name";
  document.getElementById("sortField").value = "name";
  sortDirection = "asc";
  document.getElementById("sortDirectionBtn").textContent = "↑";
  renderTable();
  saveConfig();
}
async function saveConfig() {
  const searchInput = document.getElementById("searchInput").value.trim();
  const searchField = document.getElementById("searchField").value;
  const sortField = document.getElementById("sortField").value;

  await fetch("/update_config", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      last_category: currentCategory,
      sort_direction: sortDirection,
      searchInput: searchInput,
      searchField: searchField,
      sortField: sortField,
    }),
  });
}


unit.addEventListener("input", UnitChange);
categorySelect.addEventListener("change", async () => {
  currentCategory = categorySelect.value;
  // send update back to Flask
  saveConfig();
  loadProducts();
  CSAP();
  document.querySelector(".inv-header h1").textContent =
    categorySelect.value === "all"
      ? "All Products"
      : categorySelect.options[categorySelect.selectedIndex].text;
});
addBtn.addEventListener("click", () => { openModal(); });
cancelBtn.addEventListener("click", closeModal);
form.addEventListener("submit", saveProduct);
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey && e.key === "F" && e.shiftKey) {
    document.getElementById("addBtn").click();
  }
  const searchInput = document.getElementById("searchInput");

  // Skip if user is already typing in an input, textarea, or contenteditable
  const active = document.activeElement;
  if (
    active.tagName === "INPUT" ||
    active.tagName === "TEXTAREA" ||
    active.isContentEditable
  )
    return;

  // Allow only printable keys (ignore Ctrl, Alt, Shift, etc.)
  if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
    searchInput.focus();
    searchInput.value = e.key; // start search with the first pressed key
    // Move cursor to end
    searchInput.setSelectionRange(
      searchInput.value.length,
      searchInput.value.length
    );
    e.preventDefault();
  }
});
form.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    closeModal();
  }
  if (event.ctrlKey && event.key === "F" && event.shiftKey) {
    event.preventDefault();
    closeModal();
  }
});
searchInput.addEventListener("input", () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    renderTable();
  }, 250); // waits 250ms after the user stops typing
});
document.getElementById("sortDirectionBtn").addEventListener("click", async () => {
    sortDirection = sortDirection === "asc" ? "desc" : "asc";
    document.getElementById("sortDirectionBtn").classList.toggle("active");
    await saveConfig();
    renderTable();
  });
document.getElementById("searchInput").addEventListener("input", () => {
  renderTable();
});
document.getElementById("searchInput").addEventListener("change", () => {
  saveConfig();
});
document.getElementById("searchField").addEventListener("change", async () => {
  await saveConfig();
  renderTable();
});
document.getElementById("sortField").addEventListener("change", async () => {
  await saveConfig();
  renderTable();
});


loadCat();
CSAP();
