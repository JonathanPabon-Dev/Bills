export function registerServiceWorker() {
  if (!("serviceWorker" in navigator) || !navigator.serviceWorker) return;

  const base = import.meta.env.BASE_URL;
  const onLoad = () => {
    navigator.serviceWorker
      .register(`${base}sw.js`, { scope: base })
      .catch(() => {});
  };

  if (document.readyState === "complete") {
    onLoad();
  } else {
    window.addEventListener("load", onLoad, { once: true });
  }
}
