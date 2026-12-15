// صفحة تفاصيل الفعالية: تُستخدم لصفحات الوجهات الأربع ولفعاليات المنظمين
// الاستخدام: renderEventPage(event, { gallery, longDescription, mapQuery })

function renderEventPage(event, extra = {}) {
  const root = document.getElementById("eventPage");
  if (!event) {
    root.innerHTML = `
      <div class="empty" style="margin-top:3rem">
        <h3>ما لقينا هذي الفعالية</h3>
        <p>يمكن انحذفت أو الرابط ناقص.</p>
        <a class="btn" href="home.html">ارجع للفعاليات</a>
      </div>`;
    return;
  }

  document.title = `${event.title} - وجهتي`;
  const gallery = (extra.gallery && extra.gallery.length ? extra.gallery : [event.image]).slice(0, 3);
  const seats = getSeats(event.title);
  const mapQuery = extra.mapQuery || event.location || event.city;
  const desc = extra.longDescription || event.description;
  const user = currentUser();
  const backHref = user && user.role === "organizer" ? "eventlist.html" : "home.html";

  root.innerHTML = `
    <a class="back-link" href="${backHref}">رجوع</a>
    <div class="ev-gallery ev-gallery--${gallery.length}">
      ${gallery.map((src, i) => `<img src="${escapeHtml(src)}" alt="${i === 0 ? escapeHtml(event.title) : ""}" />`).join("")}
    </div>

    <div class="ev-layout">
      <article class="ev-main">
        <span class="ev-type">${escapeHtml(event.type)} · ${escapeHtml(event.city)}</span>
        <h1 class="ev-title">${escapeHtml(event.title)}</h1>
        <div class="ev-tools">
          <button type="button" class="btn btn--ghost" id="likeBtn" aria-pressed="false">🤍 أعجبني</button>
          <button type="button" class="btn btn--ghost" id="shareBtn">نسخ الرابط</button>
          <span class="ev-toast" id="toast" role="status"></span>
        </div>
        <p class="ev-desc">${escapeHtml(desc)}</p>

        <dl class="ev-facts">
          <div><dt>المكان</dt><dd>${escapeHtml(event.location)}</dd></div>
          ${event.startDate ? `<div><dt>يبدأ</dt><dd>${formatDate(event.startDate)}</dd></div>` : ""}
          ${event.endDate ? `<div><dt>ينتهي</dt><dd>${formatDate(event.endDate)}</dd></div>` : ""}
        </dl>

        <div class="ev-map">
          <iframe title="خريطة الموقع" loading="lazy" referrerpolicy="no-referrer-when-downgrade"
            src="https://www.google.com/maps?q=${encodeURIComponent(mapQuery)}&hl=ar&z=14&output=embed"></iframe>
        </div>

        <section class="ev-section">
          <h2>قيّم الفعالية</h2>
          <div class="stars" id="stars" role="radiogroup" aria-label="التقييم من ٥">
            ${[1, 2, 3, 4, 5]
              .map((n) => `<button type="button" class="star" data-value="${n}" role="radio" aria-checked="false" aria-label="${n.toLocaleString("ar-SA")} من ٥">★</button>`)
              .join("")}
          </div>
          <p class="muted" id="ratingText">ما قيّمت بعد.</p>
        </section>

        <section class="ev-section">
          <h2>التعليقات</h2>
          <ul class="comments" id="comments"></ul>
          <form id="commentForm" class="comment-form">
            <label class="visually-hidden" for="commentInput">تعليقك</label>
            <textarea id="commentInput" rows="3" placeholder="شاركنا تجربتك"></textarea>
            <button class="btn btn--dark" type="submit">أضف التعليق</button>
          </form>
        </section>
      </article>

      <aside class="ev-buy panel">
        <div class="price">${Number(event.ticketPrice).toLocaleString("ar-SA")} <small>ريال للتذكرة</small></div>
        <p class="muted">تنضاف ضريبة القيمة المضافة ١٥٪ عند الدفع.</p>
        <p class="seats ${seats <= 0 ? "seats--out" : ""}">
          ${seats > 0 ? `باقي ${countLabel(seats, "seat")}` : "نفدت التذاكر"}
        </p>
        <a class="btn btn--block" href="pay.html?title=${encodeURIComponent(event.title)}"
          ${seats <= 0 ? 'aria-disabled="true" tabindex="-1"' : ""}>احجز تذكرتك</a>
      </aside>
    </div>`;

  wireEventPage(event);
}

function wireEventPage(event) {
  const title = event.title;
  const toast = document.getElementById("toast");
  const say = (msg) => {
    toast.textContent = msg;
    clearTimeout(say.t);
    say.t = setTimeout(() => (toast.textContent = ""), 2500);
  };

  // الإعجاب = المفضلة (تظهر في الملف الشخصي)
  const likeBtn = document.getElementById("likeBtn");
  const paintLike = () => {
    const on = readJSON("favoriteTickets", []).some((f) => f.name === title);
    likeBtn.textContent = on ? "❤️ في المفضلة" : "🤍 أعجبني";
    likeBtn.setAttribute("aria-pressed", on);
  };
  likeBtn.addEventListener("click", () => {
    const favs = readJSON("favoriteTickets", []);
    const i = favs.findIndex((f) => f.name === title);
    if (i < 0) favs.push({ name: title, image: event.image, page: location.pathname.split("/").pop() + location.search });
    else favs.splice(i, 1);
    writeJSON("favoriteTickets", favs);
    paintLike();
    say(i < 0 ? "انضافت للمفضلة" : "انشالت من المفضلة");
  });
  paintLike();

  document.getElementById("shareBtn").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      say("نسخنا الرابط");
    } catch {
      say("ما قدرنا ننسخ الرابط");
    }
  });

  // التقييم: تقييم واحد لكل مستخدم، يقدر يغيّره
  const stars = document.querySelectorAll("#stars .star");
  const paintStars = (v) => {
    stars.forEach((s) => {
      const on = Number(s.dataset.value) <= v;
      s.classList.toggle("is-on", on);
      s.setAttribute("aria-checked", Number(s.dataset.value) === v);
    });
    document.getElementById("ratingText").textContent = v ? `تقييمك: ${v.toLocaleString("ar-SA")} من ٥` : "ما قيّمت بعد.";
  };
  stars.forEach((s) =>
    s.addEventListener("click", () => {
      const v = Number(s.dataset.value);
      localStorage.setItem(ratingKey(title), v);
      paintStars(v);
      say("شكراً على تقييمك");
    })
  );
  paintStars(Number(localStorage.getItem(ratingKey(title))) || 0);

  // التعليقات
  const list = document.getElementById("comments");
  const paintComments = () => {
    const items = getComments(title);
    list.innerHTML = items.length
      ? items
          .map(
            (c) => `<li><strong>${escapeHtml(c.author || "زائر")}</strong>
              <span class="muted">${formatDate(c.date)}</span>
              <p>${escapeHtml(c.text)}</p></li>`
          )
          .join("")
      : `<li class="muted">ما فيه تعليقات للحين. كن أول من يكتب.</li>`;
  };
  document.getElementById("commentForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("commentInput");
    const text = input.value.trim();
    if (!text) {
      input.focus();
      return;
    }
    addCommentFor(title, text);
    input.value = "";
    paintComments();
  });
  paintComments();
}
