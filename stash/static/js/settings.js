const langSelect = document.getElementById("langSelect");
const themeSelect = document.getElementById("themeSelect");

langSelect.addEventListener("change", () => {
  localStorage.setItem("lang", langSelect.value);
  alert(`Language set to ${langSelect.value}`);
});

themeSelect.addEventListener("change", () => {
  document.body.classList.toggle("dark", themeSelect.value === "dark");
  localStorage.setItem("theme", themeSelect.value);
});
