{
  const carousel = document.querySelector(".situation-carousel");
  const track = carousel.querySelector(".situation-list");
  const cards = Array.from(track.children);
  const controls = carousel.querySelector(".situation-controls");
  const position = controls.querySelector(".situation-position");
  const previous = controls.querySelector(".situation-prev");
  const next = controls.querySelector(".situation-next");
  let current = -1;

  function updatePosition() {
    const start = track.getBoundingClientRect().left;
    const offsets = cards.map(card => Math.abs(card.getBoundingClientRect().left - start));
    const closest = offsets.indexOf(Math.min(...offsets));
    if (closest === current) return;

    current = closest;
    position.textContent = `${current + 1} из ${cards.length}`;
    previous.setAttribute("aria-disabled", String(current === 0));
    next.setAttribute("aria-disabled", String(current === cards.length - 1));
  }

  function showAdjacentCard(direction) {
    const target = cards[current + direction];
    if (!target) return;

    const distance = target.getBoundingClientRect().left - track.getBoundingClientRect().left;
    track.scrollBy({ left: distance });
  }

  carousel.classList.add("is-scrollable");
  controls.hidden = false;
  updatePosition();
  track.addEventListener("scroll", updatePosition, { passive: true });
  previous.addEventListener("click", () => showAdjacentCard(-1));
  next.addEventListener("click", () => showAdjacentCard(1));
}
