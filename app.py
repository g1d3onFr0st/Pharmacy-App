import os, json
from flask import Flask, request , jsonify, render_template 
import threading
import webview  

app = Flask(__name__)
DATA_FOLDER = "data"



# APP ROUTERS 

@app.route("/")
def home():
    return render_template("layout.html")
@app.route("/dashboard")
def index():
    return render_template("dashboard.html")
@app.route("/inventory")
def inventory_page():
    return render_template("inventory.html")
@app.route("/help")
def help_pagerelod():
    return render_template("help.html")

# @app.route("/reports")
# def reports_page():
#     return render_template("reports.html")
# @app.route("/admin")
# def admin_Page():
#     return render_template("admin.html")

# @app.route("/settings")
# def settings_page():
#     return render_template("admin.html")







#CONFIG FUNCTIONS AND ROUTERS
def load_config():
    path = os.path.join(DATA_FOLDER, "config.json")
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)

@app.route("/get_config")
def get_config():
    return jsonify(load_config())

@app.route("/update_config", methods=["POST"])
def update_config():
    path = os.path.join(DATA_FOLDER, "config.json")

    # read the existing config file
    if os.path.exists(path):
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
    else:
        data = {}

    # merge in the new settings
    incoming = request.json
    data.update(incoming)

    # save updated config
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)

    return jsonify({"status": "ok", "updated": data})


# INVENTORY ROUTERS AND FUNCTIONS

# ----------- HELPERS -----------
def get_file_path(category):
    """Return the path to the JSON file for a given category."""
    return os.path.join(DATA_FOLDER, f"{category}.json")

def load_data(category):
    """Load all products for a given category."""
    path = get_file_path(category)
    if os.path.exists(path):
        with open(path, "r", encoding="utf-8") as f:
            try:
                return json.load(f)
            except json.JSONDecodeError:
                return []
    return []

def save_data(category, data):
    """Save the given list of products into its JSON file."""
    path = get_file_path(category)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


# ---------- API: Inventory ----------

@app.route("/get_products/<category>")
def get_products(category):
    """Return all products for a category."""
    return jsonify(load_data(category))

@app.route("/add_product/<category>", methods=["POST"])
def add_product(category):
    """Add a new product."""
    data = load_data(category)
    new_item = request.json
    data.append(new_item)
    save_data(category, data)
    return jsonify({"message": "Product added successfully"})

@app.route("/edit_product/<category>/<int:index>", methods=["PUT"])
def edit_product(category, index):
    """Edit an existing product by index."""
    data = load_data(category)
    if 0 <= index < len(data):
        data[index] = request.json
        save_data(category, data)
        return jsonify({"message": "Product updated successfully"})
    return jsonify({"error": "Invalid index"}), 404

@app.route("/delete_product/<category>/<int:index>", methods=["DELETE"])
def delete_product(category, index):
    """Delete a product by index."""
    data = load_data(category)
    if 0 <= index < len(data):
        del data[index]
        save_data(category, data)
        return jsonify({"message": "Product deleted successfully"})
    return jsonify({"error": "Invalid index"}), 404

@app.route("/sell_product/<category>/<int:index>", methods=["POST"])
def sell_product(category, index):
    """Decrease stock when a sale occurs."""
    data = load_data(category)
    if 0 <= index < len(data):
        product = data[index]
        payload = request.json
        unit_type = payload.get("unit_type")
        units_sold = int(payload.get("units_sold", 1))

        if unit_type == "box":
            product["stock_boxes"] = max(0, int(product["stock_boxes"]) - units_sold)
        elif unit_type == "strip":
            product["stock_strips"] = max(0, int(product["stock_strips"]) - units_sold)

        save_data(category, data)
        return jsonify({"message": "Sale recorded successfully"})
    return jsonify({"error": "Invalid index"}), 404
@app.route("/add_product/<category>/<int:index>", methods=["POST"])
def increase_product(category, index):
    """Increase stock when new units are added."""
    data = load_data(category)
    if 0 <= index < len(data):
        product = data[index]
        payload = request.json
        unit_type = payload.get("unit_type")
        units_added = int(payload.get("units_added", 1))

        if unit_type == "box":
            product["stock_boxes"] = int(product.get("stock_boxes", 0)) + units_added
        elif unit_type == "strip":
            product["stock_strips"] = int(product.get("stock_strips", 0)) + units_added

        save_data(category, data)
        return jsonify({"message": "Stock increased successfully"})
    return jsonify({"error": "Invalid index"}), 404

@app.route("/get_all_products")
def get_all_products():
    all_products = []
    data_folder = DATA_FOLDER  # wherever your JSON files are stored

    for filename in os.listdir(data_folder):
        if filename.endswith(".json") and filename not in ["config.json"]:
            path = os.path.join(data_folder, filename)
            category_name = os.path.splitext(filename)[0]  # filename without ".json"

            try:
                with open(path, "r", encoding="utf-8") as f:
                    products = json.load(f)

                # add category and real index for each product
                for i, product in enumerate(products):
                    product["real_index"] = i
                    product["cate_row"] = category_name  # make sure JS knows which file
                    all_products.append(product)

            except (json.JSONDecodeError, FileNotFoundError):
                continue  # skip corrupt or missing files safely

    return jsonify(all_products)


@app.route("/get_statistics")
def get_statistics():
    # Example placeholder logic
    stats = {
        "total": sum(len(json.load(open(os.path.join("data", f)))) 
        for f in os.listdir("data") if f.endswith(".json") and f not in ["config.json"])
    }
    return jsonify(stats)

def start_flask():
    app.run(port=5500, debug=True, use_reloader=False)
# start_flask()
if __name__ == "__main__":
    # Run Flask in background
    flask_thread = threading.Thread(target=start_flask)
    flask_thread.daemon = True
    flask_thread.start()

    # 🚀 Create window
    window = webview.create_window(
        title="Pharmacy App",
        url="http://127.0.0.1:5500/dashboard",
        width=1200,
        height=800,
        resizable=True,
        confirm_close=True,
        fullscreen=False  # ⚠️ keep False for normal frame
    )

    # Maximize window after creation
    def maximize():
        window.toggle_fullscreen()  # toggles to full screen
        window.toggle_fullscreen()  # back to normal size
        window.resize(1920, 1080)   # adjust as you like
        window.maximize()           # ✅ maximized with title bar

    webview.start(func=maximize)