const modal = document.getElementById("modals");
let products = [];
let expCount = 0
let lowStockCount = 0


let nearExpiryCount = 0
let expiredcount = 0


async function loadProducts() {
  try {
    const res = await fetch("/get_all_products");
    if (!res.ok) throw new Error("Failed to fetch all products");
      products = await res.json();
      renderTable("table expiry");
       renderTable("table quantity")
  } catch (err) {
    console.error("❌ Error loading all products:", err);
  }
}
loadProducts();
async function renderTable(type) {
    const res2 = await fetch("/get_statistics"); // create route later
  const data2 = await res2.json();

    if (type === "table expiry") {
        products.sort((a, b) => {
            // Handle expiry date separately (convert to timestamp)
            const dateA = a.expiry ? new Date(a.expiry).getTime() : Infinity;
            const dateB = b.expiry ? new Date(b.expiry).getTime() : Infinity;
            return dateA - dateB;
        });
        const tableBody = document.querySelector("#exp tbody");
        tableBody.innerHTML = "";
        let index = 1;
        // modalTitle.textContent = edit ? "Edit Product" : "Add Product";
        products.forEach((p) => {
            if (getExpiryClass(p.expiry, 2) <= 30 && p.expiry !== null && index < 4) {
                const tr = document.createElement("tr");
                tr.className = getExpiryClass(p.expiry);
                tr.innerHTML = `
              <td>${index++}</td>
              <td title="Manufacturer : ${p.manufacturer || "Unknown"}">${p.name
                    }</td>
              <td>${p.expiry}</td>
              <td>${getExpiryClass(p.expiry, 2)}</td> `;
                tableBody.appendChild(tr);
            }
            if (getExpiryClass(p.expiry, 2) <= 30 && p.expiry !== null) {
                expCount++
            }
            if (getExpiryClass(p.expiry, 2) <= 30 && getExpiryClass(p.expiry, 2) > 0 && p.expiry !== null) {
                nearExpiryCount++
            }
            if (getExpiryClass(p.expiry, 2) <= 0 && p.expiry !== null) {
                expiredcount++
            }
        
        });
        if (expCount > 3) {
            document.getElementById("vexp").style.display = "block";
        }
        if (expCount <= 3) {
            document.getElementById("vexp").style.display = "none";
        }
    }

    if (type === "model expiry") {
        products.sort((a, b) => {
            // Handle expiry date separately (convert to timestamp)
            const dateA = a.expiry ? new Date(a.expiry).getTime() : Infinity;
            const dateB = b.expiry ? new Date(b.expiry).getTime() : Infinity;
            return dateA - dateB;
        });
        document.querySelector("#modals ").innerHTML = `

      <div class="alert-box" style="

       " >
        <h2>⏰ Near Expiry</h2>
        <table id="exp">
          <thead>
            <tr><th>#</th><th>Product</th><th>Expiry</th><th>Days Left</th></tr>
          </thead>
          <tbody>

          </tbody>
        </table>
        <button class="view-all" onclick="closeModal()" type="button">Close</button>
      </div>
        `;
        const tableBody = document.querySelector("#modals table tbody");
        tableBody.innerHTML = "";
        let index = 1;
        products.forEach((p) => {
            if (getExpiryClass(p.expiry, 2) <= 30 && p.expiry !== null) {
                const tr = document.createElement("tr");
                tr.className = getExpiryClass(p.expiry);
                tr.innerHTML = `
              <td>${index++}</td>
              <td title="Manufacturer : ${p.manufacturer || "Unknown"}">${p.name
                    }</td>
              <td>${p.expiry}</td>
              <td>${getExpiryClass(p.expiry, 2)}</td> `;
                tableBody.appendChild(tr);
            }
        });
    }
    if (type === "table quantity") {
        products.sort((a, b) => {
            const qA = parseFloat(a.stock_boxes ?? a.stock_strips ?? 0);
            const qB = parseFloat(b.stock_boxes ?? b.stock_strips ?? 0);
            return qA - qB;
        })
        const tableBody = document.querySelector("#QuantityT tbody");
        tableBody.innerHTML = "";
        let index = 1;
        products.forEach((p) => {
            if ((testSS(p.stock_boxes, 2) || testSS(p.stock_strips, 2)) && index < 4) {
                const tr = document.createElement("tr");
                  tr.className = getQuantityDiff(p.stock_boxes, p.stock_strips);
                tr.innerHTML = `
                 <td>${index++}</td>
                 <td title="Manufacturer : ${p.manufacturer || "Unknown"}">${p.name}</td>
                 <td>${testSB(p.stock_boxes, p.unit)}</td> 
                 <td>${testSS(p.stock_strips)}</td>
                 `;
                tableBody.appendChild(tr);
            }
            if (testSS(p.stock_boxes, 2) || testSS(p.stock_strips, 2)) {
                lowStockCount++
            }
        });

        
        
        
        
        
        

        if (lowStockCount <= 3) {
            document.getElementById("vquantity").style.display = "none";
        }
        if (lowStockCount > 4) {
            document.getElementById("vquantity").style.display = "block";
        }
    }
    if (type === "model quantity") {
      

        products.sort((a, b) => {
            const qA = parseFloat(a.stock_boxes ?? a.stock_strips ?? 0);
            const qB = parseFloat(b.stock_boxes ?? b.stock_strips ?? 0);
            return qA - qB;
        })
        document.querySelector("#modals ").innerHTML = `

      <div class="alert-box" style="

       " >
        <h2>⏰ Near Expiry</h2>
        <table id="exp">
          <thead>
            <tr><th>#</th><th>Product</th><th>Quantity Left in Stock</th><th>Additional Quantity Units</th></tr>
          </thead>
          <tbody>

          </tbody>
        </table>
        <button class="view-all" onclick="closeModal()" type="button">Close</button>
      </div>
        `;
        const tableBody = document.querySelector("#modals table tbody");
        tableBody.innerHTML = "";
        let index = 1;
        products.forEach((p) => {
            if (testSS(p.stock_boxes, 2) || testSS(p.stock_strips, 2)) {
                const tr = document.createElement("tr");
                  tr.className = getQuantityDiff(p.stock_boxes, p.stock_strips);
                tr.innerHTML = `
                 <td>${index++}</td>
                 <td title="Manufacturer : ${p.manufacturer || "Unknown"}">${p.name}</td>
                 <td>${testSB(p.stock_boxes, p.unit)}</td> 
                 <td>${testSS(p.stock_strips)}</td>
                 `;
                tableBody.appendChild(tr);
            }
        });
    }
      document.getElementById("totalProducts").textContent = data2.total || 0;
  document.getElementById("expired").textContent = expiredcount;
  document.getElementById("nearExpiry").textContent = nearExpiryCount;
  document.getElementById("lowStock").textContent = lowStockCount;
}

function testSS(strips , i=1)  {
 if (i === 1) {
       if (strips === null ) return "-----"
       else if (strips <= 5 && strips !== null ) {
           return `${strips} Strips`
       }
       else return "-----"
    }
    if (i === 2) {
       if (strips === null ) return false
               else if (strips <= 5 && strips !== null ) {
           return true
       }
       else return false
    }
}
function testSB(box , unit) {
    if (box === null ) return "-----"
    else if (box <= 5 && box !== null ) {
        return `${box} ${unit}`
    }
    else return "-----"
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
}

function getQuantityDiff(num1 , num2) {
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

function openModal(type) {
  modal.classList.add("show");
    modal.classList.remove("hidden");

    if (type == "exp") {
        renderTable("model expiry");
    }
    if (type == "quantity") {
        renderTable("model quantity");
    }
}
function closeModal() {
  modal.classList.remove("show");
  setTimeout(() => modal.classList.add("hidden"), 200);
}

