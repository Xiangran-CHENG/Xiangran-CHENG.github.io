(() => {
  "use strict";

  const calendar = document.querySelector("[data-meeting-calendar]");
  if (!calendar) return;

  const monthHeading = calendar.querySelector("[data-calendar-month]");
  const previous = calendar.querySelector("[data-calendar-previous]");
  const next = calendar.querySelector("[data-calendar-next]");
  const days = calendar.querySelector("[data-calendar-days]");
  const monthFormat = new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" });
  const dayFormat = new Intl.DateTimeFormat("en", { dateStyle: "full", timeZone: "UTC" });
  const beijingDateFormat = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit"
  });

  function dateFrom(section) {
    const value = section?.querySelector("time[datetime]")?.dateTime.slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(value ?? "") ? value : "";
  }

  const posted = new Map();
  document.querySelectorAll(".meeting-entry[id]").forEach((entry) => {
    const date = dateFrom(entry);
    if (date) posted.set(date, "#" + entry.id);
  });
  const upcoming = dateFrom(document.querySelector('[aria-labelledby="upcoming-title"]'));
  if (upcoming) posted.set(upcoming, "#upcoming-title");

  const dateParts = Object.fromEntries(beijingDateFormat.formatToParts(new Date()).map(({ type, value }) => [type, value]));
  const today = [dateParts.year, dateParts.month, dateParts.day].join("-");
  const title = document.getElementById("upcoming-title");
  if (title && upcoming) title.textContent = upcoming >= today ? "Upcoming agenda" : "Latest agenda";
  const earliestMonth = [today, ...posted.keys()].sort()[0].slice(0, 7);
  const initialDate = upcoming >= today ? upcoming : today;
  const month = new Date(initialDate.slice(0, 7) + "-01T00:00:00Z");

  function renderMonth() {
    const year = month.getUTCFullYear();
    const monthIndex = month.getUTCMonth();
    const firstColumn = (month.getUTCDay() + 6) % 7;
    const dayCount = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
    const rows = document.createDocumentFragment();
    monthHeading.textContent = monthFormat.format(month);
    previous.disabled = month.toISOString().slice(0, 7) <= earliestMonth;

    for (let offset = 0; offset < firstColumn + dayCount; offset += 7) {
      const row = document.createElement("tr");
      for (let column = 0; column < 7; column += 1) {
        const number = offset + column - firstColumn + 1;
        const cell = document.createElement("td");
        row.append(cell);
        if (number < 1 || number > dayCount) continue;

        const date = new Date(Date.UTC(year, monthIndex, number));
        const key = date.toISOString().slice(0, 10);
        const agenda = posted.get(key);
        const regular = !agenda && key >= today && date.getUTCDay() === 2;
        const item = document.createElement(agenda ? "a" : "time");
        item.className = "meeting-calendar-day";
        item.textContent = String(number);
        if (key === today) item.setAttribute("aria-current", "date");

        if (agenda) {
          item.href = agenda;
          item.classList.add("is-posted");
          item.setAttribute("aria-label", dayFormat.format(date) + " — view agenda");
          item.title = item.getAttribute("aria-label");
        } else {
          item.dateTime = key;
          if (regular) {
            item.classList.add("is-regular");
            item.title = dayFormat.format(date) + " — regular group meeting time";
            item.setAttribute("aria-label", item.title);
          }
        }
        cell.append(item);
      }
      rows.append(row);
    }
    days.replaceChildren(rows);
  }

  function moveMonth(offset) {
    month.setUTCMonth(month.getUTCMonth() + offset);
    renderMonth();
  }

  previous.addEventListener("click", () => moveMonth(-1));
  next.addEventListener("click", () => moveMonth(1));
  renderMonth();
  calendar.hidden = false;
})();
