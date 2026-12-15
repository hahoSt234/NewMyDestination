// أدوات مشتركة لكل صفحات "وجهتي"
// كل البيانات محفوظة في localStorage (لا يوجد سيرفر بعد)

const DEFAULT_EVENTS = [
  {
    type: "تاريخي",
    city: "الرياض",
    image: "dr.jpeg",
    title: "جولة في الدرعية التاريخية",
    description:
      "جولة بين بيوت الطين في حي الطريف، مهد الدولة السعودية الأولى، مع زيارة المتاحف والمواقع التراثية.",
    detailsPage: "daraya.html",
    ticketPrice: 150,
    location: "حي الطريف، الدرعية التاريخية",
    seatsAvailable: 50,
  },
  {
    type: "ثقافي",
    city: "الظهران",
    image: "th.jpg",
    title: "تجربة إثراء الثقافية",
    description:
      "يوم في مركز الملك عبدالعزيز الثقافي العالمي: المعارض والمتحف والمكتبة وورش العمل.",
    detailsPage: "ethra.html",
    ticketPrice: 75,
    location: "مركز الملك عبدالعزيز الثقافي العالمي (إثراء)، الظهران",
    seatsAvailable: 50,
  },
  {
    type: "ترفيهي",
    city: "العلا",
    image: "al.jpg",
    title: "مغامرات العلا الصحراوية",
    description:
      "منطاد فوق الصخور، سفاري في الصحراء، زيارة المواقع الأثرية، ومخيم تحت النجوم.",
    detailsPage: "alola.html",
    ticketPrice: 350,
    location: "محافظة العلا، المنطقة التاريخية",
    seatsAvailable: 50,
  },
  {
    type: "ترفيهي",
    city: "الرياض",
    image: "tr.jpg",
    title: "موسم الرياض - عالم من الترفيه",
    description:
      "عروض عالمية وحفلات ومهرجانات طعام وألعاب للعائلة في بوليفارد رياض سيتي.",
    detailsPage: "Entertainment games.html",
    ticketPrice: 120,
    location: "بوليفارد رياض سيتي، الرياض",
    seatsAvailable: 50,
  },
];

const CITIES = ["الرياض", "جدة", "الدمام", "مكة", "المدينة", "الظهران", "العلا"];

// ---------- أمان النصوص ----------
// يمنع تنفيذ أي كود يكتبه المستخدم داخل الصفحة
function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ---------- التخزين ----------
function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    alert("المساحة المتاحة في المتصفح امتلأت. جرّب صورة أصغر أو احذف فعاليات قديمة.");
    return false;
  }
}

// ---------- المستخدم ----------
function currentUser() {
  return readJSON("loggedInUser", null);
}

// role: "user" أو "organizer" أو بدون (أي مستخدم مسجّل)
function requireLogin(role) {
  const user = currentUser();
  if (!user || (role && user.role !== role)) {
    window.location.replace(role === "organizer" ? "loginOrganizer.html" : "login.html");
    return null;
  }
  return user;
}

function logout() {
  localStorage.removeItem("loggedInUser");
  window.location.href = "index.html";
}

// ---------- الفعاليات ----------
// فعاليات المنظمين: city = المدينة، location = العنوان التفصيلي
function getCustomEvents() {
  return readJSON("events", []);
}

function getAllEvents() {
  const defaults = DEFAULT_EVENTS.map((e) => ({ ...e, isDefault: true }));
  const custom = getCustomEvents().map((e) => ({
    ...e,
    type: e.type || "متنوعة",
    city: e.city || e.location || "أخرى",
    ticketPrice: Number(e.ticketPrice) || 0,
    seatsAvailable: Number(e.seatsAvailable) || 0,
    image: e.image || "dr.jpeg",
    isDefault: false,
  }));
  return [...defaults, ...custom];
}

function findEvent(title) {
  return getAllEvents().find((e) => e.title === title) || null;
}

function detailsUrl(event) {
  return event.isDefault
    ? encodeURI(event.detailsPage)
    : `eventDetails.html?title=${encodeURIComponent(event.title)}`;
}

// كل فعالية منظّم لها id ثابت ومالك (بريد المنظّم)
function ensureEventIds() {
  const events = getCustomEvents();
  let changed = false;
  events.forEach((e) => {
    if (!e.id) {
      e.id = e.index && typeof e.index === "string" ? e.index : newId();
      changed = true;
    }
  });
  if (changed) writeJSON("events", events);
  return events;
}

function newId() {
  return (Date.now().toString(36) + Math.random().toString(36).slice(2, 7)).toUpperCase();
}

