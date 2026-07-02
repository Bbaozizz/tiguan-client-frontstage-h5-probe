const app = document.querySelector("#app");

const EQUIPMENT_IMAGES = {
  "弹力带": "resistance-band.png",
  "瑜伽垫": "yoga-mat.png",
  "哑铃": "dumbbell.png",
  "杠铃": "barbell.png",
  "椅子": "chair.png",
  "毛巾": "towel.png"
};

init();

async function init() {
  try {
    const response = await fetch("./published.json", { cache: "no-store" });
    if (!response.ok) throw new Error("published.json not found");
    const card = await response.json();
    document.title = card.home_entry?.title || card.assignment_title || "家庭作业";
    app.innerHTML = renderCardDemo(card);
    bindInteractions();
  } catch (error) {
    app.innerHTML = `
      <section class="state-panel">
        <h1>页面暂时打不开</h1>
        <p>请回到微信联系包哥确认最新作业。</p>
      </section>
    `;
  }
}

function renderCardDemo(card) {
  const exercises = getVisibleExerciseItems(card);
  const preparationItems = getPreparationItems(card);

  return `
    ${renderHomeEntry(card)}

    <section class="card-demo-stage" id="training-cards" aria-label="家庭作业卡片 Demo">
      <div class="card-specimen">
        ${renderPrepCard(card, preparationItems, exercises.length)}
      </div>

      ${exercises.map((action, index) => `
        <div class="card-specimen" id="action-card-${index + 1}">
          ${renderActionCard(action, index, exercises.length)}
        </div>
      `).join("")}

      <div class="card-specimen">
        ${renderFeedbackCard(card)}
      </div>
    </section>

    <footer class="demo-footer">
      本页只使用 synthetic 数据。暂停动作不进入客户视角。
    </footer>
  `;
}

function renderHomeEntry(card) {
  const entry = card.home_entry || {};
  const title = entry.title || card.progress?.target || card.current_focus || "本次家庭作业";
  const illustration = entry.illustration || {
    src: "./media/micro-illustrations/home-hat-only-token.png",
    alt: "帽子的手绘标志"
  };

  return `
    <section class="home-entry" id="home-entry" data-card-export="home" aria-label="训练计划首页">
      <div class="home-entry-inner">
        <div class="home-entry-illustration" aria-label="${escapeAttribute(illustration.alt || "首页插图")}">
          <img src="${escapeAttribute(illustration.src)}" alt="${escapeAttribute(illustration.alt || "首页插图")}" loading="eager" decoding="async">
        </div>

        <div class="home-entry-copy">
          ${renderHomeTitle(title, entry.title_lines)}
          <a class="home-entry-cta" href="#prep-card">点击开始这次训练计划</a>
        </div>
      </div>
    </section>
  `;
}

function renderPrepCard(card, items, exerciseCount) {
  const entry = card.home_entry || {};
  const visibleItems = items.length ? items : ["不需要额外准备"];
  const title = visibleItems.length === 2 ? "先拿好这两样" : "先拿好这几样";
  const meta = entry.meta || `${exerciseCount} 个动作｜${card.estimated_duration || "按体感完成"}`;
  const actionHref = exerciseCount > 0 ? "#action-card-1" : "#training-cards";

  return `
    <article class="homework-card prep-card" id="prep-card" data-card-export="prep" aria-label="开始前准备">
      <div class="prep-copy">
        <p class="prep-kicker">开始前</p>
        <h2>${escapeHtml(title)}</h2>
        <p class="prep-meta-line">${escapeHtml(formatPrepMetaLine(meta))}</p>

        <ul class="prep-list" aria-label="准备物清单">
          ${visibleItems.map((item) => renderPrepEquipmentItem(item)).join("")}
        </ul>
      </div>

      <a class="prep-cta" href="${escapeAttribute(actionHref)}">开整</a>
    </article>
  `;
}

function renderPrepEquipmentItem(item) {
  const imageSrc = getEquipmentImageSrc(item);
  if (!imageSrc) {
    return `<li class="prep-item"><span>${escapeHtml(item)}</span></li>`;
  }

  return `
    <li class="prep-item prep-item-with-image">
      <span class="prep-equipment-image">
        <img src="${escapeAttribute(imageSrc)}" alt="" loading="eager" decoding="async" onerror="this.closest('.prep-equipment-image')?.remove()">
      </span>
      <span>${escapeHtml(item)}</span>
    </li>
  `;
}

function getEquipmentImageSrc(item) {
  const fileName = EQUIPMENT_IMAGES[String(item || "").trim()];
  return fileName ? `./media/equipment-images/${fileName}` : "";
}

function renderHomeTitle(title, titleLines = []) {
  const lines = Array.isArray(titleLines) && titleLines.length
    ? titleLines
    : splitHomeTitle(title);

  if (!lines.length) {
    return `<h1>${escapeHtml(title)}</h1>`;
  }

  return `
    <h1 aria-label="${escapeAttribute(title)}">
      ${lines.map((line) => `<span class="home-entry-title-line">${escapeHtml(line)}</span>`).join("")}
    </h1>
  `;
}

