// Lightweight, zero-storage client enhancement for clipboard copy buttons.
document.addEventListener("click", async (event) => {
	const btn =
		event.target instanceof Element
			? event.target.closest("[data-copy-target]")
			: null;
	if (!(btn instanceof HTMLButtonElement)) return;
	const id = btn.getAttribute("data-copy-target");
	const target = id ? document.getElementById(id) : null;
	if (!target) return;

	const text = target.textContent ?? "";
	const original = btn.textContent ?? "Copy";
	try {
		await navigator.clipboard.writeText(text);
		btn.textContent = "Copied";
		btn.setAttribute("data-copied", "true");
	} catch {
		btn.textContent = "Failed";
	}
	window.setTimeout(() => {
		btn.textContent = original;
		btn.removeAttribute("data-copied");
	}, 1600);
});
