// ==================== DOM Elements ====================
const tableBody = document.querySelector("#productTable tbody");
const addBtn = document.getElementById("addBtn");
const modal = document.getElementById("modal");
const form = document.getElementById("productForm");
const modalTitle = document.getElementById("modalTitle");
const cancelBtn = document.getElementById("cancelBtn");
const searchInput = document.getElementById("search");

let editIndex = null;

// ==================== Helpers ====================
function daysBetween(date1, date2) {
  const diff = new Date(date2) - new Date(date1);
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

function expiryClass(expiry) {
  const today = new Date();
  const diff = daysBetween(today, expiry);
  if (diff < 0) return "expired";
  if (diff <= 30) return "soon";
  return "safe";
}

// ==================== Render ====================
function renderTable(products) {
  tableBody.innerHTML = "";
  products.forEach((p, i) => {
    const tr = document.createElement("tr");
    tr.className = expiryClass(p.expiry);

    tr.innerHTML = `
      <td>${p.name}</td>
      <td>${p.qty}</td>
      <td>${p.purchase}</td>
      <td>${p.expiry}</td>
      <td>${p.price}</td>
      <td>${p.supplier}</td>
      <td>
        <button class="editBtn" data-index="${i}">✏️ تعديل</button>
        <button class="deleteBtn" data-index="${i}">🗑️ حذف</button>
      </td>
    `;
    tableBody.appendChild(tr);
  });
}

// ==================== Fetch Products ====================
function loadProducts() {
  fetch("/get_products")
    .then((r) => r.json())
    .then((data) => renderTable(data));
}

// ==================== Add Product ====================
addBtn.onclick = () => {
  modalTitle.textContent = "إضافة منتج جديد";
  form.reset();
  editIndex = null;
  modal.classList.remove("hidden");
};

// ==================== Cancel ====================
cancelBtn.onclick = () => modal.classList.add("hidden");

// ==================== Save (Add/Edit) ====================
form.onsubmit = (e) => {
  e.preventDefault();
  const product = {
    name: document.getElementById("name").value,
    qty: document.getElementById("qty").value,
    purchase: document.getElementById("purchase").value,
    expiry: document.getElementById("expiry").value,
    price: document.getElementById("price").value,
    supplier: document.getElementById("supplier").value,
  };

  const url = editIndex === null ? "/add_product" : `/edit_product/${editIndex}`;
  const method = editIndex === null ? "POST" : "PUT";

  fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(product),
  }).then(() => {
    modal.classList.add("hidden");
    loadProducts();
  });
};

// ==================== Table Clicks ====================
tableBody.addEventListener("click", (e) => {
  if (e.target.classList.contains("editBtn")) {
    editIndex = e.target.dataset.index;
    fetch("/get_products")
      .then((r) => r.json())
      .then((data) => {
        const p = data[editIndex];
        modalTitle.textContent = "تعديل المنتج";
        document.getElementById("name").value = p.name;
        document.getElementById("qty").value = p.qty;
        document.getElementById("purchase").value = p.purchase;
        document.getElementById("expiry").value = p.expiry;
        document.getElementById("price").value = p.price;
        document.getElementById("supplier").value = p.supplier;
        modal.classList.remove("hidden");
      });
  }

  if (e.target.classList.contains("deleteBtn")) {
    const index = e.target.dataset.index;
    if (confirm("هل أنت متأكد من الحذف؟")) {
      fetch(`/delete_product/${index}`, { method: "DELETE" }).then(() =>
        loadProducts()
      );
    }
  }
});

// ==================== Search ====================
searchInput.addEventListener("input", () => {
  const term = searchInput.value.trim().toLowerCase();
  fetch("/get_products")
    .then((r) => r.json())
    .then((data) => {
      const filtered = data.filter(
        (p) =>
          p.name.toLowerCase().includes(term) ||
          p.supplier.toLowerCase().includes(term)
      );
      renderTable(filtered);
    });
});

// ==================== Init ====================
loadProducts();
