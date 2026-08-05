import json, os, threading
import webview
from flask import Flask, jsonify, request, render_template

app = Flask(__name__)
DATA_FILE = "products.json"


# ---------- Helpers ----------
def load_data():
    if os.path.exists(DATA_FILE):
        with open(DATA_FILE, "r", encoding="utf-8") as f:
            try:
                return json.load(f)
            except json.JSONDecodeError:
                return []
    return []


def save_data(data):
    with open(DATA_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


# ---------- Routes ----------
@app.route("/")
def home():
    return render_template("index.html")


@app.route("/get_products")
def get_products():
    return jsonify(load_data())


@app.route("/add_product", methods=["POST"])
def add_product():
    new_item = request.json
    data = load_data()
    data.append(new_item)
    save_data(data)
    return jsonify({"message": "تمت الإضافة بنجاح"})


@app.route("/edit_product/<int:index>", methods=["PUT"])
def edit_product(index):
    updated_item = request.json
    data = load_data()
    if 0 <= index < len(data):
        data[index] = updated_item
        save_data(data)
        return jsonify({"message": "تم التعديل بنجاح"})
    return jsonify({"error": "فشل التعديل"}), 400


@app.route("/delete_product/<int:index>", methods=["DELETE"])
def delete_product(index):
    data = load_data()
    if 0 <= index < len(data):
        deleted = data.pop(index)
        save_data(data)
        return jsonify({"message": f"تم حذف {deleted['name']} بنجاح"})
    return jsonify({"error": "فشل الحذف"}), 400


# ---------- Run Flask + Window ----------
def start_flask():
    app.run(port=5000, debug=False)


if __name__ == "__main__":
    import time
    t = threading.Thread(target=start_flask)
    t.daemon = True
    t.start()

    # Wait a moment for Flask to start
    time.sleep(1)

    # Create window
    window = webview.create_window(
        "صيدلية نوار كريم",
        "http://127.0.0.1:5000",
        width=1200,
        height=800,
        resizable=True
    )

    # Function to maximize window after load
def maximize_on_start():
    try:
        # this only works after the window is ready
        window.resize(*window.get_screen_size())  # fill entire screen space
        window.move(0, 0)  # position at top-left corner
    except Exception as e:
        print("Error maximizing:", e)


    webview.start(maximize_on_start)










#pyinstaller --noconsole --add-data "templates;templates" --add-data "static;static" app.py
