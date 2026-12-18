import {smooth} from './lumi-motion.js';

export const clips = {
  Idle: {columns: 1, rows: 8},
  Walk: {columns: 6, rows: 8},
  Arrive: {columns: 4, rows: 1},
  Celebrate: {columns: 4, rows: 1}
};

export const clipAsset = name => name === "HomeWalk" ? "Walk" : name;

export function artFrame(name, phase, yaw) {
  const {columns, rows} = clips[clipAsset(name)];
  const direction = Math.round(yaw * 4 / Math.PI);
  const row = rows === 1 ? 0 : (direction % 8 + 8) % 8;
  if (name === "HomeWalk") phase = [0,1,1,2,3,4,4,5][Math.floor(phase*8)%8] / 6 + .01;
  const column = Math.max(0, Math.min(columns - 1, Math.floor(phase * columns)));
  return {columns, rows, row, column};
}

export function bodyMotion(name, phase) {
  if (!smooth()) return {lift: 0, stretch: 1};
  if (clipAsset(name) === 'Walk') return {lift: .016 * Math.sin(phase * 2 * Math.PI) ** 2, stretch: 1};
  if (name === 'Idle') return {lift: 0, stretch: 1 + .009 * Math.sin(phase * 2 * Math.PI)};
  return {lift: name === 'Celebrate' ? .09 * Math.sin(Math.PI * phase) : 0, stretch: 1};
}

export function sprite(el, name, phase, yaw) {
  const {columns, rows, row, column} = artFrame(name, phase, yaw);
  const {lift, stretch} = bodyMotion(name, phase);
  let art = el.querySelector(':scope > .lumi-sprite-art');
  if (!art) {
    art = document.createElement('span');
    art.className = 'lumi-sprite-art';
    art.style.cssText = 'position:absolute;inset:0;pointer-events:none;transform-origin:50% 90%;background-repeat:no-repeat';
    el.append(art);
  }
  art.style.backgroundImage = 'url(lumi-' + clipAsset(name).toLowerCase() + '.webp)';
  art.style.backgroundSize = columns * 100 + '% ' + rows * 100 + '%';
  art.style.backgroundPosition = (columns === 1 ? 0 : 100 * column / (columns - 1)) + '% ' +
    (rows === 1 ? 0 : 100 * row / (rows - 1)) + '%';
  art.style.transform = 'translateY(' + (-lift * 100) + '%) scaleY(' + stretch + ')';
}
