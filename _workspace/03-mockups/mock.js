/* Sprout MOCKUP — JS tối thiểu, chỉ để xem trạng thái. KHÔNG phải code app.
   - Vẽ icon Lucide (CDN) cho <i data-lucide="…">.
   - Công tắc "Che kết quả khi chiếu" ([data-mask-toggle]) → body.is-masked, nhớ qua localStorage.
   - Tab ([role=tab][aria-controls]) → ẩn/hiện panel.
   - Đổi biến thể ([data-show="id"][data-group="g"]) → chỉ hiện phần tử [data-variant-group="g"] có id đó.
   - Công tắc chung ([role=switch]) → đảo aria-checked. */
(function () {
  if (window.lucide) lucide.createIcons();
  var KEY = "sprout-mock-mask";
  function setMask(on) {
    document.body.classList.toggle("is-masked", on);
    document.querySelectorAll("[data-mask-toggle]").forEach(function (b) { b.setAttribute("aria-checked", String(on)); });
    try { localStorage.setItem(KEY, on ? "1" : "0"); } catch (e) {}
  }
  try { setMask(localStorage.getItem(KEY) === "1"); } catch (e) {}
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-mask-toggle]");
    if (t) return setMask(!document.body.classList.contains("is-masked"));
    var tab = e.target.closest('[role="tab"][aria-controls]');
    if (tab) {
      tab.closest('[role="tablist"]').querySelectorAll('[role="tab"]').forEach(function (x) {
        var on = x === tab, p = document.getElementById(x.getAttribute("aria-controls"));
        x.setAttribute("aria-selected", String(on)); if (p) p.hidden = !on;
      });
      return;
    }
    var v = e.target.closest("[data-show]");
    if (v) {
      var g = v.getAttribute("data-group"), id = v.getAttribute("data-show");
      document.querySelectorAll('[data-variant-group="' + g + '"]').forEach(function (el) { el.hidden = el.id !== id; });
      document.querySelectorAll('[data-show][data-group="' + g + '"]').forEach(function (b) { if (b.hasAttribute("aria-pressed")) b.setAttribute("aria-pressed", String(b.getAttribute("data-show") === id)); });
      if (window.lucide) lucide.createIcons();
      return;
    }
    var sw = e.target.closest('[role="switch"]');
    if (sw) sw.setAttribute("aria-checked", String(sw.getAttribute("aria-checked") !== "true"));
  });
})();
