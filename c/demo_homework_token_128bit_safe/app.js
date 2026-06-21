const app = document.querySelector("#app");

init();

async function init() {
  try {
    const response = await fetch("./published.json", { cache: "no-store" });
    if (!response.ok) throw new Error("published.json not found");
    const card = await response.json();
    document.title = "体观当前作业";
    app.innerHTML = renderCard(card);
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

function renderCard(card) {
  return `
    <header class="topbar">
      <div>
        <p class="eyebrow">当前作业版本</p>
        <h1>${escapeHtml(card.current_focus)}</h1>
      </div>
      <p class="published">更新于 ${formatDate(card.published_at)}</p>
    </header>

    <section class="version-card">
      <p>${escapeHtml(card.version_note)}</p>
      ${renderChanges(card.changes)}
    </section>

    <section class="section-block">
      <div class="section-heading">
        <span class="section-mark must"></span>
        <h2>今天必做</h2>
      </div>
      <div class="homework-list">${renderHomeworkList(card.sections.must_do, "must")}</div>
    </section>

    <section class="section-block">
      <div class="section-heading">
        <span class="section-mark conditional"></span>
        <h2>按情况做</h2>
      </div>
      <div class="homework-list">${renderHomeworkList(card.sections.conditional, "conditional")}</div>
    </section>

    <section class="section-block">
      <div class="section-heading">
        <span class="section-mark paused"></span>
        <h2>本周暂停</h2>
      </div>
      <div class="paused-list">${renderPausedList(card.sections.paused)}</div>
    </section>

    <section class="feedback-panel">
      <h2>${escapeHtml(card.feedback.primary_label)}</h2>
      <p>${escapeHtml(card.feedback.fallback_note)}</p>
      ${renderFeedbackButton(card.feedback)}
    </section>

    <footer class="privacy-note">
      此链接包含你的个人康复作业信息，仅限你本人查看，请不要转发给他人。
    </footer>
  `;
}

function renderChanges(changes = []) {
  if (!changes.length) return "";
  return `
    <ul class="changes">
      ${changes.map((change) => `<li>${escapeHtml(change.text || "")}</li>`).join("")}
    </ul>
  `;
}

function renderHomeworkList(items = [], tone) {
  if (!items.length) {
    return `<p class="empty">这部分今天没有安排。</p>`;
  }

  return items.map((item) => `
    <article class="homework-card ${tone}">
      <div class="homework-main">
        <h3>${escapeHtml(item.name)}</h3>
        <p class="dosage">${escapeHtml(item.dosage)}</p>
      </div>
      ${item.cue ? `<p class="cue">${escapeHtml(item.cue)}</p>` : ""}
      ${renderMedia(item.media)}
      ${item.special_note ? `<p class="note">${escapeHtml(item.special_note)}</p>` : ""}
    </article>
  `).join("");
}

function renderPausedList(items = []) {
  if (!items.length) return `<p class="empty">没有暂停项。</p>`;
  return items.map((item) => `
    <article class="paused-card">
      <strong>${escapeHtml(item.name)}</strong>
      <span>${escapeHtml(item.reason)}</span>
    </article>
  `).join("");
}

function renderMedia(media = { type: "none" }) {
  if (!media || media.type === "none") return "";

  if (media.type === "image_pair" && Array.isArray(media.images)) {
    return `
      <div class="image-pair" aria-label="${escapeHtml(media.label || "动作图片")}">
        ${media.images.map((image) => `
          <figure>
            <img src="${escapeAttribute(image.src)}" alt="${escapeAttribute(image.label || "动作图片")}">
            <figcaption>${escapeHtml(image.label || "")}</figcaption>
          </figure>
        `).join("")}
      </div>
    `;
  }

  if (media.type === "video_button" || media.type === "video_card") {
    if (media.url) {
      return `<a class="media-button" href="${escapeAttribute(media.url)}" rel="noreferrer">${escapeHtml(media.label || "看动作视频")}</a>`;
    }
    return `<p class="media-missing">${escapeHtml(media.label || "视频待补充")}</p>`;
  }

  return "";
}

function renderFeedbackButton(feedback) {
  if (feedback.form_url) {
    return `<a class="feedback-button" href="${escapeAttribute(feedback.form_url)}" rel="noreferrer">点这里反馈</a>`;
  }
  return `<button class="feedback-button" type="button" data-copy-feedback>复制反馈格式</button>`;
}

function bindInteractions() {
  const button = document.querySelector("[data-copy-feedback]");
  if (!button) return;
  button.addEventListener("click", async () => {
    const text = "我想反馈：动作名 / 哪里不舒服或不确定 / 做到第几次出现";
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = "已复制，回微信发给包哥";
    } catch {
      button.textContent = "请回微信说明动作和问题";
    }
  });
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return escapeHtml(value);
  return new Intl.DateTimeFormat("zh-CN", {
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}

function escapeHtml(value) {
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
