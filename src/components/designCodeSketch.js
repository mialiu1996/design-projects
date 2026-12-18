// A wide stem and a narrow counter give each glyph its own rhythm.
const LETTERS = {
  D: { widths: [1.7, 1, .6, 1.65], mask: ['1110','1111','1001','1111','1110'] },
  E: { widths: [1.7, .85, 1.1, .65], mask: ['1111','1000','1110','1000','1111'] },
  S: { widths: [1.4, .9, .8, 1.5], mask: ['0111','1100','1111','0011','1110'] },
  I: { widths: [1.6], mask: ['1','1','1','1','1'] },
  G: { widths: [1.65, .67, 1, 1.2], mask: ['0111','1000','1011','1001','1111'] },
  N: { widths: [1.4, .8, .75, .85, 1.35], mask: ['11001','11101','11111','10111','10011'] },
  C: { widths: [1.8, .7, 1, .65], mask: ['0111','1100','1000','1100','0111'] },
  O: { widths: [.45, 1.1, 1.45, .95, .45], mask: ['01110','11011','11011','11011','01110'] },
};
const ROW_WEIGHTS = [1.4, .56, 1.18, .64, 1.22];
const WORDMARK = 'DESIGN CODE';

const STRIP_HEIGHT = 100;

export function easeBetween(value, start, end) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

