new Chart(document.getElementById("salesChart"), {
  type: "bar",
  data: {
    labels: ["Antibiotics", "Painkillers", "Vitamins", "Syrups"],
    datasets: [{ label: "Sales", data: [12, 9, 6, 5], backgroundColor: "#2563eb" }]
  },
  options: { responsive: true }
});
