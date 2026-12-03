// Растение в боковой панели и лепестки, когда всё сделано
import { countedTasks, plantStage } from '../core/progress.js';

const PETALS = 40;

export function renderPlant(root, tasks) {
  const stage = plantStage(tasks);
  root.querySelector('.plant').style.setProperty('--stage', stage);
  root.querySelectorAll('[data-at]').forEach((part) => {
    part.classList.toggle('plant__grow--on', stage >= Number(part.dataset.at));
  });

  const counted = countedTasks(tasks);
  const done = counted.filter((task) => task.done).length;
  let text = `Сделано ${done} из ${counted.length}`;
  if (!tasks.length) text = 'Посадите первую задачу';
  else if (!counted.length) text = 'Пока всё впереди';
  else if (stage === 4) text = 'Расцвело! Всё сделано';
  root.querySelector('.side__score').textContent = text;
}

export function dropPetals() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < PETALS; i += 1) {
    const petal = document.createElement('i');
    petal.className = 'petal';
    petal.setAttribute('aria-hidden', 'true');
    petal.style.left = `${Math.random() * 100}vw`;
    document.body.append(petal);
    petal
      .animate(
        { translate: ['0 0', `${Math.random() * 12 - 6}rem 110vh`], rotate: ['0deg', `${Math.random() * 720}deg`] },
        { duration: 2000 + Math.random() * 2000, delay: Math.random() * 600, easing: 'ease-in', fill: 'backwards' },
      )
      .finished.then(() => petal.remove());
  }
}
