window.addEventListener(
  "error",
  (e) => {
    if (e.target instanceof HTMLScriptElement) {
      document.getElementById("error").style.display = "block";
    }
  },
  true,
);
setTimeout(() => {
  if (!document.querySelector("#stage canvas"))
    document.getElementById("error").style.display = "block";
}, 12000);
