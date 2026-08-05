async function loadConfig() {
  try {
    const res = await fetch("/get_config");
    const config = await res.json();
    // console.log("config settings have been fatched loading ... \n", config);
    const toggleDark = document.getElementById("toggleDark");

    if (config.dark_mode) {
      document.body.classList.add("dark-mode");
      toggleDark.textContent = document.body.classList.contains("dark-mode")
        ? "Dark 🌙"
        : "Light ☀️";
      document.body.style.display = "block";
    } else {
      document.body.classList.remove("dark-mode");
      toggleDark.textContent = document.body.classList.contains("dark-mode")
        ? "Dark 🌙"
        : "Light ☀️";
      document.body.style.display = "block";
    }

    // attach listener for manual toggle (optional)
    toggleDark.addEventListener("click", async () => {
      document.body.classList.toggle("dark-mode");
      toggleDark.textContent = document.body.classList.contains("dark-mode")
        ? "Dark 🌙"
        : "Light ☀️";

      // send update back to Flask
      await fetch("/update_config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dark_mode: document.body.classList.contains("dark-mode"),
        }),
      });
    });
  } catch (err) {
    console.error("Failed to load config:", err);
  }
}
const currentPath = window.location.pathname;
document.querySelectorAll(".nav-btn").forEach((btn) => {
  if (btn.getAttribute("onclick")?.includes(currentPath)) {
    btn.classList.add("active");
  } else {
    btn.classList.remove("active");
  }
});

loadConfig();

document.querySelector(".navbar h1").addEventListener("click", () => {
  window.location.href = "/dashboard";
});
