// Slide between a retina photo and its vessel map
const box = document.querySelector(".compare"), slider = document.getElementById("split");
function setSplit() {
  box.style.setProperty("--split", slider.value + "%");
  slider.setAttribute("aria-valuetext", `${Math.round(slider.value)}% photo, ${Math.round(100 - slider.value)}% blood vessels`);
}
slider.addEventListener("input", setSplit); setSplit();
