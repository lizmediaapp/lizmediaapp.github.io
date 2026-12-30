"use strict";

const guide = document.querySelector("#guide");
const english = document.documentElement.lang === "en";
const guideNav = guide.querySelector(".guide-nav");
const tabs = Array.from(guideNav.querySelectorAll("a"));
const panels = new Map(tabs.map(tab => [tab.hash, document.getElementById(tab.hash.slice(1))]));

guideNav.setAttribute("role", "tablist");
for (const tab of tabs) {
  const panel = panels.get(tab.hash);
  tab.id = "tab-" + panel.id;
  tab.setAttribute("role", "tab");
  tab.setAttribute("aria-controls", panel.id);
  panel.setAttribute("role", "tabpanel");
  panel.setAttribute("aria-labelledby", tab.id);
  panel.tabIndex = 0;
}
guide.classList.add("tabs-ready");

function selectGuide(hash) {
  const active = panels.has(hash) ? hash : tabs[0].hash;
  for (const tab of tabs) {
    const selected = tab.hash === active;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    panels.get(tab.hash).hidden = !selected;
  }
}
selectGuide(location.hash);

const mobile = window.matchMedia("(max-width: 720px)");
const header = document.querySelector(".head-inner");
const menu = header.querySelector(".menu");
header.classList.add("menu-ready");
menu.hidden = false;

function setMenu(open) {
  header.classList.toggle("menu-open", open);
  menu.setAttribute("aria-expanded", String(open));
  const labels = english ? ["Open navigation", "Close navigation"] : ["展开导航", "收起导航"];
  menu.setAttribute("aria-label", labels[Number(open)]);
}
function syncLayout() {
  setMenu(false);
  guideNav.setAttribute("aria-orientation", mobile.matches ? "horizontal" : "vertical");
}
syncLayout();
mobile.addEventListener("change", syncLayout);
menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") === "false"));
header.addEventListener("keydown", event => {
  if (event.key === "Escape" && header.classList.contains("menu-open")) {
    setMenu(false);
    menu.focus();
  }
});

document.addEventListener("click", event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.button !== 0 ||
      event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  setMenu(false);
  if (!panels.has(link.hash)) return;
  event.preventDefault();
  selectGuide(link.hash);
  if (location.hash !== link.hash) history.pushState(null, "", link.hash);
  if (!guideNav.contains(link)) {
    panels.get(link.hash).focus({preventScroll: true});
    guide.scrollIntoView();
  }
});

guideNav.addEventListener("keydown", event => {
  const current = tabs.indexOf(event.target);
  if (current < 0) return;
  let next;
  switch (event.key) {
    case "Home": next = 0; break;
    case "End": next = tabs.length - 1; break;
    case "ArrowDown":
    case "ArrowRight": next = (current + 1) % tabs.length; break;
    case "ArrowUp":
    case "ArrowLeft": next = (current + tabs.length - 1) % tabs.length; break;
    default: return;
  }
  event.preventDefault();
  selectGuide(tabs[next].hash);
  tabs[next].focus();
  history.replaceState(null, "", tabs[next].hash);
});

window.addEventListener("hashchange", () => selectGuide(location.hash));
