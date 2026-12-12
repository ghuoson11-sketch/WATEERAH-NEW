
// =====================================
// وَتيرة | WATEERAH
// Supabase connection
// =====================================

const SUPABASE_URL = "https://mhfkuhlfbxumiinmwuvm.supabase.co";

// ضعي هنا Publishable Key الحالي نفسه الموجود في ملفك
const SUPABASE_KEY = "sb_publishable_iDNiTWkCTvuyH3kUs1SDrQ_0mRiIOSr";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// =====================================
// عناصر الصفحة
// =====================================

const authSection = document.getElementById("authSection");
const dashboard = document.getElementById("dashboard");
const authForm = document.getElementById("authForm");
const authMessage = document.getElementById("authMessage");
const authTitle = document.getElementById("authTitle");
const authDescription = document.getElementById("authDescription");
const authSubmit = document.getElementById("authSubmit");
const switchAuth = document.getElementById("switchAuth");
const switchLabel = document.getElementById("switchLabel");
const googleBtn = document.getElementById("googleBtn");
const planForm = document.getElementById("planForm");
const plansList = document.getElementById("plansList");
const planMessage = document.getElementById("planMessage");

let isSignup = false;
let currentUser = null;
let plans = [];

// =====================================
// رسائل آمنة
// =====================================

