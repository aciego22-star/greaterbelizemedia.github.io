/* ==========================================================================
   NATFISH seasonal greeting
   TEMPORARY. Shipped only while HOLIDAY_NOTICE_ACTIVE is true in
   tools/build_shell.py; switch that off and neither this file nor the dialog
   it drives is emitted.
   ========================================================================== */
(function () {
  "use strict";

  var dialog = document.getElementById("greeting");
  if (!dialog || typeof dialog.showModal !== "function") return;

  /* How often the greeting appears.
     "load"    every page load, which is what was asked for: land on the site,
               refresh, or move to another page and it shows again.
     "session" once per browser session, remembered until the tab is closed.
     One word to change, and the only difference is how often a visitor who
     is reading several pages is interrupted. */
  var FREQUENCY = "load";
  var KEY = "natfish-greeting-seen";

  function seen() {
    if (FREQUENCY !== "session") return false;
    try { return sessionStorage.getItem(KEY) === "1"; } catch (e) { return false; }
  }

  function remember() {
    if (FREQUENCY !== "session") return;
    try { sessionStorage.setItem(KEY, "1"); } catch (e) { /* private mode */ }
  }

  function close() {
    if (dialog.open) dialog.close();
  }

  /* Opening is deliberately not immediate. The page paints first and the
     greeting arrives a moment later, which reads as intentional rather than
     as something that beat the page to the screen. It also keeps the dialog
     out of the running for Largest Contentful Paint. */
  function open() {
    if (seen()) return;
    try { dialog.showModal(); } catch (e) { return; }
    remember();
  }

  Array.prototype.forEach.call(
    dialog.querySelectorAll("[data-greeting-close]"),
    function (el) { el.addEventListener("click", close); }
  );

  /* Click outside the card. <dialog> counts the backdrop as part of the
     element, so the target being the dialog itself means the click landed
     outside .greeting__inner. */
  dialog.addEventListener("click", function (ev) {
    if (ev.target === dialog) close();
  });

  /* Escape already closes a modal <dialog>; this only stops the browser's
     default closing animation from being skipped on browsers that fire
     cancel separately. */
  dialog.addEventListener("cancel", function () { close(); });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      window.setTimeout(open, 450);
    });
  } else {
    window.setTimeout(open, 450);
  }
})();