export function dynamicTypeSketch(p, host, shouldAnimate, layout, onFirstFrame) {
  const activeCells = ROW_WEIGHTS.map(() => []);
  const weights = [];
  const glyphs = [];
  for (const letter of WORDMARK) {
    const glyph = LETTERS[letter];
    if (glyph) {
      glyphs.push({ first: weights.length, columns: glyph.widths.length, letter });
      weights.push(...glyph.widths);
      activeCells.forEach((row, i) => row.push(...Array.from(glyph.mask[i], bit => bit === '1')));
    }
    weights.push(glyph ? .34 : 1.1);
    activeCells.forEach(row => row.push(false));
  }
  weights.pop();
  activeCells.forEach(row => row.pop());
  let columnWidths = [];
  let rowHeights = [];
  let phase = 0;
  let firstFrame = true;
  let mobileLines = [];

  const sizes = (base, length, offset) => {
    const moving = base.map((weight, i) => weight * (1 + .22 * Math.sin(i * .49 + phase + offset)));
    const total = moving.reduce((sum, weight) => sum + weight, 0);
    return moving.map(weight => weight * length / total);
  };
  const resizeGrid = () => {
    columnWidths = sizes(weights, p.width, 0);
    rowHeights = sizes(ROW_WEIGHTS, STRIP_HEIGHT, 1.8);
  };

  const findCell = (lengths, point) => lengths.findIndex(length => {
    point -= length;
    return point < 0;
  });

  p.setup = () => {
    p.createCanvas(host.clientWidth, host.clientHeight);
    p.canvas.setAttribute('aria-hidden', 'true');
    p.pixelDensity(1);
    p.frameRate(60);
    resizeGrid();
    if (!shouldAnimate()) p.noLoop();

    p.canvas.addEventListener('click', event => {
      if (host.closest('[data-squeezing], [data-docked]')) return;
      const bounds = p.canvas.getBoundingClientRect();
      let x = (event.clientX - bounds.left) * p.width / bounds.width;
      let y = (event.clientY - bounds.top) * p.height / bounds.height;
      if (layout.current.isMobile) {
        const line = mobileLines.find(line => y >= line.top && y < line.top + line.height);
        if (!line) return;
        x = line.start + x / line.scale;
        y = (y - line.top) * STRIP_HEIGHT / line.height;
      }
      const column = findCell(columnWidths, x);
      const row = findCell(rowHeights, y);
      if (row < 0 || column < 0) return;
      activeCells[row][column] = !activeCells[row][column];
      if (!p.isLooping()) p.redraw();
    });
  };

  p.windowResized = () => {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (width === p.width && height === p.height) return;
    p.resizeCanvas(width, height, true);
    if (!p.isLooping()) p.redraw();
  };

  p.draw = () => {
    if (shouldAnimate()) phase += Math.min(p.deltaTime, 80) * 0.00064;
    resizeGrid();
    const { progress, railWidth, footerRowHeight } = layout.current;
    const edges = [0];
    columnWidths.forEach(width => edges.push(edges[edges.length - 1] + width));

    p.clear();
    p.noStroke();
    p.fill(255);
    const drawGlyph = ({ first, columns }, left, top, width, height) => {
      const rowWidth = edges[first + columns] - edges[first];
      let y = top;
      rowHeights.forEach((rowHeight, row) => {
        const bottom = y + rowHeight * height / STRIP_HEIGHT;
        for (let col = first; col < first + columns; col++) {
          if (!activeCells[row][col]) continue;
          const x = Math.round(left + (edges[col] - edges[first]) * width / rowWidth);
          const right = Math.round(left + (edges[col + 1] - edges[first]) * width / rowWidth);
          p.rect(x, Math.round(y), right - x, Math.round(bottom) - Math.round(y));
        }
        y = bottom;
      });
    };

    if (layout.current.isMobile) {
      // Give each word its own full-width line on the portrait canvas.
      const split = WORDMARK.indexOf(' ');
      const lineHeight = p.height * .49;
      mobileLines = [glyphs.slice(0, split), glyphs.slice(split)].map((word, i) => {
        const start = edges[word[0].first];
        const last = word[word.length - 1];
        const scale = p.width / (edges[last.first + last.columns] - start);
        const top = i * (p.height - lineHeight);
        word.forEach(glyph => {
          const left = (edges[glyph.first] - start) * scale;
          const width = (edges[glyph.first + glyph.columns] - edges[glyph.first]) * scale;
          drawGlyph(glyph, left, top, width, lineHeight);
        });
        return { start, scale, top, height: lineHeight };
      });
    } else {
      // Fold consecutive gaps from horizontal to vertical inside one shrinking band.
      // The remaining letters share a baseline as it travels down the left edge.
      // Progress runs from 0 to 1 at the hero, holds at 1 through the gallery,
      // then runs from 1 to 2 as the footer scrolls into view.
      const arrival = Math.max(0, progress - 1);
      // Stretch the horizontal letterforms before folding them into the rail.
      const fold = arrival > 0 ? 1 - easeBetween(arrival, 0, .85) : easeBetween(progress, .30, 1);
      // On the white rail, difference blending turns 48 into light grey (#cfcfcf).
      p.fill(p.lerp(255, 48, fold));
      const bandWidth = arrival > 0
        ? p.lerp(railWidth, p.width, easeBetween(arrival, 0, 1))
        : p.lerp(p.width, railWidth, 1 - (1 - progress) ** 2);
      const wave = fold * (glyphs.length + 2);
      let x = 0;
      let row = 0;
      let extent = 0;
      const boxes = glyphs.map(({ first, columns, letter }, index) => {
        const turn = wave - Math.max(0, index - 1);
        const folding = easeBetween(turn, 0, 4);
        if (index > 0) {
          const previous = glyphs[index - 1];
          const gap = edges[first] - edges[previous.first + previous.columns];
          const tracking = arrival > 0 ? 0 : .8 * easeBetween(progress, 0, .36);
          const advance = edges[first] - edges[previous.first] - gap * tracking;
          x += advance * (1 - easeBetween(turn, .45, 4));
          row += (index === 6 ? 1.27 : 1.035) * easeBetween(turn, 0, 3.55);
        }
        const rowWidth = edges[first + columns] - edges[first];
        const stackedWidth = railWidth * (letter === 'I' ? .38 : 1);
        const width = p.lerp(rowWidth, stackedWidth, folding);
        const left = x + (railWidth - stackedWidth) * folding / 2;
        extent = Math.max(extent, left + width);
        return { left, row, width };
      });
      const scaleX = bandWidth / extent;
      let bandHeight = p.lerp(STRIP_HEIGHT, p.height, easeBetween(Math.min(progress, 1), 0, 1));
      const lowerEdge = p.height - footerRowHeight * easeBetween(arrival, 0, 1);
      if (arrival > 0) {
        // Unfold against the bottom edge. As each row opens, stretch its glyphs
        // into the newly available height, then settle back to the hero strip.
        const railLetterHeight = p.height / (1 + 9 * 1.035 + .235);
        const stretch = Math.sin(Math.PI * arrival) ** 2 * p.height * .24;
        const letterHeight = p.lerp(railLetterHeight, STRIP_HEIGHT, arrival) + stretch;
        bandHeight = Math.min(lowerEdge, (row + 1) * letterHeight);
      }
      const offsetY = arrival > 0 ? lowerEdge - bandHeight : 0;
      const height = bandHeight / (row + 1);
      glyphs.forEach((glyph, index) => {
        const box = boxes[index];
        drawGlyph(glyph, box.left * scaleX, offsetY + box.row * height, box.width * scaleX, height);
      });
    }
    if (firstFrame) {
      firstFrame = false;
      onFirstFrame?.();
    }
  };
}