// فعاليات المنظّم الحالي (الفعاليات القديمة بدون مالك تظهر لكل المنظمين)
function myEvents() {
  const user = currentUser();
  return ensureEventIds().filter((e) => !e.organizer || (user && e.organizer === user.email));
}

function ticketsFor(title) {
  return readJSON("myTickets", []).filter((t) => t.eventTitle === title);
}

function averageRating(title) {
  const prefix = `rating_${title}_`;
  const values = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k.startsWith(prefix)) values.push(Number(localStorage.getItem(k)) || 0);
  }
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}

// ---------- المقاعد (مفتاح واحد لكل فعالية) ----------
function seatsKey(title) {
  return `event_${title}_seats`;
}

function getSeats(title) {
  const stored = localStorage.getItem(seatsKey(title));
  if (stored !== null) return parseInt(stored, 10) || 0;
  const ev = findEvent(title);
  return ev ? ev.seatsAvailable : 0;
}

function setSeats(title, n) {
  localStorage.setItem(seatsKey(title), String(Math.max(0, n)));
}

// ---------- التعليقات والتقييم (مفتاح واحد يقرأه المستخدم والمنظم) ----------
function commentsKey(title) {
  return `comments_${title}`;
}

function getComments(title) {
  return readJSON(commentsKey(title), []);
}

function addCommentFor(title, text) {
  const user = currentUser();
  const list = getComments(title);
  list.push({ text, author: user ? user.fullName : "زائر", date: new Date().toISOString() });
  writeJSON(commentsKey(title), list);
  return list;
}

function removeComment(title, index) {
  const list = getComments(title);
  list.splice(index, 1);
  writeJSON(commentsKey(title), list);
}

function ratingKey(title) {
  const user = currentUser();
  return `rating_${title}_${user ? user.email : "guest"}`;
}

// ---------- التذاكر (كل تذكرة مربوطة بصاحبها) ----------
function getMyTickets() {
  const user = currentUser();
  if (!user) return [];
  return readJSON("myTickets", []).filter((t) => t.owner === user.email);
}

// ---------- أشكال مشتركة ----------
// العدد مع المعدود بالعربي: ١ مقعد واحد، ٢ مقعدان، ٣-١٠ مقاعد، ١١+ مقعد
const WORDS = {
  seat: ["مقعد واحد", "مقعدان", "مقاعد", "مقعد"],
  ticket: ["تذكرة واحدة", "تذكرتان", "تذاكر", "تذكرة"],
  event: ["فعالية واحدة", "فعاليتان", "فعاليات", "فعالية"],
  comment: ["تعليق واحد", "تعليقان", "تعليقات", "تعليق"],
};

function countLabel(n, word) {
  const [one, two, few, many] = WORDS[word];
  if (n === 1) return one;
  if (n === 2) return two;
  return `${n.toLocaleString("ar-SA")} ${n >= 3 && n <= 10 ? few : many}`;
}

function formatRating(r) {
  return r.toLocaleString("ar-SA", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function formatPrice(n) {
  return `${Number(n).toLocaleString("ar-SA")} ريال`;
}

function formatDate(iso) {
  if (!iso) return "غير محدد";
  return new Date(iso).toLocaleDateString("ar-SA", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

// شريط التنقل العلوي: يُرسم في أي عنصر <nav data-site-nav>
function renderSiteNav() {
  const nav = document.querySelector("[data-site-nav]");
  if (!nav) return;
  const user = currentUser();
  const here = decodeURIComponent(location.pathname.split("/").pop() || "index.html");
  const links =
    user && user.role === "organizer"
      ? [
          ["dashboardorganizer.html", "لوحة التحكم"],
          ["eventlist.html", "فعالياتي"],
          ["part.html", "الحجوزات"],
          ["chart.html", "الإحصائيات"],
          ["profile.html", "حسابي"],
        ]
      : [
          ["home.html", "الفعاليات"],
          ["clender.html", "التقويم"],
          ["myTicket.html", "تذاكري"],
          ["profile.html", "حسابي"],
        ];
  nav.innerHTML = `
    <a class="brand" href="${user && user.role === "organizer" ? "dashboardorganizer.html" : "home.html"}">وجهتي</a>
    <div class="nav-links">
      ${links
        .map(
          ([href, label]) =>
            `<a href="${href}"${href === here ? ' aria-current="page"' : ""}>${label}</a>`
        )
        .join("")}
    </div>`;
}

document.addEventListener("DOMContentLoaded", renderSiteNav);