function showMessage(element, message, isError = false) {
  if (!element) return;

  element.textContent = message;
  element.style.color = isError ? "#c0392b" : "#167bc4";
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

function makeId() {
  return crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random()}`;
}

// =====================================
// ترتيب الدروس
// =====================================

function getLessonNumber(task) {
  const match = String(task.title).match(/(\d+)\s*$/);

  return match
    ? Number(match[1])
    : Number.MAX_SAFE_INTEGER;
}

function sortTasksByLessonNumber(tasks) {
  return [...tasks].sort((a, b) =>
    getLessonNumber(a) - getLessonNumber(b)
  );
}

// =====================================
// توزيع الدروس على الأيام
// =====================================

function distributeTasksInOrder(tasks, dayCount) {
  const safeDayCount = Math.max(1, dayCount);

  const days = Array.from(
    { length: safeDayCount },
    (_, index) => ({
      day: index + 1,
      tasks: []
    })
  );

  const baseCount = Math.floor(
    tasks.length / safeDayCount
  );

  const extra = tasks.length % safeDayCount;

  let taskIndex = 0;

  days.forEach((day, index) => {
    const count = baseCount + (index < extra ? 1 : 0);

    for (let i = 0; i < count; i++) {
      day.tasks.push(tasks[taskIndex]);
      taskIndex++;
    }
  });

  return days;
}

// =====================================
// معرفة هل الخطة مكتملة
// =====================================

function isPlanCompleted(plan) {
  const tasks = (plan.plan_data?.days || [])
    .flatMap(day => day.tasks || []);

  return tasks.length > 0 &&
    tasks.every(task =>
      task.completed === true ||
      task.completed === "true"
    );
}

// =====================================
// التبديل بين الدخول وإنشاء الحساب
// =====================================

switchAuth.addEventListener("click", () => {
  isSignup = !isSignup;

  authTitle.textContent = isSignup
    ? "إنشاء حساب جديد"
    : "أهلًا بك في وَتيرة";

  authDescription.textContent = isSignup
    ? "أنشئ حسابك وابدأ رحلتك الدراسية."
    : "سجّل دخولك وابدأ بتنظيم أهدافك.";

  authSubmit.textContent = isSignup
    ? "إنشاء الحساب"
    : "تسجيل الدخول";

  switchLabel.textContent = isSignup
    ? "لديك حساب بالفعل؟"
    : "ليس لديك حساب؟";

  switchAuth.textContent = isSignup
    ? "تسجيل الدخول"
    : "إنشاء حساب";

  showMessage(authMessage, "");
});

// =====================================
// تسجيل الدخول وإنشاء الحساب
// =====================================

authForm.addEventListener("submit", async event => {
  event.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  authSubmit.disabled = true;

  showMessage(authMessage, "جارٍ تنفيذ الطلب...");

  try {
    if (isSignup) {
      const { data, error } = await db.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo:
            window.location.origin + window.location.pathname
        }
      });

      if (error) throw error;

      if (data.session) {
        showMessage(authMessage, "تم إنشاء الحساب بنجاح!");
      } else {
        showMessage(
          authMessage,
          "تم إنشاء الحساب. تحقّق من بريدك الإلكتروني لتأكيده، ثم سجّل الدخول."
        );
      }
    } else {
      const { error } = await db.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      showMessage(authMessage, "تم تسجيل الدخول بنجاح!");
    }
  } catch (error) {
    showMessage(authMessage, error.message, true);
  } finally {
    authSubmit.disabled = false;
  }
});

// =====================================
// تسجيل الدخول باستخدام Google
// =====================================

googleBtn.addEventListener("click", async () => {
  showMessage(authMessage, "جارٍ الاتصال بـ Google...");

  try {
    const { error } = await db.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo:
          window.location.origin + window.location.pathname
      }
    });

    if (error) throw error;
  } catch (error) {
    showMessage(authMessage, error.message, true);
  }
});

// =====================================
// متابعة حالة المستخدم
// =====================================

db.auth.onAuthStateChange((event, session) => {
  setTimeout(() => {
    if (session?.user) {
      currentUser = session.user;
      showDashboard();
    } else {
      currentUser = null;
      plans = [];
      showAuth();
    }
  }, 0);
});

async function showDashboard() {
  authSection.hidden = true;
  dashboard.hidden = false;

  await loadPlans();
}

function showAuth() {
  authSection.hidden = false;
  dashboard.hidden = true;
}

// =====================================
// تسجيل الخروج
// =====================================

document.getElementById("logoutBtn")
  .addEventListener("click", async () => {
    const { error } = await db.auth.signOut();

    if (error) {
      alert(error.message);
    }
  });

// =====================================
// جلب الخطط
// =====================================

async function loadPlans() {
  if (!currentUser) return;

  const { data, error } = await db
    .from("plans")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false });

  if (error) {
    showMessage(planMessage, error.message, true);
    return;
  }

  // لا نعيد توزيع الخطط هنا حتى لا نلغي
  // التغييرات التي تنفذها ميزة أنقذ خطتي

  plans = data || [];

  renderPlans();
}

// =====================================
// إنشاء خطة دراسية
// =====================================

planForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (!currentUser) return;

  const title = document.getElementById("planTitle")
    .value.trim();

  const lessonCount = Number(
    document.getElementById("lessons").value
  );

  const dayCount = Number(
    document.getElementById("days").value
  );

  if (
    !title ||
    !Number.isInteger(lessonCount) ||
    !Number.isInteger(dayCount) ||
    lessonCount < 1 ||
    dayCount < 1 ||
    dayCount > 90
  ) {
    showMessage(
      planMessage,
      "تأكدي من إدخال البيانات بشكل صحيح.",
      true
    );
    return;
  }

  const tasks = Array.from(
    { length: lessonCount },
    (_, index) => ({
      id: makeId(),
      title: `الدرس ${index + 1}`,
      completed: false
    })
  );

  const days = distributeTasksInOrder(
    tasks,
    dayCount
  );

  showMessage(planMessage, "جارٍ حفظ خطتك...");

  const { error } = await db
    .from("plans")
    .insert({
      user_id: currentUser.id,
      title,
      plan_data: { days }
    });

  if (error) {
    showMessage(planMessage, error.message, true);
    return;
  }

  planForm.reset();

  showMessage(
    planMessage,
    "تم إنشاء خطتك وحفظها بنجاح! ✨"
  );

  await loadPlans();
});

// =====================================
// عرض الخطط والإنجازات والإحصائيات
// =====================================

function renderPlans() {
  plansList.innerHTML = "";

  const activePlans = plans.filter(
    plan => !isPlanCompleted(plan)
  );

  const completedPlans = plans.filter(
    plan => isPlanCompleted(plan)
  );

  // عرض الخطط غير المكتملة

  activePlans.forEach(plan => {
    const days = plan.plan_data?.days || [];

    let taskHTML = "";

    days.forEach(day => {
      const tasks = day.tasks || [];

      taskHTML += `
        <div class="day-group">
          <h4>اليوم ${day.day}</h4>

          ${tasks.map(task => `
            <label class="task-row">
              <input
                type="checkbox"
                data-plan="${escapeHTML(plan.id)}"
                data-task="${escapeHTML(task.id)}"
                ${task.completed ? "checked" : ""}
              >

              <span>${escapeHTML(task.title)}</span>
            </label>
          `).join("")}
        </div>
      `;
    });

    const planElement = document.createElement("article");

    planElement.className = "plan-item";

    planElement.innerHTML = `
      <h3>${escapeHTML(plan.title)}</h3>

      ${taskHTML}

      <div class="plan-actions">

        <button
          type="button"
          class="primary-btn rescue-btn"
          data-rescue="${escapeHTML(plan.id)}"
        >
          أنقذ خطتي ✨
        </button>

        <button
          type="button"
          class="edit-plan-btn"
          data-edit="${escapeHTML(plan.id)}"
        >
          تعديل الخطة ✏️
        </button>

        <button
          type="button"
          class="delete-plan-btn"
          data-delete="${escapeHTML(plan.id)}"
        >
          حذف الخطة 🗑️
        </button>

      </div>
    `;

    plansList.appendChild(planElement);
  });

  if (activePlans.length === 0) {
    plansList.innerHTML = `
      <p class="empty-plans">
        لا توجد خطط دراسية قيد التنفيذ حاليًا. ✨
      </p>
    `;
  }

  // عرض الخطط المكتملة

  let completedSection =
    document.getElementById("completedPlansList");

  if (!completedSection) {
    completedSection = document.createElement("div");
    completedSection.id = "completedPlansList";

    document
      .getElementById("achievementsSection")
      .appendChild(completedSection);
  }

  completedSection.innerHTML = `
    <h3>خططي المكتملة 🏆</h3>

    ${
      completedPlans.length
        ? completedPlans.map(plan => `
            <div class="completed-plan">
              <strong>${escapeHTML(plan.title)}</strong>
              <span>مكتملة 100% 🏆</span>
            </div>
          `).join("")
        : `<p>لم تكتمل أي خطة بعد، إنجازك القادم بانتظارك 🌱</p>`
    }
  `;

  // حساب الإحصائيات

  const allTasks = plans.flatMap(plan =>
    (plan.plan_data?.days || [])
      .flatMap(day => day.tasks || [])
  );

  const totalTasks = allTasks.length;

  const completedTasks = allTasks.filter(
    task =>
      task.completed === true ||
      task.completed === "true"
  ).length;

  const percentage = totalTasks
    ? Math.round(completedTasks / totalTasks * 100)
    : 0;

  document.getElementById("plansCount").textContent =
    activePlans.length;

  document.getElementById("completedCount").textContent =
    completedTasks;

  document.getElementById("progressPercent").textContent =
    `${percentage}%`;

  // نمو نبتة الإنجاز

  const plant = document.getElementById("plantLevel");
  const plantIcon = document.querySelector(".plant-icon");

  if (percentage === 100 && totalTasks > 0) {
    plant.textContent = "أصبحت نبتتك مزهرة! إنجاز رائع 🎉";
    plantIcon.textContent = "🌸";
  } else if (percentage >= 75) {
    plant.textContent = "اقتربت من هدفك! نبتتك مزدهرة 🌳";
    plantIcon.textContent = "🌳";
  } else if (percentage >= 50) {
    plant.textContent = "نبتتك تنمو بقوة! استمري 🌿";
    plantIcon.textContent = "🌿";
  } else if (percentage > 0) {
    plant.textContent = "نبتتك بدأت تنمو! 🌱";
    plantIcon.textContent = "🌱";
  } else {
    plant.textContent = "ابدئي إنجاز مهامك لتنمو نبتتك ✨";
    plantIcon.textContent = "🌰";
  }
}

// =====================================
// تحديث إنجاز المهام
// =====================================

plansList.addEventListener("change", async event => {
  const checkbox = event.target;

  if (!checkbox.matches('input[type="checkbox"]')) return;

  const plan = plans.find(
    item => item.id === checkbox.dataset.plan
  );

  if (!plan) return;

  const days = plan.plan_data?.days || [];

  const task = days
    .flatMap(day => day.tasks || [])
    .find(item => item.id === checkbox.dataset.task);

  if (!task) return;

  const previousValue = task.completed;

  task.completed = checkbox.checked;
  checkbox.disabled = true;

  const saved = await savePlan(plan);

  if (!saved) {
    task.completed = previousValue;
  }
});

// =====================================
// حفظ تحديث الخطة
// =====================================

async function savePlan(plan) {
  if (!currentUser) return false;

  const { error } = await db
    .from("plans")
    .update({
      plan_data: plan.plan_data,
      updated_at: new Date().toISOString()
    })
    .eq("id", plan.id)
    .eq("user_id", currentUser.id);

  if (error) {
    alert("تعذر حفظ التغيير: " + error.message);
    await loadPlans();
    return false;
  }

  await loadPlans();

  return true;
}

// =====================================
// أزرار الخطة: إنقاذ وتعديل وحذف
// =====================================

document.addEventListener("click", async event => {
  const target = event.target;

  if (!(target instanceof Element)) return;

  const rescueButton = target.closest("[data-rescue]");
  const deleteButton = target.closest("[data-delete]");
  const editButton = target.closest("[data-edit]");

  // ===================================
  // أنقذ خطتي
  // ===================================

  if (rescueButton) {
    event.preventDefault();

    const plan = plans.find(
      item => item.id === rescueButton.dataset.rescue
    );

    if (!plan) {
      alert("لم يتم العثور على الخطة.");
      return;
    }

    const days = plan.plan_data?.days || [];

    if (!days.length) {
      alert("لا توجد دروس لإعادة توزيعها.");
      return;
    }

    // تحديد أول يوم فيه درس غير مكتمل

    const firstRemainingIndex = days.findIndex(day =>
      (day.tasks || []).some(task =>
        task.completed !== true &&
        task.completed !== "true"
      )
    );

    if (firstRemainingIndex === -1) {
      alert("رائع! أنجزتِ جميع مهام هذه الخطة. 🎉");
      return;
    }

    // الاحتفاظ بالدروس المكتملة في أيامها

    const completedByDay = days.map(day =>
      (day.tasks || []).filter(task =>
        task.completed === true ||
        task.completed === "true"
      )
    );

    // جمع الدروس المتبقية

    const remainingTasks = sortTasksByLessonNumber(
      days.flatMap(day =>
        (day.tasks || []).filter(task =>
          task.completed !== true &&
          task.completed !== "true"
        )
      )
    );

    // الأيام المتبقية ابتداءً من أول يوم غير مكتمل

    const remainingDayCount =
      days.length - firstRemainingIndex;

    // توزيع الدروس المتبقية بالتساوي

    const redistributed = distributeTasksInOrder(
      remainingTasks,
      remainingDayCount
    );

    // بناء الأيام الجديدة مع الحفاظ على المكتمل

    const updatedDays = days.map((day, index) => {
      if (index < firstRemainingIndex) {
        return {
          ...day,
          tasks: completedByDay[index]
        };
      }

      const newTasks =
        redistributed[index - firstRemainingIndex].tasks;

      return {
        ...day,
        tasks: [
          ...completedByDay[index],
          ...newTasks
        ].sort((a, b) =>
          getLessonNumber(a) - getLessonNumber(b)
        )
      };
    });

    const previousPlanData = plan.plan_data;

    plan.plan_data = {
      ...plan.plan_data,
      days: updatedDays
    };

    rescueButton.disabled = true;

    const saved = await savePlan(plan);

    if (saved) {
      alert("تم إنقاذ خطتك وإعادة توزيع الدروس المتبقية! ✨");
    } else {
      plan.plan_data = previousPlanData;
      rescueButton.disabled = false;
    }

    return;
  }

  // ===================================
  // حذف خطة دراسية
  // ===================================

  if (deleteButton) {
    event.preventDefault();

    const planId = deleteButton.dataset.delete;

    const confirmed = confirm(
      "هل أنتِ متأكدة من حذف هذه الخطة؟ لا يمكن التراجع عن الحذف."
    );

    if (!confirmed) return;

    deleteButton.disabled = true;

    const { error } = await db
      .from("plans")
      .delete()
      .eq("id", planId)
      .eq("user_id", currentUser.id);

    if (error) {
      alert("تعذر حذف الخطة: " + error.message);
      deleteButton.disabled = false;
      return;
    }

    await loadPlans();

    return;
  }

  // ===================================
  // تعديل خطة دراسية
  // ===================================

  if (editButton) {
    event.preventDefault();

    const plan = plans.find(
      item => item.id === editButton.dataset.edit
    );

    if (!plan) return;

    const oldDays = plan.plan_data?.days || [];

    const allTasks = sortTasksByLessonNumber(
      oldDays.flatMap(day => day.tasks || [])
    );

    const newTitle = prompt(
      "اكتبي اسم الخطة:",
      plan.title
    );

    if (newTitle === null) return;

    if (!newTitle.trim()) {
      alert("اكتبي اسمًا للخطة.");
      return;
    }

    const lessonInput = prompt(
      "كم عدد الدروس؟",
      allTasks.length
    );

    if (lessonInput === null) return;

    const lessonCount = Number(lessonInput);

    const dayInput = prompt(
      "كم عدد أيام الخطة؟",
      oldDays.length
    );

    if (dayInput === null) return;

    const dayCount = Number(dayInput);

    if (
      !Number.isInteger(lessonCount) ||
      !Number.isInteger(dayCount) ||
      lessonCount < 1 ||
      dayCount < 1 ||
      dayCount > 90
    ) {
      alert("تأكدي من إدخال أعداد صحيحة، وعدد الأيام لا يتجاوز 90.");
      return;
    }

    const completedBeyondLimit = allTasks
      .slice(lessonCount)
      .some(task =>
        task.completed === true ||
        task.completed === "true"
      );

    if (completedBeyondLimit) {
      alert(
        "عدد الدروس أقل من المهام المكتملة. زيدي عدد الدروس للحفاظ على إنجازاتك."
      );
      return;
    }

    const updatedTasks = allTasks.slice(0, lessonCount);

    while (updatedTasks.length < lessonCount) {
      updatedTasks.push({
        id: makeId(),
        title: `الدرس ${updatedTasks.length + 1}`,
        completed: false
      });
    }

    updatedTasks.forEach((task, index) => {
      task.title = `الدرس ${index + 1}`;
    });

    const updatedDays = distributeTasksInOrder(
      updatedTasks,
      dayCount
    );

    editButton.disabled = true;

    const { error } = await db
      .from("plans")
      .update({
        title: newTitle.trim(),
        plan_data: { days: updatedDays },
        updated_at: new Date().toISOString()
      })
      .eq("id", plan.id)
      .eq("user_id", currentUser.id);

    if (error) {
      alert("تعذر تعديل الخطة: " + error.message);
      editButton.disabled = false;
      return;
    }

    alert("تم تعديل خطتك بنجاح! ✨");

    await loadPlans();
  }
});

// =====================================
// تشغيل التطبيق
// =====================================

(async function initializeApp() {
  try {
    const { data, error } = await db.auth.getSession();

    if (error) throw error;

    if (data.session?.user) {
      currentUser = data.session.user;
      await showDashboard();
    } else {
      showAuth();
    }
  } catch (error) {
    showMessage(authMessage, error.message, true);
    showAuth();
  }
})();