function splitHomeTitle(title) {
  const value = String(title || "").trim();
  if (!value.includes("，")) return [];
  const [first, ...rest] = value.split("，");
  const second = rest.join("，").trim();
  if (!first || !second) return [];
  return [`${first.trim()}，`, second];
}

function renderActionCard(item, index, total) {
  if (!item.name) {
    return `
      <article class="homework-card action-card" data-card-export="action" aria-label="动作卡">
        <div class="empty-state">今天没有安排动作。</div>
      </article>
    `;
  }

  return `
    <article class="homework-card action-card" data-card-export="action" aria-label="动作卡">
      ${renderMediaSlot(item.media)}

      <div class="card-info action-info">
        <div class="card-topline action-topline">
          <span class="must-do-tag">${item.kind === "conditional" ? "按情况做" : "今天必做"}</span>
          <span class="action-count">动作 ${index + 1} / ${total}</span>
        </div>

        <h2>${escapeHtml(item.name)}</h2>

        <div class="action-line dosage-line">
          ${renderIcon("dosage")}
          <p><strong>${escapeHtml(item.dosage)}</strong></p>
        </div>

        ${item.cue ? `
          <div class="action-line cue-line">
            ${renderIcon("cue")}
            <p>${escapeHtml(item.cue)}</p>
          </div>
        ` : ""}

        ${item.action_variable ? `
          <div class="action-line variable-line">
            ${renderIcon("note")}
            <p><strong>本次动作变量</strong>：${escapeHtml(item.action_variable)}</p>
          </div>
        ` : ""}

        ${renderActionNotes(item)}
        ${renderVideoLink(item.media)}
      </div>
    </article>
  `;
}

function renderFeedbackCard(card) {
  const closing = card.progress?.closing || {};
  const message = closing.message || "今天练得不错，就到这儿吧。";
  const reminder = closing.reminder || "训练过程中有任何不舒服，都记得告诉我。";
  const cta = closing.cta || "收工";
  const illustration = closing.illustration || {
    src: "./media/micro-illustrations/closing-roll-mat-doodle.png",
    alt: "练完后卷起瑜伽垫的收尾插图"
  };

  return `
    <article class="homework-card closing-card" id="closing-card" data-card-export="closing" aria-label="收尾鼓励卡">
      <div class="closing-illustration" aria-label="${escapeAttribute(illustration.alt || "收尾插图")}">
        <img src="${escapeAttribute(illustration.src)}" alt="${escapeAttribute(illustration.alt || "收尾插图")}" loading="eager" decoding="async">
      </div>

      <p class="closing-speech">${formatClosingMessage(message)}</p>
      <p class="closing-reminder">${escapeHtml(reminder)}</p>
      <span class="closing-cta">${escapeHtml(cta)}</span>
    </article>
  `;
}

function getVisibleExerciseItems(card) {
  return [
    ...(card.sections?.must_do || []).map((item) => ({ ...item, kind: "must_do" })),
    ...(card.sections?.conditional || []).map((item) => ({ ...item, kind: "conditional" }))
  ];
}

function formatEntryPreparation(items = []) {
  if (!Array.isArray(items) || !items.length) return "准备：不需要额外准备";
  return `准备：${items.join("、")}`;
}

function getPreparationItems(card) {
  const entry = card.home_entry || {};
  return parsePreparationItems(entry.preparation || formatEntryPreparation(card.equipment));
}

function formatPrepMetaLine(meta) {
  const [actionCount = "按计划", duration = "按体感"] = String(meta || "")
    .split(/[｜|]/)
    .map((part) => part.trim())
    .filter(Boolean);

  return `这次训练一共 ${actionCount}，约 ${duration.replace(/^约\s*/, "")}`;
}

