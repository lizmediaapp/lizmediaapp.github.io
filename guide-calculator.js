// A single comma or point is a decimal mark. Never strip grouping characters.
function readNumber(text, integer) {
  if (!text) return null;
  const valid = integer ? /^\d+$/ : /^(?:\d+|\d*[.,]\d+)$/;
  if (!valid.test(text)) return NaN;
  const n = Number(text.replace(',', '.'));
  return n > 0 ? n : NaN;
}

const messages = {
  rate: ['请输入大于零的传输速率。', 'Enter a transfer speed greater than zero.'],
  size: ['文件大小必须大于零，也可以留空。', 'Enter a positive file size or leave it blank.'],
  count: ['音频数量必须是大于零的整数。', 'Enter a positive whole number of tracks.'],
  minutes: ['请输入大于零的平均时长。', 'Enter an average length greater than zero.'],
  kbps: ['请输入大于零的平均码率。', 'Enter an average bitrate greater than zero.'],
  range: ['数值超出计算范围，请核对数字和单位。', 'Values out of range. Check the numbers and units.'],
  download: ['输入速率即可换算。再填文件大小可估算用时。', 'Enter a speed to convert it. Add a file size to estimate the time.'],
  audio: ['填完三项即可估算总容量。', 'Fill in all three values to estimate total storage.'],
};

export function calculate(kind, fields) {
  const values = {};
  const keys = kind === 'download' ? ['rate', 'size'] : ['count', 'minutes', 'kbps'];
  for (const key of keys) {
    const n = readNumber((fields[key] ?? '').trim(), key === 'count');
    if (Number.isNaN(n)) return { error: key };
    if (n > Number.MAX_SAFE_INTEGER) return { error: 'range', field: key };
    values[key] = n;
  }
  if (keys.some(key => key !== 'size' && values[key] === null)) return { pending: kind };

  if (kind === 'audio') {
    const mb = values.kbps * values.minutes * values.count * 60 / 8000;
    if (mb / 1000 <= 0 || mb > Number.MAX_SAFE_INTEGER) return { error: 'range' };
    return { mb };
  }
  const mbps = fields.rateUnit === 'MB/s' ? values.rate * 8 : values.rate;
  if (mbps / 8 <= 0 || mbps > Number.MAX_SAFE_INTEGER) return { error: 'range' };
  if (values.size === null) return { mbps };
  const seconds = values.size * (fields.sizeUnit === 'GB' ? 1000 : 1) * 8 / mbps;
  if (seconds <= 0 || seconds > Number.MAX_SAFE_INTEGER) return { error: 'range' };
  return { mbps, seconds };
}

function duration(seconds, zh) {
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor(total / 60) % 60;
  const s = total % 60;
  return [
    h && h + (zh ? ' 小时' : ' hr'),
    m && m + (zh ? ' 分' : ' min'),
    s && s + (zh ? ' 秒' : ' sec'),
  ].filter(Boolean).join(' ');
}

export function resultText(result, zh) {
  const { error, pending, mb, mbps, seconds } = result;
  if (error || pending) return messages[error || pending][zh ? 0 : 1];
  const number = n => String(Number(n.toPrecision(10)));
  if (mb !== undefined) {
    return (zh ? '预计占用约 ' : 'Estimated storage ≈ ') + number(mb) + ' MB (' + number(mb / 1000) + ' GB)';
  }
  const speed = number(mbps) + ' Mbps = ' + number(mbps / 8) + ' MB/s';
  if (seconds === undefined) return speed;
  const time = number(seconds) + (zh ? ' 秒' : ' s');
  const detail = seconds >= 60 ? ' (' + duration(seconds, zh) + ')' : '';
  return speed + '\n' + (zh ? '理论用时约 ' : 'Estimated time ≈ ') + time + detail;
}

export function initCalculators() {
  for (const panel of document.querySelectorAll('[data-calculator][hidden]')) {
    const fields = panel.querySelectorAll('input, select');
    const output = panel.querySelector('output');
    const clear = panel.querySelector('#calc-clear');
    const update = () => {
      const values = Object.fromEntries(Array.from(fields, field => [field.name, field.value]));
      const result = calculate(panel.dataset.calculator, values);
      for (const field of fields) {
        if (field.name === (result.field ?? result.error)) {
          field.setAttribute('aria-invalid', 'true');
          field.setAttribute('aria-describedby', 'calc-result');
        } else if (field.hasAttribute('aria-invalid')) {
          field.removeAttribute('aria-invalid');
          field.setAttribute('aria-describedby', 'calc-hint');
        }
      }
      output.classList.toggle('calc-error', !!result.error);
      output.textContent = resultText(result, panel.lang === 'zh-CN');
    };
    panel.addEventListener('input', update);
    clear.addEventListener('click', () => {
      for (const field of fields) {
        if (field.tagName === 'SELECT') field.selectedIndex = 0;
        else field.value = '';
      }
      update();
      fields[0].focus();
    });
    update();
    panel.hidden = false;
  }
}

if (typeof document !== 'undefined') initCalculators();
