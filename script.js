
const STORAGE_KEY = "wateeraPlan";

let plan = JSON.parse(localStorage.getItem(STORAGE_KEY)) || null;

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(plan));
}

function createPlan() {
  const subject = document.getElementById("subject").value.trim();
  const lessons = Number(document.getElementById("lessons").value);
  const days = Number(document.getElementById("days").value);

  if (!subject || lessons < 1 || days < 1 ||
      !Number.isInteger(lessons) || !Number.isInteger(days)) {
    alert("يرجى إدخال بيانات صحيحة.");
    return;
  }

  const tasks = Array.from({ length: lessons }, (_, i) => ({
    id: i + 1,
    title: `الدرس ${i + 1}`,
    day: Math.floor(i * days / lessons) + 1,
    completed: false
  }));

  plan = {
    subject,
    days,
    tasks,
    savedAt: new Date().toISOString()
  };

  saveData();
  renderPlan();
}

function renderPlan() {
  const content = document.getElementById("planContent");
  if (!content) return;

  if (!plan) {
    content.textContent = "لم يتم إنشاء خطة بعد.";
    updateProgress();
    return;
  }

  content.innerHTML = `<h3>${escapeHTML(plan.subject)}</h3>`;

  for (let day = 1; day <= plan.days; day++) {
    const section = document.createElement("div");
    section.innerHTML = `<h4>اليوم ${day}</h4>`;

    plan.tasks.filter(task => task.day === day).forEach(task => {
      const label = document.createElement("label");
      const checkbox = document.createElement("input");

      checkbox.type = "checkbox";
      checkbox.checked = task.completed;
      checkbox.addEventListener("change", () => {
        task.completed = checkbox.checked;
        saveData();
        renderPlan();
      });

      label.append(checkbox, document.createTextNode(" " + task.title));
      section.appendChild(label);
    });

    content.appendChild(section);
  }

  updateProgress();
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function updateProgress() {
  const tasks = plan?.tasks || [];
  const completed = tasks.filter(task => task.completed).length;
  const percent = tasks.length
    ? Math.round(completed / tasks.length * 100)
    : 0;

  document.getElementById("progress").textContent =
    `${percent}% من الإنجاز`;

  document.getElementById("plant").textContent =
    percent === 100 ? "🌳" :
    percent >= 60 ? "🌿" :
    percent >= 25 ? "🌱" : "🌰";

  document.getElementById("badges").textContent =
    percent === 100 ? "🏆 وسام الإنجاز الكامل" :
    percent >= 50 ? "🥈 وسام نصف الطريق" :
    percent > 0 ? "🥉 وسام البداية" :
    "ابدأ إنجاز مهامك لتحصل على الأوسمة!";
}

function rescuePlan() {
  if (!plan) {
    alert("أنشئ خطة أولًا.");
    return;
  }

  const remaining = plan.tasks.filter(task => !task.completed);
  if (!remaining.length) {
    alert("رائع! أنجزت جميع المهام.");
    return;
  }

  const newDays = Math.max(1, plan.days);
  remaining.forEach((task, index) => {
    task.day = Math.min(
      newDays,
      Math.floor(index * newDays / remaining.length) + 1
    );
  });

  saveData();
  renderPlan();
  alert("تمت إعادة توزيع المهام غير المكتملة!");
}

document.getElementById("createPlan")
  .addEventListener("click", createPlan);

document.getElementById("savePlan")
  .addEventListener("click", rescuePlan);

renderPlan();
