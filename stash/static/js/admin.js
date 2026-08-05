let username;
let password;
let backupUsername;
let backupPassword;

const form = document.getElementById("form");
let inputUsername = document.getElementById("username");
let inputPassword = document.getElementById("password");
let inputBackupUsername = document.getElementById("busername");
let inputBackupPassword = document.getElementById("bpassword");

let inputNewUsername = document.getElementById("nusername");
let inputNewPassword = document.getElementById("npassword");
let inputNewBackupUsername = document.getElementById("nbusername");
let inputNewBackupPassword = document.getElementById("nbpassword");

let undoTimer = null;






// Navigation switching
document.querySelectorAll(".adminNav-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll(".section")
      .forEach((s) => s.classList.remove("active"));
    document
      .querySelectorAll(".adminNav-btn")
      .forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.section).classList.add("active");
  });
});

function changeInfo() {
  inputUsername.textContent = username;
  inputPassword.textContent = password;
  inputBackupUsername.textContent = backupUsername;
  inputBackupPassword.textContent = backupPassword;
}
async function loadconfig() {
  try {
    let response = await fetch("/get_config");
    let config = await response.json();
    if (config.username && config.password) {
      username = config.username;
      password = config.password;
      backupUsername = config.busername;
      backupPassword = config.bpassword;
      changeInfo();

        inputBackupUsername.textContent =
          inputBackupUsername.classList.contains("hidden") ? "-----" : backupUsername;
        inputBackupPassword.textContent =
        inputBackupPassword.classList.contains("hidden") ? "-----" : backupPassword;
      
      document.getElementById("BB").style.display = inputBackupUsername.classList.contains("hidden") ? "none" : "block";
      
      
    }
  } catch (error) {
console.error(error);
  }

  }

async function update_UPOB() {
  try {
    fetch("/update_config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username:
          inputNewUsername.value.toLowerCase().trim() === ""
            ? username
            : inputNewUsername.value.toLowerCase().trim(),
        password:
          inputNewPassword.value.toLowerCase().trim() === ""
            ? password
            : inputNewPassword.value.toLowerCase().trim(),
        busername:
          inputNewBackupUsername.value.toLowerCase().trim() === ""
            ? backupUsername
            : inputNewBackupUsername.value.toLowerCase().trim(),
        bpassword:
          inputNewBackupPassword.value.toLowerCase().trim() === ""
            ? backupPassword
            : inputNewBackupPassword.value.toLowerCase().trim(),
      }),
    });


    username = inputNewUsername.value.toLowerCase().trim() === "" ? username : inputNewUsername.value.toLowerCase().trim();
    password = inputNewPassword.value.toLowerCase().trim() === "" ? password : inputNewPassword.value.toLowerCase().trim();
    backupUsername = inputNewBackupUsername.value.toLowerCase().trim() === "" ? backupUsername : inputNewBackupUsername.value.toLowerCase().trim();
    backupPassword = inputNewBackupPassword.value.toLowerCase().trim() === "" ? backupPassword : inputNewBackupPassword.value.toLowerCase().trim();
    form.reset();
    changeInfo();
  } catch (error) {
    console.error(error);
  }
}



// Example dashboard data
window.addEventListener("DOMContentLoaded", async () => {
  const res = await fetch("/get_statistics"); // create route later
  const data = await res.json();
  document.getElementById("totalProducts").textContent = data.total || 0;
  document.getElementById("nearExpiry").textContent = data.near_expiry || 0;
  document.getElementById("lowStock").textContent = data.low_stock || 0;
  document.getElementById("todaySales").textContent = data.today_sales || 0;
});

const loginOverlay = document.getElementById("loginOverlay");
const loginBtn = document.getElementById("loginBtn");
const msg = document.getElementById("loginMessage");
const localmsg = JSON.parse(localStorage.getItem("pharmacyAdminAuth"));

// Simple example (replace with your real auth logic)
loginBtn.addEventListener("click", async () => {
  let user = document.getElementById("adminUsername").value;
  user = user.toLowerCase().trim();
  let pass = document.getElementById("adminPassword").value;
  pass = pass.toLowerCase().trim();

  // You can replace this with a fetch to your Flask /login API later
  if (user === username && pass === password) {
    msg.textContent = "✔️ Welcome, Admin!";
    loginOverlay.classList.add("hidden");
    localStorage.setItem(
      "pharmacyAdminAuth",
      JSON.stringify({ passing: true, times: 1 })
    );
  }
  if (user === backupUsername && pass === backupPassword) {
    msg.textContent = "✔️ backup code has been used";
    loginOverlay.classList.add("hidden");
  } else {
    msg.textContent = "Invalid credentials. Try again.";
  }
});

// Restore session on reload
window.addEventListener("DOMContentLoaded", () => {
  if (localmsg.passing === true && localmsg.times > 0) {
    loginOverlay.classList.add("hidden");
    localStorage.setItem(
      "pharmacyAdminAuth",
      JSON.stringify({ passing: true, times: localmsg.times })
    );
  }
});



function showToast(message) {
  const existingToast = document.querySelector(".undo-toast");
  if (existingToast) existingToast.remove();

  const toast = document.createElement("div");
  toast.className = "undo-toast";
  toast.innerHTML = `
    <span>${message}</span>
    <button id="undoBtn">Ok !</button>
  `;
  document.body.appendChild(toast);

  document.getElementById("undoBtn").addEventListener("click", () => {
    toast.style.animation = "fadeOut 2s ease ";
    setTimeout(() => {
      toast.remove();
    }, 1800);
  });

  // Auto-clear after 60 seconds
  undoTimer = setTimeout(() => {
    toast.style.animation = "fadeOut 2s ease ";

setTimeout(() => {
      toast.remove();
}, 1800);
  }, 10000);
}




document.addEventListener("keydown", (e) => {
  if (e.ctrlKey && e.altKey && (e.key === "s" || e.key === "S" ||e.key === "س")) {
    inputBackupUsername.classList.toggle("hidden");
    inputBackupUsername.textContent = inputBackupUsername.classList.contains("hidden") ? "-----" : backupUsername;
    inputBackupPassword.classList.toggle("hidden");
    inputBackupPassword.textContent = inputBackupPassword.classList.contains("hidden") ? "-----" : backupPassword;
          document.getElementById("BB").style.display =
      inputBackupUsername.classList.contains("hidden") ? "none" : "block";
    showToast(` Username : ${username} \n Password : ${ password } \n Backup Username : ${ backupUsername }\n Backup Password : ${ backupPassword } ` );


    

  }
});

loadconfig();