function parsePreparationItems(preparation) {
  return String(preparation || "准备：不需要额外准备")
    .replace(/^准备[:：]\s*/, "")
    .split(/[、,，/]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function formatClosingMessage(value) {
  return escapeHtml(value).replace(/，/g, "，<br>");
}

function renderMediaSlot(media = { type: "none" }) {
  if (media?.type === "image" && media.src) {
    return `
      <div class="media-slot image-slot" aria-label="${escapeAttribute(media.alt || "动作图")}">
        <img src="${escapeAttribute(media.src)}" alt="${escapeAttribute(media.alt || "动作图")}" loading="eager" decoding="async">
      </div>
    `;
  }

  return `
    <div class="media-slot placeholder-slot" aria-label="${escapeAttribute(media?.label || "动作图")}">
      <span>动作图</span>
    </div>
  `;
}

function renderActionNotes(item) {
  if (!item.special_note) return "";
  return `
    <div class="action-line note-line">
      ${renderIcon("note")}
      <p>${escapeHtml(item.special_note)}</p>
    </div>
  `;
}

function renderVideoLink(media = { type: "none" }) {
  if (!["video_button", "video_card"].includes(media?.type)) return "";
  const label = media.label || "看动作视频";
  if (!media.url) {
    return `
      <div class="video-link is-missing">
        ${renderIcon("video")}
        <span>${escapeHtml(label)}</span>
      </div>
    `;
  }
  return `
    <a class="video-link" href="${escapeAttribute(media.url)}" rel="noreferrer">
      ${renderIcon("video")}
      <span>${escapeHtml(label)}</span>
    </a>
  `;
}

function renderIcon(name) {
  const icons = {
    dosage: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v4h4"/><path d="M17 20v-4h-4"/><path d="M18.5 9A7 7 0 0 0 7 5.5L7 8"/><path d="M5.5 15A7 7 0 0 0 17 18.5L17 16"/></svg>`,
    cue: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a7 7 0 0 0-4 12.7V18h8v-2.3A7 7 0 0 0 12 3Z"/><path d="M9 21h6"/><path d="M10 18h4"/></svg>`,
    note: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.3 4.3 2.7 17.5A2 2 0 0 0 4.4 20h15.2a2 2 0 0 0 1.7-2.5L13.7 4.3a2 2 0 0 0-3.4 0Z"/></svg>`,
    video: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 8 6 4-6 4V8Z"/><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5v-11Z"/></svg>`
  };
  return `<span class="line-icon line-icon-${escapeAttribute(name)}">${icons[name] || icons.note}</span>`;
}

function bindInteractions() {
  const scroller = document.querySelector(".app-shell");
  if (!scroller) return;

  const prefersPagedFlow = () => window.matchMedia("(max-width: 430px)").matches;
  const getPageElements = () => Array.from(document.querySelectorAll(".home-entry, .card-specimen"));
  let settledIndex = 0;
  let snapTimer = 0;
  let wheelLocked = false;
  let touchStartY = 0;
  let touchStartIndex = 0;

  const getNearestPageIndex = () => {
    const pages = getPageElements();
    if (!pages.length) return 0;
    return pages.reduce((nearest, page, index) => {
      const distance = Math.abs(page.offsetTop - scroller.scrollTop);
      const nearestDistance = Math.abs(pages[nearest].offsetTop - scroller.scrollTop);
      return distance < nearestDistance ? index : nearest;
    }, settledIndex);
  };

  const scrollToPageIndex = (index, behavior = "smooth") => {
    const pages = getPageElements();
    if (!pages.length) return;
    const targetIndex = Math.max(0, Math.min(pages.length - 1, index));
    settledIndex = targetIndex;
    scroller.scrollTo({ top: pages[targetIndex].offsetTop, behavior });
  };

  const scrollToPage = (target, behavior = "smooth") => {
    const pages = getPageElements();
    const targetPage = target.closest(".card-specimen") || target.closest(".home-entry") || target;
    const index = pages.indexOf(targetPage);
    if (index < 0) return;
    scrollToPageIndex(index, behavior);
  };

  app.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const target = document.querySelector(link.getAttribute("href"));
    if (!target || !prefersPagedFlow()) return;
    event.preventDefault();
    scrollToPage(target);
  });

  scroller.addEventListener("touchstart", (event) => {
    if (!prefersPagedFlow() || !event.touches.length) return;
    touchStartY = event.touches[0].clientY;
    touchStartIndex = getNearestPageIndex();
  }, { passive: true });

  scroller.addEventListener("touchmove", (event) => {
    if (!prefersPagedFlow()) return;
    event.preventDefault();
  }, { passive: false });

  scroller.addEventListener("touchend", (event) => {
    if (!prefersPagedFlow() || !event.changedTouches.length) return;
    const deltaY = touchStartY - event.changedTouches[0].clientY;
    if (Math.abs(deltaY) < 28) {
      scrollToPageIndex(touchStartIndex);
      return;
    }
    scrollToPageIndex(touchStartIndex + (deltaY > 0 ? 1 : -1));
  }, { passive: true });

  scroller.addEventListener("wheel", (event) => {
    if (!prefersPagedFlow()) return;
    event.preventDefault();
    if (wheelLocked || Math.abs(event.deltaY) < 8) return;
    wheelLocked = true;
    window.setTimeout(() => {
      wheelLocked = false;
    }, 420);
    scrollToPageIndex(getNearestPageIndex() + (event.deltaY > 0 ? 1 : -1));
  }, { passive: false });

  scroller.addEventListener("scroll", () => {
    if (!prefersPagedFlow()) return;
    window.clearTimeout(snapTimer);
    snapTimer = window.setTimeout(() => {
      const nearestIndex = getNearestPageIndex();
      scrollToPageIndex(nearestIndex);
    }, 120);
  }, { passive: true });
}

function formatShortDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "本次";
  return `${date.getMonth() + 1}.${date.getDate()}`;
}

function formatAssignmentTitle(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "本次家庭作业";
  return `${date.getMonth() + 1}.${date.getDate()} 家庭作业`;
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttribute(value) {
  return escapeHtml(value).replaceAll("`", "&#096;");
}
