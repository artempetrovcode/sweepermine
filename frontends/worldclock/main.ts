const cities: { name: string; timeZone: string }[] = [
  { name: "London", timeZone: "Europe/London" },
  { name: "Paris", timeZone: "Europe/Paris" },
  { name: "Rome", timeZone: "Europe/Rome" },
  { name: "Moscow", timeZone: "Europe/Moscow" },
  { name: "New York", timeZone: "America/New_York" },
  { name: "Chicago", timeZone: "America/Chicago" },
  { name: "Los Angeles", timeZone: "America/Los_Angeles" },
  { name: "Shanghai", timeZone: "Asia/Shanghai" },
];

const container = document.querySelector<HTMLDivElement>("#clocks")!;

const timeEls: HTMLSpanElement[] = [];
const dateEls: HTMLSpanElement[] = [];

for (const city of cities) {
  const card = document.createElement("div");
  card.className = "clock";
  card.innerHTML = `
    <div class="city">${city.name}</div>
    <div class="time"></div>
    <div class="date"></div>
  `;
  container.appendChild(card);
  timeEls.push(card.querySelector<HTMLSpanElement>(".time")!);
  dateEls.push(card.querySelector<HTMLSpanElement>(".date")!);
}

const timeFmts = cities.map(
  (c) =>
    new Intl.DateTimeFormat("en-GB", {
      timeZone: c.timeZone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    })
);

const dateFmts = cities.map(
  (c) =>
    new Intl.DateTimeFormat("en-GB", {
      timeZone: c.timeZone,
      weekday: "short",
      day: "numeric",
      month: "short",
    })
);

function tick() {
  const now = new Date();
  for (let i = 0; i < cities.length; i++) {
    timeEls[i].textContent = timeFmts[i].format(now);
    dateEls[i].textContent = dateFmts[i].format(now);
  }
}

tick();
setInterval(tick, 1000);
