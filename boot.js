/* Applies the saved look (theme and accent) before the page paints, so there is no flash. */
(function () {
  var L = { scheme: "auto", mode: "colour", palette: "activity", hue: "blue" };
  try {
    var raw = localStorage.getItem("habits-look");
    if (raw) {
      var s = JSON.parse(raw);
      if (s && typeof s === "object") for (var k in L) if (typeof s[k] === "string" && /^[a-z]{1,12}$/.test(s[k])) L[k] = s[k];
    } else {
      var t = localStorage.getItem("habits-theme");
      if (t === "light" || t === "dark") L.scheme = t;
    }
  } catch (e) {}
  var dark = L.scheme === "dark" || (L.scheme !== "light" && window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
  var r = document.documentElement;
  r.dataset.theme = dark ? "dark" : "light";
  r.dataset.mode = L.mode;
  r.dataset.palette = L.palette;
  r.dataset.hue = L.hue;
  var m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute("content", dark ? "#000000" : "#f3f1ed");
})();
