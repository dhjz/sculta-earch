/**
 * 领航员国际空间站 — 科幻 HUD 界面模块
 * - 左下角：红竖条科技感中英文电影标题（呼应 地球.png 视觉风格，不遮挡鼠标操作）
 * - 右下角：视角切换 / 暂停播放 / 帧率上限 / 景深 / 复位 紧凑操作按钮与快捷键提示
 */
export function createSciFiHud({
  presets,
  onSelectPreset,
  onTogglePause,
  onCycleFps,
  onToggleDof,
  onReset,
}) {
  const style = document.createElement('style');
  style.textContent = /* css */ `
    .hud-title {
      position: fixed;
      left: 28px;
      bottom: 26px;
      z-index: 20;
      display: flex;
      align-items: stretch;
      gap: 14px;
      pointer-events: none;
      user-select: none;
      font-family: "Microsoft YaHei", "PingFang SC", "Segoe UI", system-ui, sans-serif;
    }
    .hud-title-bar {
      width: 4px;
      border-radius: 2px;
      background: linear-gradient(180deg, #ff4a3a 0%, #c81e1a 60%, #7d1110 100%);
      box-shadow: 0 0 14px rgba(255, 62, 46, 0.72);
    }
    .hud-title-content {
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 3px;
    }
    .hud-title-cn {
      font-size: 26px;
      font-weight: 700;
      letter-spacing: 0.14em;
      line-height: 1.1;
      color: rgba(244, 249, 255, 0.96);
      text-shadow: 0 2px 14px rgba(45, 130, 255, 0.38), 0 0 2px rgba(0, 0, 0, 0.85);
    }
    .hud-title-en {
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.14em;
      color: rgba(176, 212, 248, 0.88);
      text-transform: uppercase;
      text-shadow: 0 1px 8px rgba(0, 0, 0, 0.9);
    }
    .hud-title-meta {
      margin-top: 2px;
      display: flex;
      align-items: center;
      gap: 7px;
      font-size: 10px;
      letter-spacing: 0.12em;
      font-family: "Cascadia Mono", "Consolas", ui-monospace, monospace;
      color: rgba(114, 198, 255, 0.82);
    }
    .hud-meta-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #47c5ff;
      box-shadow: 0 0 8px rgba(71, 197, 255, 0.95);
      animation: hudPulse 2.4s ease-in-out infinite;
    }
    .hud-fps-readout {
      color: rgba(162, 226, 255, 0.92);
      padding-left: 4px;
      border-left: 1px solid rgba(114, 198, 255, 0.28);
    }
    @keyframes hudPulse {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.4; transform: scale(0.8); }
    }

    .hud-controls {
      position: fixed;
      right: 24px;
      bottom: 24px;
      z-index: 20;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 8px;
      user-select: none;
      font-family: "Microsoft YaHei", "PingFang SC", "Segoe UI", system-ui, sans-serif;
    }
    .hud-btn-row {
      display: flex;
      align-items: center;
      flex-wrap: nowrap;
      gap: 5px;
      padding: 5px 7px;
      border-radius: 10px;
      background: rgba(5, 12, 26, 0.62);
      border: 1px solid rgba(110, 180, 255, 0.24);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      box-shadow: 0 8px 28px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(160, 215, 255, 0.12);
    }
    .hud-divider {
      width: 1px;
      height: 18px;
      background: rgba(120, 185, 255, 0.24);
      margin: 0 1px;
    }
    .hud-btn {
      appearance: none;
      border: 1px solid rgba(120, 185, 255, 0.22);
      background: rgba(14, 28, 52, 0.56);
      color: rgba(218, 236, 255, 0.92);
      font-size: 11.5px;
      font-weight: 500;
      letter-spacing: 0.03em;
      padding: 5px 8px;
      border-radius: 6px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      white-space: nowrap;
      transition: background 0.18s ease, border-color 0.18s ease, color 0.18s ease, box-shadow 0.18s ease;
    }
    .hud-btn:hover {
      background: rgba(34, 76, 134, 0.68);
      border-color: rgba(112, 200, 255, 0.65);
      color: #ffffff;
    }
    .hud-btn.active {
      background: rgba(28, 118, 198, 0.65);
      border-color: rgba(110, 216, 255, 0.95);
      color: #ffffff;
      box-shadow: 0 0 12px rgba(72, 188, 255, 0.42);
    }
    .hud-btn.warn {
      background: rgba(160, 56, 36, 0.52);
      border-color: rgba(255, 118, 92, 0.72);
      color: #ffe8e2;
    }
    .hud-kbd {
      font-family: "Cascadia Mono", "Consolas", ui-monospace, monospace;
      font-size: 10px;
      line-height: 1;
      padding: 2px 5px;
      border-radius: 4px;
      background: rgba(255, 255, 255, 0.12);
      border: 1px solid rgba(180, 220, 255, 0.25);
      color: rgba(180, 226, 255, 0.95);
    }
    .hud-hints {
      font-size: 10.5px;
      letter-spacing: 0.08em;
      color: rgba(170, 204, 240, 0.72);
      text-shadow: 0 1px 6px rgba(0, 0, 0, 0.9);
      padding-right: 4px;
      white-space: nowrap;
      pointer-events: none;
    }
    .hud-hints .sep {
      margin: 0 6px;
      opacity: 0.45;
    }

    @media (max-width: 1080px) {
      .hud-title {
        left: 14px;
        bottom: 90px;
      }
      .hud-title-cn { font-size: 20px; }
      .hud-controls {
        right: 12px;
        bottom: 12px;
      }
      .hud-btn-row {
        flex-wrap: wrap;
        justify-content: flex-end;
      }
      .hud-hints { display: none; }
    }
  `;
  document.head.appendChild(style);

  // 左下角科技感标题 + 实时 FPS 遥测
  const titleEl = document.createElement('div');
  titleEl.className = 'hud-title';
  titleEl.innerHTML = `
    <div class="hud-title-bar"></div>
    <div class="hud-title-content">
      <div class="hud-title-cn">领航员国际空间站</div>
      <div class="hud-title-en">The Navigation Platform International Space Station</div>
      <div class="hud-title-meta">
        <span class="hud-meta-dot"></span>
        <span>LOW EARTH ORBIT · 400 KM · UEG 2080</span>
        <span class="hud-fps-readout" id="hud-fps">-- FPS</span>
      </div>
    </div>
  `;
  document.body.appendChild(titleEl);
  const fpsReadoutEl = titleEl.querySelector('#hud-fps');

  // 右下角操作栏与快捷键提示
  const controlsEl = document.createElement('div');
  controlsEl.className = 'hud-controls';

  const rowEl = document.createElement('div');
  rowEl.className = 'hud-btn-row';

  const presetShortNames = ['全景', '桁架', '推进器', '枢纽', '地球'];
  const presetBtns = presets.map((preset, idx) => {
    const btn = document.createElement('button');
    btn.className = 'hud-btn' + (idx === 0 ? ' active' : '');
    btn.type = 'button';
    btn.title = `切换到：${preset.name} (快捷键 ${idx + 1})`;
    btn.innerHTML = `<span class="hud-kbd">${idx + 1}</span><span>${presetShortNames[idx] || preset.name}</span>`;
    btn.addEventListener('click', () => onSelectPreset?.(idx));
    rowEl.appendChild(btn);
    return btn;
  });

  const divider = document.createElement('div');
  divider.className = 'hud-divider';
  rowEl.appendChild(divider);

  const pauseBtn = document.createElement('button');
  pauseBtn.className = 'hud-btn';
  pauseBtn.type = 'button';
  pauseBtn.title = '暂停/继续 1-5 自动巡航与场景动画 (Space)';
  pauseBtn.innerHTML = `<span class="hud-kbd">Space</span><span class="lbl">巡航中·暂停</span>`;
  pauseBtn.addEventListener('click', () => onTogglePause?.());
  rowEl.appendChild(pauseBtn);

  const fpsBtn = document.createElement('button');
  fpsBtn.className = 'hud-btn';
  fpsBtn.type = 'button';
  fpsBtn.title = '切换帧率上限：不限 / 60 / 30 / 24 电影帧率 (F)';
  fpsBtn.innerHTML = `<span class="hud-kbd">F</span><span class="fps-lbl">不限帧率</span>`;
  fpsBtn.addEventListener('click', () => onCycleFps?.());
  rowEl.appendChild(fpsBtn);

  const dofBtn = document.createElement('button');
  dofBtn.className = 'hud-btn active';
  dofBtn.type = 'button';
  dofBtn.title = '开关景深 (D)';
  dofBtn.innerHTML = `<span class="hud-kbd">D</span><span>景深</span>`;
  dofBtn.addEventListener('click', () => onToggleDof?.());
  rowEl.appendChild(dofBtn);

  const resetBtn = document.createElement('button');
  resetBtn.className = 'hud-btn';
  resetBtn.type = 'button';
  resetBtn.title = '复位视角并恢复 1-5 自动循环 (R)';
  resetBtn.innerHTML = `<span class="hud-kbd">R</span><span>复位</span>`;
  resetBtn.addEventListener('click', () => onReset?.());
  rowEl.appendChild(resetBtn);

  const hintsEl = document.createElement('div');
  hintsEl.className = 'hud-hints';
  hintsEl.innerHTML =
    `默认自动循环 1–5 视角<span class="sep">·</span>左键拖拽暂停<span class="sep">·</span>F 帧率<span class="sep">·</span>D 景深<span class="sep">·</span>Space 播放/暂停<span class="sep">·</span>R 复位`;

  controlsEl.appendChild(rowEl);
  controlsEl.appendChild(hintsEl);
  document.body.appendChild(controlsEl);

  function setActivePreset(index) {
    presetBtns.forEach((b, i) => b.classList.toggle('active', i === index));
  }

  function setPaused(isPaused, reason = '') {
    const lbl = pauseBtn.querySelector('.lbl');
    if (isPaused) {
      pauseBtn.classList.add('warn');
      lbl.textContent = reason === 'drag' ? '已暂停·播放' : '播放';
    } else {
      pauseBtn.classList.remove('warn');
      lbl.textContent = reason === 'manual_view' ? '恢复巡航' : '暂停';
    }
  }

  function setFpsCap(cap) {
    const lbl = fpsBtn.querySelector('.fps-lbl');
    lbl.textContent = cap === 0 ? '不限帧率' : `${cap} FPS`;
    fpsBtn.classList.toggle('active', cap !== 0);
  }

  function setLiveFps(fps) {
    fpsReadoutEl.textContent = `${Math.round(fps)} FPS`;
  }

  function setDofEnabled(enabled) {
    dofBtn.classList.toggle('active', Boolean(enabled));
  }

  return {
    setActivePreset,
    setPaused,
    setFpsCap,
    setLiveFps,
    setDofEnabled,
  };
}
