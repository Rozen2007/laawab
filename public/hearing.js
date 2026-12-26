/** Buttons for the languages a film can be heard in. `names` is { language: name }, and `pick` is told which one was pressed. */
export function hearing(box, names, now, pick) {
  box.replaceChildren(...Object.entries(names).map(([language, name]) => {
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: name });
    button.ariaPressed = String(language === now);
    button.onclick = async () => {
      for (const b of box.children) b.ariaPressed = String(b === button);
      await pick(language);
    };
    return button;
  }));
}
