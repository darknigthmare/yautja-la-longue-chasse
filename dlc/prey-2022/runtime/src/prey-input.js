// Controls for the archived Canvas game's menus and its isolated host player.
window.PreyInput = (() => {
  let previous = new Set(), connectedIndex = null, paused = false;
  window.addEventListener("prey-1719:pause", event => {
    paused = event.detail === true;
    document.body.inert = paused;
    connectedIndex = null; // A trigger held in the host must be released before it acts in the DLC.
  });
  function overlay() {
    const visible = document.querySelectorAll(".overlay:not(.hidden)");
    return visible[visible.length - 1];
  }
  function leave() {
    if (window.parent !== window && new URLSearchParams(location.hash.slice(1)).has("slot")) {
      window.parent.postMessage("prey-1719:return", "*");
      return true;
    }
    return false;
  }
  function menuKeys(event) {
    if (event.code === "Tab") return true;
    const panel = overlay();
    if (!panel) return false;
    if (event.code === "Escape" && panel.id === "menu" && leave()) event.preventDefault();
    return true;
  }
  function currentPad() {
    try { return Array.from(navigator.getGamepads?.() || []).find(Boolean); }
    catch { return null; } // Keyboard and touch remain available if this browser denies gamepad access.
  }
  // Use the same commands as the keyboard in both the embedded and offline editions.
  function tapKey(code, key) {
    window.dispatchEvent(new KeyboardEvent("keydown", { code, key }));
    window.dispatchEvent(new KeyboardEvent("keyup", { code, key }));
  }
  function handlePad() {
    if (paused) return;
    const pad = currentPad();
    if (!pad) { previous.clear(); connectedIndex = null; return; }
    const next = new Set(pad.buttons.flatMap((button, index) => button.pressed ? [index] : []));
    if (pad.axes[1] < -.65) next.add(12);
    if (pad.axes[1] > .65) next.add(13);
    if (pad.axes[0] < -.65) next.add(14);
    if (pad.axes[0] > .65) next.add(15);
    if (connectedIndex !== pad.index) { previous = next; connectedIndex = pad.index; return; }
    const pressed = key => next.has(key) && !previous.has(key);
    const panel = overlay();
    if (pressed(8) && leave()) { previous = next; return; }
    if (!panel) {
      if (pressed(9)) document.querySelector("#btnMenu").click();
      else {
        if (pressed(6)) tapKey("KeyT", "t");
        if (pressed(7)) tapKey("KeyF", "f");
      }
    }
    if (panel) {
      const controls = Array.from(panel.querySelectorAll('button:not(:disabled),select,input[type="checkbox"]')).filter(el => el.getClientRects().length);
      const focused = controls.indexOf(document.activeElement);
      const step = pressed(12) || pressed(14) ? -1 : pressed(13) || pressed(15) ? 1 : 0;
      const item = controls[Math.max(0, focused)];
      if (item instanceof HTMLSelectElement && (pressed(14) || pressed(15))) {
        item.selectedIndex = Math.max(0, Math.min(item.options.length - 1, item.selectedIndex + step));
        item.dispatchEvent(new Event("change", { bubbles: true }));
      } else if (step && controls.length) {
        controls[focused < 0 ? 0 : (focused + step + controls.length) % controls.length].focus();
      } else if (pressed(0) && item) { item.focus(); item.click(); }
    }
    previous = next;
  }
  return { overlay, menuKeys, handlePad, currentPad, paused: () => paused };
})();
