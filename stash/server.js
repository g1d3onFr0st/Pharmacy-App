const express = require("express");
const fs = require("fs");
const path = require("path");
const bodyParser = require("body-parser");

const app = express();
const DATA_FOLDER = path.join(__dirname, "data");

// Middleware
app.use(bodyParser.json());
app.use(express.static("templates"));

// ========= PAGE ROUTES =========
app.get("/", (req, res) =>{
    res.sendFile(path.join(__dirname, "templates", "layout.html"));
});

app.get("/dashboard", (req, res) => {
    res.sendFile(path.join(__dirname, "templates", "dashboard.html"));
});

app.get("/inventory", (req, res) => {
    res.sendFile(path.join(__dirname, "templates", "inventory.html"));
});

app.get("/help", (req, res) => {
    res.sendFile(path.join(__dirname, "templates", "help.html"));
});

// ==========================================
//  CONFIG FUNCTIONS
// ==========================================

function loadConfig() {
    const file = path.join(DATA_FOLDER, "config.json");
    const raw = fs.readFileSync(file, "utf-8");
    return JSON.parse(raw);
}

app.get("/get_config", (req, res) => {
    res.json(loadConfig());
});

app.post("/update_config", (req, res) => {
    const file = path.join(DATA_FOLDER, "config.json");
    let data = {};

    if (fs.existsSync(file)) {
        data = JSON.parse(fs.readFileSync(file, "utf-8"));
    }

    const incoming = req.body;
    const updated = { ...data, ...incoming };

    fs.writeFileSync(file, JSON.stringify(updated, null, 2), "utf-8");

    res.json({ status: "ok", updated });
});

// ==========================================
//  INVENTORY HELPERS
// ==========================================

function filePath(category) {
    return path.join(DATA_FOLDER, `${category}.json`);
}

function loadData(category) {
    const file = filePath(category);

    if (!fs.existsSync(file)) return [];

    try {
        return JSON.parse(fs.readFileSync(file, "utf-8"));
    } catch (err) {
        return [];
    }
}

function saveData(category, data) {
    const file = filePath(category);
    fs.writeFileSync(file, JSON.stringify(data, null, 2), "utf-8");
}

// ==========================================
//  INVENTORY ROUTES
// ==========================================

app.get("/get_products/:category", (req, res) => {
    res.json(loadData(req.params.category));
});

app.post("/add_product/:category", (req, res) => {
    const category = req.params.category;
    const data = loadData(category);

    data.push(req.body);
    saveData(category, data);

    res.json({ message: "Product added successfully" });
});

app.put("/edit_product/:category/:index", (req, res) => {
    const { category, index } = req.params;
    const data = loadData(category);

    if (index < 0 || index >= data.length) {
        return res.status(404).json({ error: "Invalid index" });
    }

    data[index] = req.body;
    saveData(category, data);

    res.json({ message: "Product updated successfully" });
});

app.delete("/delete_product/:category/:index", (req, res) => {
    const { category, index } = req.params;
    const data = loadData(category);

    if (index < 0 || index >= data.length) {
        return res.status(404).json({ error: "Invalid index" });
    }

    data.splice(index, 1);
    saveData(category, data);

    res.json({ message: "Product deleted successfully" });
});

// -------- SELL PRODUCT --------
app.post("/sell_product/:category/:index", (req, res) => {
    const { category, index } = req.params;
    const data = loadData(category);

    if (index < 0 || index >= data.length) {
        return res.status(404).json({ error: "Invalid index" });
    }

    const product = data[index];
    const { unit_type, units_sold } = req.body;

    const count = parseInt(units_sold) || 1;

    if (unit_type === "box") {
        product.stock_boxes = Math.max(0, parseInt(product.stock_boxes) - count);
    } else if (unit_type === "strip") {
        product.stock_strips = Math.max(0, parseInt(product.stock_strips) - count);
    }

    saveData(category, data);
    res.json({ message: "Sale recorded successfully" });
});

// -------- INCREASE PRODUCT --------
app.post("/add_product/:category/:index", (req, res) => {
    const { category, index } = req.params;
    const data = loadData(category);

    if (index < 0 || index >= data.length) {
        return res.status(404).json({ error: "Invalid index" });
    }

    const product = data[index];
    const { unit_type, units_added } = req.body;
    const count = parseInt(units_added) || 1;

    if (unit_type === "box") {
        product.stock_boxes = parseInt(product.stock_boxes) + count;
    } else if (unit_type === "strip") {
        product.stock_strips = parseInt(product.stock_strips) + count;
    }

    saveData(category, data);
    res.json({ message: "Stock increased successfully" });
});

// -------- ALL PRODUCTS --------
app.get("/get_all_products", (req, res) => {
    const all = [];

    fs.readdirSync(DATA_FOLDER).forEach(file => {
        if (file.endsWith(".json") && file !== "config.json") {
            const category = file.replace(".json", "");
            try {
                const data = JSON.parse(fs.readFileSync(path.join(DATA_FOLDER, file)));
                data.forEach((p, i) => {
                    p.real_index = i;
                    p.cate_row = category;
                    all.push(p);
                });
            } catch {}
        }
    });

    res.json(all);
});

// -------- STATISTICS --------
app.get("/get_statistics", (req, res) => {
    let total = 0;

    fs.readdirSync(DATA_FOLDER).forEach(file => {
        if (file.endsWith(".json") && file !== "config.json") {
            const arr = JSON.parse(fs.readFileSync(path.join(DATA_FOLDER, file)));
            total += arr.length;
        }
    });

    res.json({ total });
});

// ==========================================
//  START SERVER
// ==========================================
app.listen(5500, () => {
    console.log("Node.js server running at http://127.0.0.1:5500");
});
